package ca.udem.maville;

import ca.udem.maville.api.MontrealApiService;
import ca.udem.maville.repository.PhotoRepository;
import ca.udem.maville.service.PhotoService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.RequestBuilder;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.StreamSupport;

import static java.nio.charset.StandardCharsets.UTF_8;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

/** Fiche, photos, avis, réouverture, suivis, carte, filtres et statistiques. */
@SpringBootTest(properties = {
    "spring.datasource.url=jdbc:h2:mem:complet;DB_CLOSE_DELAY=-1",
    "spring.datasource.username=sa",
    "spring.datasource.password=",
    "spring.datasource.driver-class-name=org.h2.Driver"
})
@AutoConfigureMockMvc
class SignalementCompletTest {
    private static final String MARIE = "/api/residents/marie@test.com";
    private static final String JEAN = "/api/residents/jean@test.com";

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired PhotoRepository photos;
    @Autowired PhotoService photoService;
    @MockitoBean MontrealApiService montreal;

    @BeforeEach
    void cityData() {
        when(montreal.getTravauxEnCours(anyInt())).thenReturn(List.of(new HashMap<>(Map.of(
            "id", "p1", "titre", "Égouts", "lieu", "Rue Casgrain", "quartier", "Villeray", "source", "Montreal",
            "genre", "PERMIS", "statut", "Permis émis", "latitude", 45.54, "longitude", -73.61))));
    }

    private JsonNode send(int expected, RequestBuilder request) throws Exception {
        var response = mvc.perform(request).andReturn().getResponse();
        assertEquals(expected, response.getStatus(), response.getContentAsString(UTF_8));
        return json.readTree(response.getContentAsString(UTF_8));
    }

    private JsonNode call(int expected, MockHttpServletRequestBuilder request, Object body) throws Exception {
        if (body != null) request.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body));
        return send(expected, request);
    }

    private Map<String, Object> reportBody(String place) {
        return new HashMap<>(Map.of("residentId", "marie@test.com", "lieu", place,
            "description", "Un trou dans la chaussée", "type", "TRAVAUX_ROUTIERS"));
    }

    private long report(String place) throws Exception {
        return call(200, post("/api/residents/problemes"), reportBody(place)).get("problemeId").asLong();
    }

    private long approve(long problem) throws Exception {
        long application = call(200, post("/api/prestataires/candidatures"), Map.of("prestataireId", "ABC123",
            "description", "Réparation complète de la chaussée", "dateDebut", LocalDate.now().plusDays(3).toString(),
            "dateFin", LocalDate.now().plusDays(5).toString(), "cout", 900, "problemesVises", List.of(problem))).get("candidatureId").asLong();
        return call(200, put("/api/stpm/candidatures/" + application + "/valider"), Map.of("accepter", true)).get("projetId").asLong();
    }

    private void advance(long project, String... states) throws Exception {
        for (String state : states) call(200, put("/api/prestataires/projets/" + project), Map.of("statut", state));
    }

    private JsonNode sheet(long problem) throws Exception {
        return call(200, get("/api/problemes/" + problem), null);
    }

    private static Stream events(JsonNode sheet) {
        return new Stream(sheet.get("historique").findValuesAsString("message"));
    }

    private record Stream(List<String> messages) {
        boolean has(String text) { return messages.stream().anyMatch(m -> m.contains(text)); }
    }

    private boolean told(String inbox, String text) throws Exception {
        return call(200, get(inbox + "/notifications"), null).get("notifications").findValuesAsString("message").stream()
            .anyMatch(message -> message.contains(text));
    }

    private static byte[] picture(int width, int height, String format) throws Exception {
        var out = new ByteArrayOutputStream();
        assertTrue(ImageIO.write(new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB), format, out));
        return out.toByteArray();
    }

    private RequestBuilder upload(String owner, long problem, byte[] content) {
        return multipart(owner + "/problemes/" + problem + "/photos").file(new MockMultipartFile("photo", "x.jpg", "image/jpeg", content));
    }

    @Test
    void theSheetTellsTheWholeStory() throws Exception {
        long problem = report("20 Rue Fiche, Villeray");
        assertEquals("SIGNALE", sheet(problem).get("etape").asString());
        assertTrue(sheet(problem).get("projet").isNull());

        advance(approve(problem), "EN_COURS", "SUSPENDU", "EN_COURS", "TERMINE");
        JsonNode sheet = sheet(problem);
        assertEquals("Villeray", sheet.get("quartier").asString());
        assertEquals("Construction ABC Inc.", sheet.get("projet").get("prestataire").asString());
        assertEquals(900, sheet.get("projet").get("cout").asInt());
        for (String step : List.of("signalé", "Candidature", "confiés", "commencés", "suspendus", "repris", "terminés")) {
            assertTrue(events(sheet).has(step), step);
        }
        call(404, get("/api/problemes/999999"), null);
    }

    @Test
    void sampleReportsHaveAHistoryInOrder() throws Exception {
        List<String> dates = sheet(1).get("historique").findValuesAsString("date");
        assertTrue(dates.size() >= 3);
        assertEquals(dates.stream().sorted().toList(), dates);
        assertTrue(java.time.Instant.parse(dates.getLast()).isBefore(java.time.Instant.now().plusSeconds(5)));
    }

    @Test
    void aPhotoIsCleanedStoredAndDeletedByItsOwner() throws Exception {
        long problem = report("21 Rue Photo, Villeray");
        long photo = send(200, upload(MARIE, problem, picture(800, 600, "png"))).get("photoId").asLong();
        assertEquals(photo, sheet(problem).get("photos").get(0).asLong());

        var response = mvc.perform(get("/api/photos/" + photo)).andReturn().getResponse();
        assertEquals("image/jpeg", response.getContentType());
        assertEquals(800, ImageIO.read(new ByteArrayInputStream(response.getContentAsByteArray())).getWidth());

        call(403, delete(JEAN + "/problemes/" + problem + "/photos/" + photo), null);
        call(200, delete(MARIE + "/problemes/" + problem + "/photos/" + photo), null);
        call(404, get("/api/photos/" + photo), null);
    }

    @Test
    void badPhotosAreRefused() throws Exception {
        long problem = report("22 Rue Photo, Villeray");
        send(400, upload(MARIE, problem, "<svg onload=alert(1)>".getBytes(UTF_8)));
        send(400, upload(MARIE, problem, picture(5000, 10, "png")));
        send(403, upload(JEAN, problem, picture(10, 10, "jpg")));
        for (int i = 0; i < 3; i++) send(200, upload(MARIE, problem, picture(10, 10, "jpg")));
        send(409, upload(MARIE, problem, picture(10, 10, "jpg")));
    }

    @Test
    void oldPhotosDisappear() throws Exception {
        long problem = report("23 Rue Photo, Villeray");
        long kept = send(200, upload(MARIE, problem, picture(10, 10, "jpg"))).get("photoId").asLong();
        long old = send(200, upload(MARIE, problem, picture(10, 10, "jpg"))).get("photoId").asLong();
        photos.findById(old).ifPresent(p -> {
            p.setDateCreation(LocalDateTime.now().minusDays(8));
            photos.save(p);
        });
        photoService.effacerLesAnciennes();
        assertTrue(photos.existsById(kept));
        assertFalse(photos.existsById(old));
    }

    @Test
    void theResidentRatesTheRepairOnce() throws Exception {
        long problem = report("24 Rue Avis, Villeray");
        String url = MARIE + "/problemes/" + problem + "/avis";
        call(409, put(url), Map.of("note", 5));
        advance(approve(problem), "EN_COURS", "TERMINE");
        call(400, put(url), Map.of("note", 6));
        call(400, put(url), Map.of());
        call(403, put(JEAN + "/problemes/" + problem + "/avis"), Map.of("note", 1));
        call(200, put(url), Map.of("note", 4, "commentaire", "Beau travail"));
        call(409, put(url), Map.of("note", 1));
        call(409, put(MARIE + "/problemes/" + problem + "/rouvrir"), Map.of("raison", "Le trou est revenu"));
        assertEquals(4, sheet(problem).get("note").asInt());
        assertTrue(told("/api/prestataires/ABC123", "4 sur 5"));

        long next = report("25 Rue Avis, Villeray");
        approve(next);
        JsonNode applications = call(200, get("/api/stpm/candidatures?size=100"), null).get("data");
        assertTrue(StreamSupport.stream(applications.spliterator(), false)
            .anyMatch(a -> a.get("prestataire").asString().equals("Construction ABC Inc.") && a.get("nombreAvis").asInt() >= 1));
    }

    @Test
    void aBadRepairIsReopenedForTheSameCompany() throws Exception {
        long problem = report("26 Rue Rouverte, Villeray");
        String url = MARIE + "/problemes/" + problem + "/rouvrir";
        call(409, put(url), Map.of("raison", "Le trou est revenu"));
        long project = approve(problem);
        advance(project, "EN_COURS", "TERMINE");
        call(400, put(url), Map.of("raison", "non"));
        call(403, put(JEAN + "/problemes/" + problem + "/rouvrir"), Map.of("raison", "Le trou est revenu"));
        call(200, put(url), Map.of("raison", "Le trou est revenu"));
        assertEquals("APPROUVE", sheet(problem).get("etape").asString());
        assertTrue(events(sheet(problem)).has("Le trou est revenu"));
        assertTrue(told("/api/prestataires/ABC123", "rouvert"));
        assertTrue(told("/api/stpm", "rouvert"));
        advance(project, "TERMINE");
        assertEquals("TERMINE", sheet(problem).get("etape").asString());
    }

    @Test
    void followersHearAboutNewWorksInTheirNeighbourhood() throws Exception {
        String url = JEAN + "/abonnements";
        call(400, post(url), Map.of("type", "QUARTIER", "valeur", "Atlantide"));
        call(400, post(url), Map.of("type", "TYPE", "valeur", "PIZZA"));
        call(200, post(url), Map.of("type", "QUARTIER", "valeur", "Verdun"));
        call(200, post(url), Map.of("type", "QUARTIER", "valeur", "Verdun"));
        call(200, post(url), Map.of("type", "TYPE", "valeur", "TRAVAUX_ROUTIERS"));
        assertEquals(2, call(200, get(url), null).get("abonnements").size());

        advance(approve(report("27 Rue Suivie, Verdun")), "EN_COURS");
        List<String> messages = call(200, get(JEAN + "/notifications"), null).get("notifications").findValuesAsString("message")
            .stream().filter(m -> m.contains("27 Rue Suivie")).toList();
        assertEquals(2, messages.size(), "un message à l'approbation, un au début, même avec deux suivis");

        call(200, delete(url).param("type", "QUARTIER").param("valeur", "Verdun"), null);
        call(200, delete(url).param("type", "TYPE").param("valeur", "TRAVAUX_ROUTIERS"), null);
        approve(report("28 Rue Oubliée, Verdun"));
        assertFalse(told(JEAN, "28 Rue Oubliée"));
    }

    @Test
    void theMapShowsPermitsProjectsAndOpenReports() throws Exception {
        Map<String, Object> pinned = reportBody("29 Rue Carte, Villeray");
        pinned.put("latitude", 45.55);
        pinned.put("longitude", -73.62);
        long problem = call(200, post("/api/residents/problemes"), pinned).get("problemeId").asLong();
        report("30 Rue Sans Point, Villeray");
        assertEquals("SIGNALEMENT", point("29 Rue Carte").get("genre").asString());
        assertEquals(problem, point("29 Rue Carte").get("problemeId").asLong());
        assertEquals("PERMIS", point("Casgrain").get("genre").asString());
        assertNull(point("30 Rue Sans Point"));

        long project = approve(problem);
        assertEquals("PROJET", point("29 Rue Carte").get("genre").asString());
        advance(project, "EN_COURS", "TERMINE");
        assertNull(point("29 Rue Carte"));

        pinned.put("latitude", 48.85);
        call(400, post("/api/residents/problemes"), pinned);
        pinned.put("latitude", null);
        call(400, post("/api/residents/problemes"), pinned);
    }

    private JsonNode point(String place) throws Exception {
        List<JsonNode> found = StreamSupport.stream(call(200, get("/api/residents/travaux/carte"), null).get("points").spliterator(), false)
            .filter(p -> p.get("lieu").asString().contains(place)).toList();
        assertTrue(found.size() <= 1);
        return found.isEmpty() ? null : found.getFirst();
    }

    @Test
    void reportsCanBeFiltered() throws Exception {
        long open = report("31 Rue Filtrée, Villeray");
        long given = report("32 Rue Filtrée, Villeray");
        approve(given);
        call(200, put("/api/stpm/problemes/" + open + "/priorite"), Map.of("priorite", "ELEVEE"));

        assertEquals(List.of(given, open), ids("/api/stpm/problemes?recherche=filtree"));
        assertEquals(List.of(open, given), ids("/api/stpm/problemes?recherche=filtree&tri=priorite"));
        assertEquals(List.of(open), ids("/api/stpm/problemes?recherche=FILTREE villeray&priorite=ELEVEE"));
        assertEquals(List.of(given), ids("/api/stpm/problemes?recherche=filtree&etape=APPROUVE"));
        assertEquals(List.of(open), ids("/api/stpm/problemes?recherche=filtree&etape=SIGNALE"));
        assertEquals(List.of(), ids("/api/stpm/problemes?recherche=filtree&type=ENTRETIEN_PAYSAGER"));
        assertEquals(List.of(open), ids("/api/prestataires/problemes?recherche=filtree"));
        assertEquals(List.of(), ids("/api/prestataires/problemes?recherche=100%25"));
        call(400, get("/api/stpm/problemes?etape=PERDU"), null);
    }

    private List<Long> ids(String url) throws Exception {
        return StreamSupport.stream(call(200, get(url), null).get("data").spliterator(), false).map(n -> n.get("id").asLong()).toList();
    }

    @Test
    void statisticsFollowTheReports() throws Exception {
        JsonNode before = call(200, get("/api/stpm/statistiques"), null);
        long problem = report("33 Rue Chiffre, LaSalle");
        JsonNode reported = call(200, get("/api/stpm/statistiques"), null);
        assertEquals(before.get("aConfier").asInt() + 1, reported.get("aConfier").asInt());
        long project = approve(problem);
        assertEquals(before.get("enTravaux").asInt() + 1, call(200, get("/api/stpm/statistiques"), null).get("enTravaux").asInt());
        advance(project, "EN_COURS", "TERMINE");
        call(200, put(MARIE + "/problemes/" + problem + "/avis"), Map.of("note", 2));
        JsonNode after = call(200, get("/api/stpm/statistiques"), null);
        assertEquals(before.get("termines").asInt() + 1, after.get("termines").asInt());
        assertTrue(after.get("delaiMoyenJours").asDouble() >= 0);
        assertTrue(after.get("nombreAvis").asInt() >= 1);
        assertTrue(StreamSupport.stream(after.get("parQuartier").spliterator(), false)
            .anyMatch(q -> q.get("nom").asString().equals("LaSalle") && q.get("termines").asInt() == 1));
    }
}
