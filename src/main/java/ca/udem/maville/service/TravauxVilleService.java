package ca.udem.maville.service;

import ca.udem.maville.api.MontrealApiService;
import ca.udem.maville.api.exception.ExternalApiException;
import ca.udem.maville.api.service.ApiService;
import ca.udem.maville.entity.ProjetEntity;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Stream;

/** Réunit les projets MaVille et les permis publiés par la Ville dans une seule liste. */
@Service
public class TravauxVilleService {
    private static final Logger logger = LoggerFactory.getLogger(TravauxVilleService.class);
    private static final int MAX_PERMIS = 1000;
    private static final List<String> CHAMPS_CHERCHES = List.of("titre", "lieu", "quartier", "organisation", "type");

    public record Resultat(List<Map<String, Object>> travaux, String avertissement) {}

    private final DatabaseStorageService stockage;
    private final MontrealApiService montreal;
    private final ApiService apiService;

    public TravauxVilleService(DatabaseStorageService stockage, MontrealApiService montreal, ApiService apiService) {
        this.stockage = stockage;
        this.montreal = montreal;
        this.apiService = apiService;
    }

    public Resultat chercher(String quartier, String type, String recherche) {
        List<Map<String, Object>> tous = new ArrayList<>(stockage.findAllProjets().stream().map(this::projet).toList());
        String avertissement = null;
        try {
            tous.addAll(montreal.getTravauxEnCours(MAX_PERMIS));
        } catch (ExternalApiException e) {
            logger.error("Permis de la Ville indisponibles", e);
            avertissement = "Les permis de la Ville de Montréal sont indisponibles pour le moment. Seuls les projets MaVille sont affichés.";
        }
        return new Resultat(tous.stream()
            .filter(t -> correspond(t.get("quartier"), quartier) && correspond(t.get("type"), type) && contient(t, recherche))
            .toList(), avertissement);
    }

    private Map<String, Object> projet(ProjetEntity p) {
        Map<String, Object> travail = new HashMap<>();
        travail.put("id", "MAVILLE-" + p.getId());
        travail.put("source", "MaVille");
        travail.put("titre", p.getDescriptionProjet());
        travail.put("lieu", p.getLocalisation());
        travail.put("quartier", apiService.extraireQuartier(p.getLocalisation()));
        travail.put("type", p.getTypeTravail() == null ? null : p.getTypeTravail().getDescription());
        travail.put("organisation", p.getPrestataire().getNomEntreprise());
        travail.put("statut", p.getStatut().getDescription());
        travail.put("date_debut", Objects.toString(p.getDateDebutPrevue(), null));
        travail.put("date_fin", Objects.toString(p.getDateFinPrevue(), null));
        return travail;
    }

    private static boolean correspond(Object valeur, String filtre) {
        return filtre == null || filtre.isBlank() || normaliser(valeur).equals(normaliser(filtre));
    }

    private static boolean contient(Map<String, Object> travail, String recherche) {
        String texte = String.join(" ", CHAMPS_CHERCHES.stream().map(champ -> normaliser(travail.get(champ))).toList());
        return Stream.of(normaliser(recherche).split("\\s+")).allMatch(texte::contains);
    }

    private static String normaliser(Object valeur) {
        return Normalizer.normalize(Objects.toString(valeur, "").trim().toLowerCase(), Normalizer.Form.NFD)
            .replaceAll("\\p{M}", "");
    }
}
