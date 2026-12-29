package ca.udem.maville.service;

import ca.udem.maville.api.MontrealApiService;
import ca.udem.maville.api.exception.ExternalApiException;
import ca.udem.maville.entity.ProblemeEntity;
import ca.udem.maville.entity.ProjetEntity;
import ca.udem.maville.modele.Quartiers;
import ca.udem.maville.modele.StatutProjet;
import ca.udem.maville.repository.ProblemeRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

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
    private final ProblemeRepository problemes;

    public TravauxVilleService(DatabaseStorageService stockage, MontrealApiService montreal, ProblemeRepository problemes) {
        this.stockage = stockage;
        this.montreal = montreal;
        this.problemes = problemes;
    }

    @Transactional(readOnly = true)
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

    /** Ce qui peut se montrer sur la carte. Un signalement confié y apparaît comme projet, un projet terminé n'y est plus. */
    @Transactional(readOnly = true)
    public Resultat points(String recherche) {
        Resultat travaux = chercher(null, null, recherche);
        Stream<Map<String, Object>> chantiers = travaux.travaux().stream()
            .filter(t -> !StatutProjet.TERMINE.getDescription().equals(t.get("statut")));
        Stream<Map<String, Object>> signalements = problemes.findAll().stream()
            .filter(p -> !p.isResolu() && p.getProjets().isEmpty()).map(TravauxVilleService::signalement)
            .filter(s -> contient(s, recherche));
        return new Resultat(Stream.concat(chantiers, signalements).filter(p -> p.get("latitude") != null).toList(), travaux.avertissement());
    }

    private static Map<String, Object> signalement(ProblemeEntity p) {
        Map<String, Object> point = new HashMap<>();
        point.put("id", "SIGNALEMENT-" + p.getId());
        point.put("genre", "SIGNALEMENT");
        point.put("problemeId", p.getId());
        point.put("titre", p.getDescription());
        point.put("lieu", p.getLieu());
        point.put("quartier", Quartiers.de(p.getLieu()));
        point.put("type", p.getTypeProbleme().getDescription());
        point.put("statut", "En attente d'une entreprise");
        point.put("latitude", p.getLatitude());
        point.put("longitude", p.getLongitude());
        return point;
    }

    private Map<String, Object> projet(ProjetEntity p) {
        Map<String, Object> travail = new HashMap<>();
        travail.put("id", "MAVILLE-" + p.getId());
        ProblemeEntity probleme = p.getProblemes().getFirst();
        travail.put("source", "MaVille");
        travail.put("genre", "PROJET");
        travail.put("problemeId", probleme.getId());
        travail.put("latitude", probleme.getLatitude());
        travail.put("longitude", probleme.getLongitude());
        travail.put("titre", p.getDescriptionProjet());
        travail.put("lieu", p.getLocalisation());
        travail.put("quartier", Quartiers.de(p.getLocalisation()));
        travail.put("type", p.getTypeTravail() == null ? null : p.getTypeTravail().getDescription());
        travail.put("organisation", p.getPrestataire().getNomEntreprise());
        travail.put("statut", p.getStatut().getDescription());
        travail.put("date_debut", Objects.toString(p.getDateDebutPrevue(), null));
        travail.put("date_fin", Objects.toString(p.getDateFinPrevue(), null));
        return travail;
    }

    private static boolean correspond(Object valeur, String filtre) {
        return filtre == null || filtre.isBlank() || Quartiers.normaliser(valeur).equals(Quartiers.normaliser(filtre));
    }

    private static boolean contient(Map<String, Object> travail, String recherche) {
        String texte = String.join(" ", CHAMPS_CHERCHES.stream().map(champ -> Quartiers.normaliser(travail.get(champ))).toList());
        return Stream.of(Quartiers.normaliser(recherche).split("\\s+")).allMatch(texte::contains);
    }
}
