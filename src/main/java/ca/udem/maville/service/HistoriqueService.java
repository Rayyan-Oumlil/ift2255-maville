package ca.udem.maville.service;

import ca.udem.maville.entity.*;
import ca.udem.maville.modele.StatutCandidature;
import ca.udem.maville.modele.StatutProjet;
import ca.udem.maville.repository.EvenementRepository;
import ca.udem.maville.repository.ProblemeRepository;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;

/** L'histoire datée de chaque signalement. */
@Service
@Transactional
public class HistoriqueService {
    private final EvenementRepository evenements;
    private final ProblemeRepository problemes;

    public HistoriqueService(EvenementRepository evenements, ProblemeRepository problemes) {
        this.evenements = evenements;
        this.problemes = problemes;
    }

    public void noter(ProblemeEntity probleme, String message) {
        evenements.save(new EvenementEntity(probleme.getId(), message, LocalDateTime.now()));
    }

    public void noter(Collection<ProblemeEntity> vises, String message) {
        vises.forEach(p -> noter(p, message));
    }

    @Transactional(readOnly = true)
    public List<EvenementEntity> de(Long problemeId) {
        return evenements.findByProblemeIdOrderByDateAscIdAsc(problemeId);
    }

    /**
     * Écrit une fois l'histoire des signalements plus anciens que l'historique, à partir de leurs dates connues.
     * Après les données d'exemple et dans sa propre transaction : dans la leur, un signalement neuf ignore encore ses projets.
     */
    @Order(DonneesExemple.RANG + 1)
    @EventListener(ApplicationReadyEvent.class)
    public void reconstituer() {
        problemes.findAll().stream().filter(p -> !evenements.existsByProblemeId(p.getId())).forEach(this::reconstituer);
    }

    private void reconstituer(ProblemeEntity probleme) {
        List<EvenementEntity> histoire = new ArrayList<>();
        ajouter(histoire, probleme, "Problème signalé", probleme.getDateSignalement());
        probleme.getCandidatures().stream().filter(c -> c.getStatut() != StatutCandidature.ANNULEE).forEach(c ->
            ajouter(histoire, probleme, "Candidature de " + c.getPrestataire().getNomEntreprise(), c.getDateDepot()));
        for (ProjetEntity projet : probleme.getProjets()) {
            ajouter(histoire, probleme, "Travaux confiés à " + projet.getPrestataire().getNomEntreprise(), projet.getDateCreation());
            if (projet.getDateDebutReelle() != null) {
                ajouter(histoire, probleme, "Travaux commencés", projet.getDateDebutReelle().atTime(8, 0));
            }
            if (projet.getStatut() == StatutProjet.TERMINE && projet.getDateFinReelle() != null) {
                ajouter(histoire, probleme, "Travaux terminés", projet.getDateFinReelle().atTime(16, 0));
            }
        }
        if (probleme.getNote() != null) {
            ajouter(histoire, probleme, "Réparation confirmée, note de " + probleme.getNote() + " sur 5", LocalDateTime.MIN);
        }
        evenements.saveAll(histoire);
    }

    /** Une étape ne peut ni précéder la précédente ni être dans le futur, même si les données d'exemple le disent. */
    private static void ajouter(List<EvenementEntity> histoire, ProblemeEntity probleme, String message, LocalDateTime date) {
        LocalDateTime maintenant = LocalDateTime.now();
        LocalDateTime auPlusTard = date.isAfter(maintenant) ? maintenant : date;
        LocalDateTime precedente = histoire.isEmpty() ? auPlusTard : histoire.getLast().getDate();
        histoire.add(new EvenementEntity(probleme.getId(), message, auPlusTard.isBefore(precedente) ? precedente : auPlusTard));
    }
}
