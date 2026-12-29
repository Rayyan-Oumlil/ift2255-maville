package ca.udem.maville;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.fail;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
    "spring.datasource.url=jdbc:h2:mem:flow;DB_CLOSE_DELAY=-1",
    "spring.datasource.username=sa",
    "spring.datasource.password=",
    "spring.datasource.driver-class-name=org.h2.Driver",
    "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect"
})
@AutoConfigureMockMvc
class CoreFlowTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;

    private JsonNode body(org.springframework.test.web.servlet.RequestBuilder request) throws Exception {
        return json.readTree(mvc.perform(request).andExpect(status().isOk()).andReturn().getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8));
    }

    private String write(Object value) throws Exception {
        return json.writeValueAsString(value);
    }

    @Test
    void staffDemoAccountCanSignIn() throws Exception {
        JsonNode login = body(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
            .content(write(Map.of("identifier", "stpm1", "password", "password123"))));
        assertEquals("STPM", login.get("type").asText());
    }

    @Test
    void reportMovesFromSubmittedToApproved() throws Exception {
        long problemId = body(post("/api/residents/problemes").contentType(MediaType.APPLICATION_JSON)
            .content(write(Map.of("residentId", "marie@test.com", "lieu", "10 Rue Test, Villeray",
                "description", "Un trou dans la chaussée", "type", "TRAVAUX_ROUTIERS"))))
            .get("problemeId").asLong();
        assertEquals("SIGNALE", stage(problemId));

        long applicationId = body(post("/api/prestataires/candidatures").contentType(MediaType.APPLICATION_JSON)
            .content(write(Map.of("prestataireId", "ABC123", "description", "Réparation complète de la chaussée",
                "dateDebut", LocalDate.now().plusDays(3).toString(), "dateFin", LocalDate.now().plusDays(5).toString(),
                "cout", 900, "problemesVises", List.of(problemId)))))
            .get("candidatureId").asLong();
        assertEquals("CANDIDATURE", stage(problemId));

        body(put("/api/stpm/candidatures/" + applicationId + "/valider").contentType(MediaType.APPLICATION_JSON)
            .content(write(Map.of("accepter", true))));
        assertEquals("APPROUVE", stage(problemId));
    }

    @Test
    void reportTextIsStoredAsTyped() throws Exception {
        String description = "Un trou devant l'école \"Jarry\"";
        long problemId = body(post("/api/residents/problemes").contentType(MediaType.APPLICATION_JSON)
            .content(write(Map.of("residentId", "marie@test.com", "lieu", "12 Rue de l'Église", "description", description, "type", "ENTRETIEN_URBAIN"))))
            .get("problemeId").asLong();
        for (JsonNode report : body(get("/api/residents/marie@test.com/problemes")).get("data")) {
            if (report.get("id").asLong() == problemId) {
                assertEquals(description, report.get("description").asText());
                assertEquals("12 Rue de l'Église", report.get("lieu").asText());
                return;
            }
        }
        fail("report not listed");
    }

    private String stage(long problemId) throws Exception {
        for (JsonNode report : body(get("/api/residents/marie@test.com/problemes")).get("data")) {
            if (report.get("id").asLong() == problemId) {
                return report.get("etape").asText();
            }
        }
        return null;
    }
}
