package ca.udem.maville.api.controller;

import ca.udem.maville.entity.ProblemeEntity;
import ca.udem.maville.modele.EtapeSignalement;
import ca.udem.maville.service.Dates;

import java.util.HashMap;
import java.util.Map;
import java.util.Objects;

/** Un problème tel que l'API l'envoie aux prestataires et à la Ville. */
final class ProblemeJson {
    private ProblemeJson() {}

    static Map<String, Object> de(ProblemeEntity p) {
        Map<String, Object> json = new HashMap<>();
        json.put("id", p.getId());
        json.put("lieu", p.getLieu());
        json.put("description", Objects.toString(p.getDescription(), ""));
        json.put("type", p.getTypeProbleme().getDescription());
        json.put("priorite", p.getPriorite().getDescription());
        json.put("declarant", p.getDeclarant().getNomComplet());
        json.put("date", Dates.iso(p.getDateSignalement()));
        json.put("etape", EtapeSignalement.de(p).name());
        return json;
    }
}
