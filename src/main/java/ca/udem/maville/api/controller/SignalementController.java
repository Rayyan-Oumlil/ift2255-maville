package ca.udem.maville.api.controller;

import ca.udem.maville.api.exception.ResourceNotFoundException;
import ca.udem.maville.entity.ProblemeEntity;
import ca.udem.maville.entity.ProjetEntity;
import ca.udem.maville.modele.Quartiers;
import ca.udem.maville.service.DatabaseStorageService;
import ca.udem.maville.service.Dates;
import ca.udem.maville.service.HistoriqueService;
import ca.udem.maville.service.PhotoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@RestController
@RequestMapping("/api")
@Tag(name = "Reports", description = "One report with its photos, project and history, for every role")
public class SignalementController {
    private static final Duration CACHE_PHOTO = Duration.ofHours(1);

    private final DatabaseStorageService stockage;
    private final HistoriqueService historique;
    private final PhotoService photos;

    public SignalementController(DatabaseStorageService stockage, HistoriqueService historique, PhotoService photos) {
        this.stockage = stockage;
        this.historique = historique;
        this.photos = photos;
    }

    @GetMapping("/quartiers")
    @Operation(summary = "Neighbourhoods the reports can be filed under")
    public List<String> quartiers() {
        return Quartiers.noms();
    }

    @GetMapping("/problemes/{id}")
    @Operation(summary = "View one report", description = "projet is null until the city picks a company")
    @Transactional(readOnly = true)
    public Map<String, Object> consulter(@PathVariable Long id) {
        ProblemeEntity probleme = stockage.findProblemeById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Ce signalement n'existe pas"));
        Map<String, Object> fiche = ProblemeJson.de(probleme);
        fiche.put("declarantEmail", probleme.getDeclarant().getEmail());
        fiche.put("quartier", Quartiers.de(probleme.getLieu()));
        fiche.put("latitude", probleme.getLatitude());
        fiche.put("longitude", probleme.getLongitude());
        fiche.put("note", probleme.getNote());
        fiche.put("avis", probleme.getAvis());
        fiche.put("photos", photos.de(id));
        fiche.put("projet", probleme.getProjets().stream().findFirst().map(SignalementController::projet).orElse(null));
        fiche.put("historique", historique.de(id).stream()
            .map(e -> Map.of("message", e.getMessage(), "date", Dates.iso(e.getDate()))).toList());
        return fiche;
    }

    private static Map<String, Object> projet(ProjetEntity p) {
        Map<String, Object> json = new HashMap<>();
        json.put("prestataire", p.getPrestataire().getNomEntreprise());
        json.put("description", p.getDescriptionProjet());
        json.put("statut", p.getStatut().getDescription());
        json.put("cout", p.getCout());
        json.put("dateDebut", Objects.toString(p.getDateDebutPrevue(), null));
        json.put("dateFin", Objects.toString(p.getDateFinPrevue(), null));
        json.put("dateFinReelle", Objects.toString(p.getDateFinReelle(), null));
        return json;
    }

    @GetMapping("/photos/{id}")
    public ResponseEntity<byte[]> photo(@PathVariable Long id) {
        return ResponseEntity.ok()
            .contentType(MediaType.IMAGE_JPEG)
            .cacheControl(CacheControl.maxAge(CACHE_PHOTO))
            .header("X-Content-Type-Options", "nosniff")
            .body(photos.contenu(id));
    }
}
