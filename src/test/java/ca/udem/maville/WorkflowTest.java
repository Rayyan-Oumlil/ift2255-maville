package ca.udem.maville;

import ca.udem.maville.api.MontrealApiService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.StreamSupport;

import static java.nio.charset.StandardCharsets.UTF_8;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

@SpringBootTest(properties = {
    "spring.datasource.url=jdbc:h2:mem:workflow;DB_CLOSE_DELAY=-1",
    "spring.datasource.username=sa",
    "spring.datasource.password=",
    "spring.datasource.driver-class-name=org.h2.Driver",
    "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect"
})
@AutoConfigureMockMvc
class WorkflowTest {
    private static final String RESIDENT = "/api/residents/marie@test.com";

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @MockBean MontrealApiService montreal;

    @BeforeEach
    void cityData() {
        when(montreal.getTravauxEnCours(anyInt())).thenAnswer(call -> new ArrayList<>(List.of(new HashMap<>(Map.of(
            "id", "p1", "titre", "Égouts et aqueducs", "lieu", "Casgrain entre Burelle et Beaubien",
            "quartier", "Villeray", "type", "Égouts et aqueducs", "statut", "Permis émis", "source", "Montreal")))));
    }

    private JsonNode call(int expected, MockHttpServletRequestBuilder request, Object body) throws Exception {
        if (body != null) {
            request.contentType(MediaType.APPLICATION_JSON).content(body instanceof String s ? s : json.writeValueAsString(body));
        }
        var response = mvc.perform(request).andReturn().getResponse();
        assertEquals(expected, response.getStatus(), response.getContentAsString(UTF_8));
        return json.readTree(response.getContentAsString(UTF_8));
    }

    private Map<String, Object> reportBody() {
        return new HashMap<>(Map.of("residentId", "marie@test.com", "lieu", "10 Rue Test, Villeray",
            "description", "Un trou dans la chaussée", "type", "TRAVAUX_ROUTIERS"));
    }

    private long report() throws Exception {
        return call(200, post("/api/residents/problemes"), reportBody()).get("problemeId").asLong();
    }

    private Map<String, Object> application(String neq, long problem) {
        return new HashMap<>(Map.of("prestataireId", neq, "description", "Réparation complète de la chaussée",
            "dateDebut", LocalDate.now().plusDays(3).toString(), "dateFin", LocalDate.now().plusDays(5).toString(),
            "cout", 900, "problemesVises", List.of(problem)));
    }

    private long apply(String neq, long problem) throws Exception {
        return call(200, post("/api/prestataires/candidatures"), application(neq, problem)).get("candidatureId").asLong();
    }

    private JsonNode decide(int expected, long id, boolean accept) throws Exception {
        return call(expected, put("/api/stpm/candidatures/" + id + "/valider"), Map.of("accepter", accept));
    }

    private JsonNode find(JsonNode list, long id) {
        return StreamSupport.stream(list.spliterator(), false).filter(n -> n.get("id").asLong() == id).findFirst().orElse(null);
    }

    private JsonNode openProblems(String neq) throws Exception {
        return call(200, get("/api/prestataires/problemes?size=100&neq=" + neq), null).get("data");
    }

    private boolean told(String inbox, String text) throws Exception {
        return call(200, get(inbox + "/notifications"), null).get("notifications").findValuesAsText("message").stream()
            .anyMatch(message -> message.contains(text));
    }

    @Test
    void aReportKeepsItsTypeAndTheCityIsTold() throws Exception {
        long id = report();
        assertEquals("Travaux routiers", find(call(200, get("/api/stpm/problemes?size=100"), null).get("data"), id).get("type").asText());
        assertTrue(told("/api/stpm", "10 Rue Test, Villeray"));
    }

    @Test
    void badReportsAreRefusedWithAClearMessage() throws Exception {
        for (var change : List.of(Map.entry("lieu", "   "), Map.entry("description", "court     "), Map.entry("type", "INCONNU"),
                Map.entry("residentId", ""), Map.entry("lieu", "x".repeat(300)))) {
            Map<String, Object> body = reportBody();
            body.put(change.getKey(), change.getValue());
            assertFalse(call(400, post("/api/residents/problemes"), body).get("message").asText().isBlank());
        }
        Map<String, Object> stranger = reportBody();
        stranger.put("residentId", "inconnu@test.com");
        call(404, post("/api/residents/problemes"), stranger);
        call(400, post("/api/residents/problemes"), "{pas du json");
    }

    @Test
    void anApplicationCanBeSentOnceThenWithdrawn() throws Exception {
        long problem = report();
        assertFalse(find(openProblems("ABC123"), problem).get("dejaPostule").asBoolean());
        long id = apply("ABC123", problem);
        assertTrue(find(openProblems("ABC123"), problem).get("dejaPostule").asBoolean());
        call(409, post("/api/prestataires/candidatures"), application("ABC123", problem));
        assertTrue(told("/api/stpm", "Construction ABC"));

        JsonNode mine = find(call(200, get("/api/prestataires/ABC123/candidatures"), null).get("candidatures"), id);
        assertEquals("Soumise", mine.get("statut").asText());
        call(403, put("/api/prestataires/XYZ789/candidatures/" + id + "/annuler"), null);
        call(200, put("/api/prestataires/ABC123/candidatures/" + id + "/annuler"), null);
        assertFalse(find(openProblems("ABC123"), problem).get("dejaPostule").asBoolean());
        decide(409, id, true);
    }

    @Test
    void badApplicationsAreRefused() throws Exception {
        long problem = report();
        Map<String, Object> backwards = application("ABC123", problem);
        backwards.put("dateFin", LocalDate.now().plusDays(1).toString());
        Map<String, Object> past = application("ABC123", problem);
        past.put("dateDebut", LocalDate.now().minusDays(2).toString());
        Map<String, Object> free = application("ABC123", problem);
        free.remove("cout");
        Map<String, Object> noTarget = application("ABC123", problem);
        noTarget.remove("problemesVises");
        for (var body : List.of(backwards, past, free, noTarget)) {
            call(400, post("/api/prestataires/candidatures"), body);
        }
        call(404, post("/api/prestataires/candidatures"), application("ABC123", 999_999));
        call(404, post("/api/prestataires/candidatures"), application("ZZZ999", problem));
    }

    @Test
    void acceptingOneApplicationClosesTheOthersAndTellsEveryone() throws Exception {
        long problem = report();
        long winner = apply("ABC123", problem);
        long loser = apply("XYZ789", problem);
        decide(200, winner, true);
        decide(409, winner, true);
        decide(409, loser, true);

        assertEquals("Rejetée", find(call(200, get("/api/prestataires/XYZ789/candidatures"), null).get("candidatures"), loser).get("statut").asText());
        assertNull(find(openProblems("XYZ789"), problem));
        call(409, post("/api/prestataires/candidatures"), application("MTL456", problem));
        assertTrue(told("/api/prestataires/ABC123", "acceptée"));
        assertTrue(told("/api/prestataires/XYZ789", "refusée"));
        assertTrue(told(RESIDENT, "approuvés"));
    }

    @Test
    void aDecisionMustBeExplicit() throws Exception {
        long id = apply("ABC123", report());
        call(400, put("/api/stpm/candidatures/" + id + "/valider"), Map.of());
        decide(200, id, false);
        assertTrue(told("/api/prestataires/ABC123", "refusée"));
    }

    @Test
    void theContractorTakesTheProjectToTheEnd() throws Exception {
        long problem = report();
        long project = decide(200, apply("ABC123", problem), true).get("projetId").asLong();
        String url = "/api/prestataires/projets/" + project;
        assertEquals("Approuvé", projectStatus(project));
        call(409, put(url), Map.of("statut", "TERMINE"));
        call(400, put(url), Map.of("statut", "NIMPORTE"));
        call(200, put(url), Map.of("statut", "EN_COURS"));
        assertEquals("En cours", projectStatus(project));
        assertTrue(told(RESIDENT, "commencé"));
        call(200, put(url), Map.of("statut", "TERMINE"));
        assertEquals("Terminé", projectStatus(project));
        assertTrue(told(RESIDENT, "terminés"));
        assertEquals("TERMINE", find(call(200, get(RESIDENT + "/problemes"), null).get("data"), problem).get("etape").asText());
        assertNull(find(call(200, get("/api/stpm/problemes?size=100"), null).get("data"), problem));
        JsonNode works = call(200, get("/api/residents/travaux?size=100"), null).get("data");
        assertEquals("Terminé", StreamSupport.stream(works.spliterator(), false)
            .filter(w -> w.get("id").asText().equals("MAVILLE-" + project)).findFirst().orElseThrow().get("statut").asText());
    }

    private String projectStatus(long id) throws Exception {
        return find(call(200, get("/api/prestataires/ABC123/projets"), null).get("projets"), id).get("statut").asText();
    }

    @Test
    void priorityMustBeKnown() throws Exception {
        long id = report();
        call(400, put("/api/stpm/problemes/" + id + "/priorite"), Map.of("priorite", "URGENT"));
        call(400, put("/api/stpm/problemes/" + id + "/priorite"), Map.of());
        call(200, put("/api/stpm/problemes/" + id + "/priorite"), Map.of("priorite", "ELEVEE"));
        assertEquals("Élevée", find(call(200, get("/api/stpm/problemes?size=100"), null).get("data"), id).get("priorite").asText());
    }

    @Test
    void worksCanBeSearchedWithoutAccentsAndPagesAddUp() throws Exception {
        JsonNode found = call(200, get("/api/residents/travaux").param("recherche", "egouts"), null);
        assertEquals(1, found.get("totalItems").asInt());
        assertEquals("Casgrain entre Burelle et Beaubien", found.get("data").get(0).get("lieu").asText());
        report();
        JsonNode filtered = call(200, get("/api/prestataires/problemes?quartier=villeray&size=1"), null);
        assertEquals(1, filtered.get("data").size());
        assertTrue(filtered.get("totalItems").asInt() > 1);
    }

    @Test
    void aMissingCityFeedIsSaidOutLoud() throws Exception {
        when(montreal.getTravauxEnCours(anyInt())).thenThrow(new ca.udem.maville.api.exception.ExternalApiException("hors service"));
        JsonNode works = call(200, get("/api/residents/travaux"), null);
        assertFalse(works.get("avertissement").asText().isBlank());
        assertTrue(works.get("data").size() > 0);
    }

    @Test
    void datesCarryTheirTimeZone() throws Exception {
        long id = report();
        Instant sent = Instant.parse(find(call(200, get(RESIDENT + "/problemes"), null).get("data"), id).get("date").asText());
        assertTrue(Math.abs(sent.toEpochMilli() - System.currentTimeMillis()) < 60_000);
    }

    @Test
    void badAddressesAreNotServerErrors() throws Exception {
        call(400, put("/api/stpm/candidatures/abc/valider"), Map.of("accepter", true));
        call(400, get("/api/stpm/problemes?page=-1"), null);
        call(404, get("/api/nexiste/pas"), null);
        call(405, delete("/api/stpm/problemes"), null);
    }

    @Test
    void signInIgnoresCaseAndSpacesAroundTheIdentifier() throws Exception {
        assertEquals("PRESTATAIRE", call(200, post("/api/auth/login"), Map.of("identifier", " abc123 ", "password", "password123")).get("type").asText());
        assertEquals("RESIDENT", call(200, post("/api/auth/login"), Map.of("identifier", "Marie@Test.com", "password", "password123")).get("type").asText());
        call(401, post("/api/auth/login"), Map.of("identifier", "ABC123", "password", "faux"));
    }
}
