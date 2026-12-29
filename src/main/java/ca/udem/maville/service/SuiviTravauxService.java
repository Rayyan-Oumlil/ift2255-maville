package ca.udem.maville.service;

import ca.udem.maville.api.dto.CandidatureRequest;
import ca.udem.maville.api.dto.ProblemeRequest;
import ca.udem.maville.api.exception.ConflictException;
import ca.udem.maville.api.exception.ForbiddenException;
import ca.udem.maville.api.exception.ResourceNotFoundException;
import ca.udem.maville.api.exception.ValidationException;
import ca.udem.maville.entity.*;
import ca.udem.maville.modele.Priorite;
import ca.udem.maville.modele.StatutCandidature;
import ca.udem.maville.modele.StatutProjet;
import ca.udem.maville.repository.CandidatureRepository;
import ca.udem.maville.repository.ProblemeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Le parcours d'un signalement : signalé, candidature, décision de la Ville, travaux, fin.
 * Chaque étape vérifie que la précédente est faite et prévient les personnes concernées.
 */
@Service
@Transactional
public class SuiviTravauxService {
    private static final ZoneId MONTREAL = ZoneId.of("America/Toronto");

    private static final Map<StatutProjet, Set<StatutProjet>> SUITES = Map.of(
        StatutProjet.APPROUVE, Set.of(StatutProjet.EN_COURS),
        StatutProjet.EN_COURS, Set.of(StatutProjet.SUSPENDU, StatutProjet.TERMINE),
        StatutProjet.SUSPENDU, Set.of(StatutProjet.EN_COURS));

    private static final Map<StatutProjet, String> ANNONCES = Map.of(
        StatutProjet.EN_COURS, "Les travaux ont commencé : ",
        StatutProjet.SUSPENDU, "Les travaux sont suspendus : ",
        StatutProjet.TERMINE, "Les travaux sont terminés : ");

    private final DatabaseStorageService stockage;
    private final CandidatureRepository candidatures;
    private final ProblemeRepository problemes;

    public SuiviTravauxService(DatabaseStorageService stockage, CandidatureRepository candidatures,
                               ProblemeRepository problemes) {
        this.stockage = stockage;
        this.candidatures = candidatures;
        this.problemes = problemes;
    }

    public ProblemeEntity signaler(ProblemeRequest demande) {
        ResidentEntity declarant = stockage.findResidentByEmail(demande.getResidentId())
            .orElseThrow(() -> new ResourceNotFoundException("Compte résident introuvable"));
        ProblemeEntity probleme = stockage.createProbleme(demande.getLieu(), demande.getType(),
            demande.getDescription(), declarant, Priorite.MOYENNE);
        prevenirVille("Nouveau problème signalé : " + probleme.getLieu()
            + " (" + probleme.getTypeProbleme().getDescription() + ")", "NOUVEAU_PROBLEME", probleme.getId());
        return probleme;
    }

    public CandidatureEntity postuler(CandidatureRequest demande) {
        if (!demande.getDateDebut().isAfter(LocalDate.now(MONTREAL))) {
            throw new ValidationException("La date de début doit être dans le futur");
        }
        if (demande.getDateFin().isBefore(demande.getDateDebut())) {
            throw new ValidationException("La date de fin doit suivre la date de début");
        }
        PrestataireEntity prestataire = stockage.findPrestataireByNeq(demande.getPrestataireId())
            .orElseThrow(() -> new ResourceNotFoundException("Entreprise introuvable"));
        List<ProblemeEntity> vises = demande.getProblemesVises().stream().distinct().map(this::problemeOuvert).toList();
        Set<Long> dejaVises = problemesVisesPar(prestataire.getNumeroEntreprise());
        if (vises.stream().anyMatch(p -> dejaVises.contains(p.getId()))) {
            throw new ConflictException("Vous avez déjà postulé pour ce problème");
        }
        CandidatureEntity candidature = stockage.createCandidature(prestataire, vises, demande.getDescription(),
            demande.getCout(), demande.getDateDebut(), demande.getDateFin());
        prevenirVille("Nouvelle candidature de " + prestataire.getNomEntreprise() + " : " + lieux(vises),
            "NOUVELLE_CANDIDATURE", candidature.getId());
        return candidature;
    }

    private ProblemeEntity problemeOuvert(Integer id) {
        ProblemeEntity probleme = problemes.findById(id.longValue())
            .orElseThrow(() -> new ResourceNotFoundException("Problème introuvable"));
        if (probleme.isResolu() || !probleme.getProjets().isEmpty()) {
            throw new ConflictException("Ce problème est déjà confié à une entreprise");
        }
        return probleme;
    }

    /** Problèmes pour lesquels l'entreprise attend encore une réponse. */
    @Transactional(readOnly = true)
    public Set<Long> problemesVisesPar(String neq) {
        return candidatures.findByPrestataireNeq(neq).stream()
            .filter(c -> c.getStatut() == StatutCandidature.SOUMISE)
            .flatMap(c -> c.getProblemes().stream())
            .map(ProblemeEntity::getId)
            .collect(Collectors.toSet());
    }

    public void retirer(String neq, Long id) {
        CandidatureEntity candidature = candidatureEnAttente(id);
        if (!candidature.getPrestataire().getNumeroEntreprise().equals(neq)) {
            throw new ForbiddenException("Cette candidature ne vous appartient pas");
        }
        candidature.setStatut(StatutCandidature.ANNULEE);
    }

    /** @return le projet créé si la candidature est acceptée, vide si elle est refusée */
    public Optional<ProjetEntity> decider(Long id, boolean accepter) {
        CandidatureEntity candidature = candidatureEnAttente(id);
        if (!accepter) {
            refuser(candidature);
            return Optional.empty();
        }
        List<ProblemeEntity> vises = candidature.getProblemes();
        vises.forEach(p -> problemeOuvert(p.getId().intValue()));
        candidature.setStatut(StatutCandidature.APPROUVEE);
        ProjetEntity projet = stockage.createProjet(candidature, vises, candidature.getPrestataire());
        prevenirEntreprise(candidature, "Votre candidature est acceptée : " + lieux(vises), "CANDIDATURE_ACCEPTEE");
        prevenirDeclarants(vises, "Travaux approuvés, confiés à " + candidature.getPrestataire().getNomEntreprise() + " : ",
            projet.getId());
        concurrentes(candidature).forEach(this::refuser);
        return Optional.of(projet);
    }

    private List<CandidatureEntity> concurrentes(CandidatureEntity retenue) {
        Set<Long> vises = retenue.getProblemes().stream().map(ProblemeEntity::getId).collect(Collectors.toSet());
        return candidatures.findByStatut(StatutCandidature.SOUMISE).stream()
            .filter(c -> c.getProblemes().stream().anyMatch(p -> vises.contains(p.getId())))
            .toList();
    }

    private void refuser(CandidatureEntity candidature) {
        candidature.setStatut(StatutCandidature.REJETEE);
        prevenirEntreprise(candidature, "Votre candidature est refusée : " + lieux(candidature.getProblemes()),
            "CANDIDATURE_REFUSEE");
    }

    public ProjetEntity avancer(Long id, StatutProjet statut) {
        ProjetEntity projet = stockage.findProjetById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Projet introuvable"));
        if (!SUITES.getOrDefault(projet.getStatut(), Set.of()).contains(statut)) {
            throw new ConflictException("Un projet « " + projet.getStatut().getDescription()
                + " » ne peut pas passer à « " + statut.getDescription() + " »");
        }
        projet.setStatut(statut);
        LocalDate aujourdhui = LocalDate.now(MONTREAL);
        if (statut == StatutProjet.EN_COURS && projet.getDateDebutReelle() == null) {
            projet.setDateDebutReelle(aujourdhui);
        }
        if (statut == StatutProjet.TERMINE) {
            projet.setDateFinReelle(aujourdhui);
            projet.getProblemes().forEach(p -> p.setResolu(true));
        }
        stockage.updateProjet(projet);
        prevenirDeclarants(projet.getProblemes(), ANNONCES.get(statut), projet.getId());
        prevenirVille(ANNONCES.get(statut) + projet.getLocalisation(), "PROJET_" + statut, projet.getId());
        return projet;
    }

    private CandidatureEntity candidatureEnAttente(Long id) {
        CandidatureEntity candidature = candidatures.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Candidature introuvable"));
        if (candidature.getStatut() != StatutCandidature.SOUMISE) {
            throw new ConflictException("Cette candidature est déjà « "
                + candidature.getStatut().getDescription().toLowerCase() + " »");
        }
        return candidature;
    }

    private static String lieux(List<ProblemeEntity> vises) {
        return vises.stream().map(ProblemeEntity::getLieu).collect(Collectors.joining(" ; "));
    }

    private void prevenirVille(String message, String type, Long id) {
        stockage.notifier("STPM", "STPM", message, type, id);
    }

    private void prevenirEntreprise(CandidatureEntity candidature, String message, String type) {
        stockage.notifier("PRESTATAIRE", candidature.getPrestataire().getNumeroEntreprise(), message, type, candidature.getId());
    }

    private void prevenirDeclarants(List<ProblemeEntity> vises, String debut, Long projetId) {
        vises.forEach(p -> stockage.notifier("RESIDENT", p.getDeclarant().getEmail(), debut + p.getLieu(), "SUIVI", projetId));
    }
}
