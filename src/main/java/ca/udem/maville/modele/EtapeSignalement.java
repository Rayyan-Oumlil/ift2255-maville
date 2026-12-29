package ca.udem.maville.modele;

import ca.udem.maville.entity.ProblemeEntity;

public enum EtapeSignalement {
    SIGNALE, CANDIDATURE, APPROUVE, TERMINE;

    public static EtapeSignalement de(ProblemeEntity probleme) {
        if (probleme.isResolu()
                || probleme.getProjets().stream().anyMatch(p -> p.getStatut() == StatutProjet.TERMINE)) {
            return TERMINE;
        }
        if (!probleme.getProjets().isEmpty()) {
            return APPROUVE;
        }
        return probleme.getCandidatures().stream().anyMatch(c -> c.getStatut() == StatutCandidature.SOUMISE)
            ? CANDIDATURE : SIGNALE;
    }
}
