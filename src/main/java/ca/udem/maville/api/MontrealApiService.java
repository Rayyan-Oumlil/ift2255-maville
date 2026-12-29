package ca.udem.maville.api;

import ca.udem.maville.api.exception.ExternalApiException;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.scheduling.annotation.Scheduled;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.StreamSupport;

/**
 * Service pour intégrer l'API de données ouvertes de Montréal
 * Récupère les vrais travaux en cours depuis l'API officielle
 */
public class MontrealApiService {
    private static final String API_URL = "https://donnees.montreal.ca/api/3/action/datastore_search";
    private static final String RESOURCE_ID = "cc41b532-f12d-40fb-9f55-eb58c9a2b12b";
    
    private static final Duration DELAI_CONNEXION = Duration.ofSeconds(5);
    private static final Duration DELAI_REPONSE = Duration.ofSeconds(15);

    private final HttpClient client = HttpClient.newBuilder().connectTimeout(DELAI_CONNEXION).build();
    private final JsonMapper mapper = JsonMapper.shared();

    /**
     * Récupère les travaux en cours depuis l'API de Montréal
     * Les résultats sont mis en cache pour améliorer les performances
     * @param limit Nombre maximum de résultats (par défaut 10)
     * @return Liste des travaux sous forme de Map
     */
    @Cacheable(value = "travauxMontreal", unless = "#result.isEmpty()")
    public List<Map<String, Object>> getTravauxEnCours(int limit) {
        HttpRequest demande = HttpRequest.newBuilder(URI.create(API_URL + "?resource_id=" + RESOURCE_ID + "&limit=" + limit))
            .timeout(DELAI_REPONSE).build();
        try {
            HttpResponse<String> reponse = client.send(demande, HttpResponse.BodyHandlers.ofString());
            if (reponse.statusCode() != 200) {
                throw new ExternalApiException("L'API de Montréal a répondu " + reponse.statusCode());
            }
            JsonNode permis = mapper.readTree(reponse.body()).path("result").path("records");
            if (!permis.isArray()) {
                throw new ExternalApiException("L'API de Montréal a envoyé une réponse inattendue");
            }
            return StreamSupport.stream(permis.spliterator(), false).map(MontrealApiService::travail).toList();
        } catch (IOException | JacksonException e) {
            throw new ExternalApiException("L'API de Montréal ne répond pas : " + e.getMessage(), e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new ExternalApiException("La lecture des permis de Montréal a été interrompue", e);
        }
    }

    private static Map<String, Object> travail(JsonNode permis) {
        String motif = texte(permis, "reason_category");
        Map<String, Object> travail = new HashMap<>();
        travail.put("id", texte(permis, "id"));
        travail.put("source", "Montreal");
        travail.put("genre", "PERMIS");
        travail.put("latitude", nombre(permis, "latitude"));
        travail.put("longitude", nombre(permis, "longitude"));
        travail.put("titre", motif == null || "Autre".equals(motif) ? "Travaux autorisés" : motif);
        travail.put("lieu", texte(permis, "occupancy_name"));
        travail.put("quartier", texte(permis, "boroughid"));
        travail.put("type", motif);
        travail.put("organisation", texte(permis, "organizationname"));
        travail.put("statut", texte(permis, "currentstatus"));
        travail.put("date_debut", texte(permis, "duration_start_date"));
        travail.put("date_fin", texte(permis, "duration_end_date"));
        return travail;
    }

    private static Double nombre(JsonNode permis, String champ) {
        String valeur = texte(permis, champ);
        return valeur == null || valeur.isBlank() ? null : Double.valueOf(valeur);
    }

    private static String texte(JsonNode permis, String champ) {
        return permis.path(champ).asString(null);
    }

    /** Les permis changent chaque jour : la prochaine visite relit la Ville. */
    @Scheduled(fixedRateString = "PT1H")
    @CacheEvict(value = "travauxMontreal", allEntries = true)
    public void oublierLesPermis() {
    }
}
