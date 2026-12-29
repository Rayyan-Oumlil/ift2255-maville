package ca.udem.maville.api.controller;

import ca.udem.maville.entity.CandidatureEntity;
import ca.udem.maville.entity.ProblemeEntity;
import ca.udem.maville.service.Dates;

import java.util.HashMap;
import java.util.Map;
import java.util.Objects;

/** Une candidature telle que l'API l'envoie à l'entreprise et à la Ville. */
final class CandidatureJson {
    private CandidatureJson() {}

    static Map<String, Object> de(CandidatureEntity c) {
        Map<String, Object> json = new HashMap<>();
        json.put("id", c.getId());
        json.put("prestataire", c.getPrestataire().getNomEntreprise());
        json.put("statut", c.getStatut().getDescription());
        json.put("description", c.getDescriptionProjet());
        json.put("cout", c.getCoutEstime());
        json.put("dateDepot", Dates.iso(c.getDateDepot()));
        json.put("dateDebut", Objects.toString(c.getDateDebutPrevue(), null));
        json.put("dateFin", Objects.toString(c.getDateFinPrevue(), null));
        json.put("lieux", c.getProblemes().stream().map(ProblemeEntity::getLieu).toList());
        json.put("problemeId", c.getProblemes().getFirst().getId());
        return json;
    }
}
