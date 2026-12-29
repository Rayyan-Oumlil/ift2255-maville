package ca.udem.maville.service;

import ca.udem.maville.api.dto.CandidatureRequest;
import ca.udem.maville.api.dto.ProblemeRequest;
import ca.udem.maville.api.exception.ConflictException;
import ca.udem.maville.api.exception.ForbiddenException;
import ca.udem.maville.api.exception.ResourceNotFoundException;
import ca.udem.maville.api.exception.ValidationException;
import ca.udem.maville.entity.*;
import ca.udem.maville.modele.EtapeSignalement;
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

    private static final int NOTE_MAX = 5;

    private final DatabaseStorageService stockage;
    private final CandidatureRepository candidatures;
    private final ProblemeRepository problemes;
    private final HistoriqueService historique;
    private final AbonnementService abonnements;

    public SuiviTravauxService(DatabaseStorageService stockage, CandidatureRepository candidatures, ProblemeRepository problemes,
                               HistoriqueService historique, AbonnementService abonnements) {
        this.stockage = stockage;
        this.candidatures = candidatures;
        this.problemes = problemes;
        this.historique = historique;
        this.abonnements = abonnements;
    }

    public ProblemeEntity signaler(ProblemeRequest demande) {
        ResidentEntity declarant = stockage.findResidentByEmail(demande.getResidentId())
            .orElseThrow(() -> new ResourceNotFoundException("Compte résident introuvable"));
        ProblemeEntity probleme = stockage.createProbleme(demande.getLieu(), demande.getType(),
            demande.getDescription(), declarant, Priorite.MOYENNE);
        probleme.placer(demande.getLatitude(), demande.getLongitude());
        historique.noter(probleme, "Problème signalé");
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
        historique.noter(vises, "Candidature de " + prestataire.getNomEntreprise());
        prevenirVille("Nouvelle candidature de " + prestataire.getNomEntreprise() + " : " + lieux(vises),
            "NOUVELLE_CANDIDATURE", vises.getFirst().getId());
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
        historique.noter(candidature.getProblemes(), "Candidature retirée par " + candidature.getPrestataire().getNomEntreprise());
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
        String entreprise = candidature.getPrestataire().getNomEntreprise();
        historique.noter(vises, "Travaux confiés à " + entreprise);
        prevenirDeclarants(vises, "Travaux approuvés, confiés à " + entreprise + " : ");
        vises.forEach(p -> abonnements.prevenir(p, "Travaux prévus près de chez vous : " + p.getLieu()));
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
        historique.noter(candidature.getProblemes(), "Candidature refusée : " + candidature.getPrestataire().getNomEntreprise());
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
        boolean premierDepart = statut == StatutProjet.EN_COURS && projet.getDateDebutReelle() == null;
        if (premierDepart) {
            projet.setDateDebutReelle(aujourdhui);
            projet.getProblemes().forEach(p -> abonnements.prevenir(p, "Des travaux commencent près de chez vous : " + p.getLieu()));
        }
        historique.noter(projet.getProblemes(), etape(statut, premierDepart));
        if (statut == StatutProjet.TERMINE) {
            projet.setDateFinReelle(aujourdhui);
            projet.getProblemes().forEach(p -> p.setResolu(true));
        }
        stockage.updateProjet(projet);
        prevenirDeclarants(projet.getProblemes(), ANNONCES.get(statut));
        prevenirVille(ANNONCES.get(statut) + projet.getLocalisation(), "PROJET_" + statut, projet.getProblemes().getFirst().getId());
        return projet;
    }

    private static String etape(StatutProjet statut, boolean premierDepart) {
        return switch (statut) {
            case SUSPENDU -> "Travaux suspendus";
            case TERMINE -> "Travaux terminés";
            default -> premierDepart ? "Travaux commencés" : "Travaux repris";
        };
    }

    /** Le signalement, si c'est bien ce résident qui l'a fait. */
    public ProblemeEntity signalementDe(String email, Long id) {
        ProblemeEntity probleme = problemes.findById(id).orElseThrow(() -> new ResourceNotFoundException("Problème introuvable"));
        if (!probleme.getDeclarant().getEmail().equals(email)) {
            throw new ForbiddenException("Ce signalement ne vous appartient pas");
        }
        return probleme;
    }

    public void confirmer(String email, Long id, int note, String commentaire) {
        ProblemeEntity probleme = reparationAJuger(email, id);
        probleme.noter(note, commentaire);
        String resultat = "note de " + note + " sur " + NOTE_MAX;
        historique.noter(probleme, "Réparation confirmée, " + resultat);
        probleme.getProjets().forEach(p -> prevenirEntreprise(p.getPrestataire(),
            "Réparation confirmée par le résident, " + resultat + " : " + probleme.getLieu(), "AVIS", probleme.getId()));
    }

    /** Le problème n'est pas réglé : la même entreprise reprend le même projet. */
    public void rouvrir(String email, Long id, String raison) {
        ProblemeEntity probleme = reparationAJuger(email, id);
        probleme.setResolu(false);
        historique.noter(probleme, "Signalement rouvert : " + raison);
        String message = "Signalement rouvert, le problème n'est pas réglé : " + probleme.getLieu();
        prevenirVille(message, "REOUVERTURE", id);
        probleme.getProjets().forEach(projet -> {
            projet.setStatut(StatutProjet.EN_COURS);
            projet.setDateFinReelle(null);
            stockage.updateProjet(projet);
            prevenirEntreprise(projet.getPrestataire(), message, "REOUVERTURE", id);
        });
    }

    private ProblemeEntity reparationAJuger(String email, Long id) {
        ProblemeEntity probleme = signalementDe(email, id);
        if (EtapeSignalement.de(probleme) != EtapeSignalement.TERMINE) {
            throw new ConflictException("Les travaux ne sont pas terminés");
        }
        if (probleme.getNote() != null) {
            throw new ConflictException("Vous avez déjà confirmé cette réparation");
        }
        return probleme;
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

    private void prevenirVille(String message, String type, Long problemeId) {
        stockage.notifier("STPM", "STPM", message, type, problemeId);
    }

    private void prevenirEntreprise(CandidatureEntity candidature, String message, String type) {
        prevenirEntreprise(candidature.getPrestataire(), message, type, candidature.getProblemes().getFirst().getId());
    }

    private void prevenirEntreprise(PrestataireEntity prestataire, String message, String type, Long problemeId) {
        stockage.notifier("PRESTATAIRE", prestataire.getNumeroEntreprise(), message, type, problemeId);
    }

    private void prevenirDeclarants(List<ProblemeEntity> vises, String debut) {
        vises.forEach(p -> stockage.notifier("RESIDENT", p.getDeclarant().getEmail(), debut + p.getLieu(), "SUIVI", p.getId()));
    }
}
