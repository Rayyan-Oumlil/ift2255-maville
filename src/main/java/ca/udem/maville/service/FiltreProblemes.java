package ca.udem.maville.service;

import ca.udem.maville.entity.CandidatureEntity;
import ca.udem.maville.entity.ProblemeEntity;
import ca.udem.maville.modele.*;
import jakarta.persistence.criteria.*;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;

/** Les critères d'une liste de signalements. Un critère absent ne filtre rien ; sans étape, les signalements terminés sont cachés. */
public record FiltreProblemes(String recherche, TypeTravaux type, Priorite priorite, EtapeSignalement etape,
                              boolean sansProjet, Tri tri) {
    public enum Tri { recents, priorite }

    private static final char ECHAPPEMENT = '!';
    private static final String ACCENTS = "àâäçéèêëîïôöùûü";
    private static final String SANS_ACCENTS = "aaaceeeeiioouuu";

    Specification<ProblemeEntity> specification() {
        return (probleme, requete, cb) -> {
            List<Predicate> criteres = new ArrayList<>();
            for (String mot : Quartiers.normaliser(recherche).split("\\s+")) {
                String motif = "%" + mot.replaceAll("([!%_])", ECHAPPEMENT + "$1") + "%";
                criteres.add(cb.or(contient(cb, probleme.get("lieu"), motif), contient(cb, probleme.get("description"), motif)));
            }
            if (type != null) criteres.add(cb.equal(probleme.get("typeProbleme"), type));
            if (priorite != null) criteres.add(cb.equal(probleme.get("priorite"), priorite));
            if (sansProjet) criteres.add(cb.isEmpty(probleme.get("projets")));
            criteres.add(cb.equal(probleme.get("resolu"), etape == EtapeSignalement.TERMINE));
            if (etape == EtapeSignalement.APPROUVE) criteres.add(cb.isNotEmpty(probleme.get("projets")));
            if (etape == EtapeSignalement.SIGNALE || etape == EtapeSignalement.CANDIDATURE) {
                criteres.add(cb.isEmpty(probleme.get("projets")));
                Predicate attendue = cb.exists(candidatureEnAttente(probleme, requete, cb));
                criteres.add(etape == EtapeSignalement.CANDIDATURE ? attendue : cb.not(attendue));
            }
            requete.orderBy(ordre(probleme, cb));
            return cb.and(criteres.toArray(Predicate[]::new));
        };
    }

    private static Predicate contient(CriteriaBuilder cb, Path<String> champ, String motif) {
        Expression<String> texte = cb.function("translate", String.class, cb.lower(champ), cb.literal(ACCENTS), cb.literal(SANS_ACCENTS));
        return cb.like(texte, motif, ECHAPPEMENT);
    }

    private static Subquery<Long> candidatureEnAttente(Root<ProblemeEntity> probleme, CriteriaQuery<?> requete, CriteriaBuilder cb) {
        Subquery<Long> attente = requete.subquery(Long.class);
        Join<ProblemeEntity, CandidatureEntity> candidature = attente.correlate(probleme).join("candidatures");
        return attente.select(candidature.get("id")).where(cb.equal(candidature.get("statut"), StatutCandidature.SOUMISE));
    }

    private List<Order> ordre(Root<ProblemeEntity> probleme, CriteriaBuilder cb) {
        Order recents = cb.desc(probleme.get("id"));
        if (tri != Tri.priorite) return List.of(recents);
        Expression<Integer> rang = cb.<Integer>selectCase()
            .when(cb.equal(probleme.get("priorite"), Priorite.ELEVEE), 0)
            .when(cb.equal(probleme.get("priorite"), Priorite.MOYENNE), 1)
            .otherwise(2);
        return List.of(cb.asc(rang), recents);
    }
}
