package ca.udem.maville.api.controller;

import ca.udem.maville.api.dto.PaginatedResponse;
import ca.udem.maville.api.dto.ProblemeRequest;
import ca.udem.maville.entity.ProblemeEntity;
import ca.udem.maville.service.*;
import ca.udem.maville.service.AbonnementService.Sujet;
import ca.udem.maville.service.BoiteNotificationsService.Boite;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.MediaType;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * REST Controller for residents
 */
@RestController
@RequestMapping("/api/residents")
@Tag(name = "Residents", description = "Endpoints for residents: report problems, view public works and notifications")
public class ResidentController {
    public record Suivi(@NotNull(message = "Choisissez un quartier ou un type") Sujet type,
                        @NotBlank(message = "Choisissez une valeur") String valeur) {}
    public record Avis(@NotNull(message = "Choisissez une note") @Min(value = 1, message = NOTE) @Max(value = 5, message = NOTE) Integer note,
                       @Size(max = 500, message = "Le commentaire contient au plus 500 caractères") String commentaire) {}
    public record Reouverture(@NotBlank(message = RAISON) @Size(min = 10, max = 500, message = RAISON) String raison) {}

    private static final String NOTE = "La note va de 1 à 5";
    private static final String RAISON = "Expliquez ce qui ne va pas, en 10 à 500 caractères";

    private final DatabaseStorageService dbStorage;
    private final SuiviTravauxService suivi;
    private final TravauxVilleService travaux;
    private final BoiteNotificationsService notifications;
    private final AbonnementService abonnements;
    private final PhotoService photos;

    public ResidentController(DatabaseStorageService dbStorage, SuiviTravauxService suivi, TravauxVilleService travaux,
                              BoiteNotificationsService notifications, AbonnementService abonnements, PhotoService photos) {
        this.dbStorage = dbStorage;
        this.suivi = suivi;
        this.travaux = travaux;
        this.notifications = notifications;
        this.abonnements = abonnements;
        this.photos = photos;
    }

    @PostMapping("/problemes")
    @Operation(summary = "Report a problem", description = "Allows a resident to report a road or urban problem")
    public Map<String, Object> signalerProbleme(@Valid @RequestBody ProblemeRequest request) {
        ProblemeEntity probleme = suivi.signaler(request);
        return Map.of("success", true, "message", "Problème signalé", "problemeId", probleme.getId());
    }

    @GetMapping("/{email}/problemes")
    @Operation(summary = "View a resident's own reports", description = "Most recent first, with the current step of each")
    @Transactional(readOnly = true)
    public Map<String, Object> consulterSignalements(@PathVariable String email) {
        return Map.of("data", dbStorage.findProblemesByResident(email).stream()
            .sorted(Comparator.comparing(ProblemeEntity::getDateSignalement).reversed())
            .map(p -> {
                Map<String, Object> json = ProblemeJson.de(p);
                json.put("note", p.getNote());
                return json;
            }).toList());
    }

    @GetMapping("/travaux")
    @Operation(summary = "View ongoing public works",
               description = "MaVille projects and City of Montreal permits. recherche matches title, place, borough and company")
    @Transactional(readOnly = true)
    public PaginatedResponse<Map<String, Object>> consulterTravaux(
            @RequestParam(required = false) String quartier,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String recherche,
            @RequestParam(defaultValue = "0") @Min(0) int page, @RequestParam(defaultValue = "10") @Min(1) @Max(100) int size) {
        TravauxVilleService.Resultat resultat = travaux.chercher(quartier, type, recherche);
        List<Map<String, Object>> tous = resultat.travaux();
        PaginatedResponse<Map<String, Object>> reponse = new PaginatedResponse<>(
            tous.stream().skip((long) page * size).limit(size).toList(), page, size, tous.size());
        reponse.setAvertissement(resultat.avertissement());
        return reponse;
    }

    @GetMapping("/travaux/carte")
    @Operation(summary = "Points for the map", description = "City permits, MaVille projects not finished and reports waiting for a company")
    public Map<String, Object> consulterCarte(@RequestParam(required = false) String recherche) {
        TravauxVilleService.Resultat resultat = travaux.points(recherche);
        Map<String, Object> reponse = new HashMap<>();
        reponse.put("points", resultat.travaux());
        reponse.put("avertissement", resultat.avertissement());
        return reponse;
    }

    @GetMapping("/{email}/notifications")
    public Map<String, Object> consulterNotifications(@PathVariable String email) {
        return notifications.lire(Boite.resident(email));
    }

    @PutMapping("/{email}/notifications/marquer-lu")
    public Map<String, Object> marquerNotificationsLues(@PathVariable String email) {
        return notifications.marquerToutesLues(Boite.resident(email));
    }

    @PutMapping("/{email}/notifications/{id}/marquer-lu")
    public Map<String, Object> marquerNotificationLue(@PathVariable String email, @PathVariable Long id) {
        return notifications.marquerLue(Boite.resident(email), id);
    }

    @DeleteMapping("/{email}/notifications/{id}")
    public Map<String, Object> supprimerNotification(@PathVariable String email, @PathVariable Long id) {
        return notifications.supprimer(Boite.resident(email), id);
    }

    @DeleteMapping("/{email}/notifications")
    public Map<String, Object> supprimerToutesNotifications(@PathVariable String email) {
        return notifications.vider(Boite.resident(email));
    }

    @GetMapping("/{email}/abonnements")
    @Operation(summary = "View followed neighbourhoods and types of works")
    public Map<String, Object> consulterAbonnements(@PathVariable String email) {
        return Map.of("abonnements", abonnements.de(email).stream()
            .map(a -> Map.of("type", a.getType(), "valeur", a.getValeur())).toList());
    }

    @PostMapping("/{email}/abonnements")
    @Operation(summary = "Follow a neighbourhood or a type of works", description = "New works there create a notification")
    public Map<String, Object> suivre(@PathVariable String email, @Valid @RequestBody Suivi suivi) {
        abonnements.suivre(email, suivi.type(), suivi.valeur());
        return Map.of("success", true, "message", "Suivi ajouté");
    }

    @DeleteMapping("/{email}/abonnements")
    public Map<String, Object> oublier(@PathVariable String email, @RequestParam Sujet type, @RequestParam String valeur) {
        abonnements.oublier(email, type, valeur);
        return Map.of("success", true, "message", "Suivi retiré");
    }

    @PutMapping("/{email}/problemes/{id}/avis")
    @Operation(summary = "Confirm a finished repair and rate it from 1 to 5", description = "Once, by the resident who reported it")
    public Map<String, Object> donnerAvis(@PathVariable String email, @PathVariable Long id, @Valid @RequestBody Avis avis) {
        suivi.confirmer(email, id, avis.note(), avis.commentaire());
        return Map.of("success", true, "message", "Merci pour votre avis");
    }

    @PutMapping("/{email}/problemes/{id}/rouvrir")
    @Operation(summary = "Say that a finished repair did not solve the problem", description = "The same company takes the project back")
    public Map<String, Object> rouvrir(@PathVariable String email, @PathVariable Long id, @Valid @RequestBody Reouverture demande) {
        suivi.rouvrir(email, id, demande.raison().strip());
        return Map.of("success", true, "message", "Signalement rouvert");
    }

    @PostMapping(path = "/{email}/problemes/{id}/photos", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Add a photo to a report", description = "JPEG or PNG, up to 3 per report, deleted after 7 days")
    public Map<String, Object> ajouterPhoto(@PathVariable String email, @PathVariable Long id, @RequestPart MultipartFile photo) throws IOException {
        return Map.of("success", true, "photoId", photos.ajouter(email, id, photo.getBytes()));
    }

    @DeleteMapping("/{email}/problemes/{id}/photos/{photoId}")
    public Map<String, Object> supprimerPhoto(@PathVariable String email, @PathVariable Long id, @PathVariable Long photoId) {
        photos.supprimer(email, id, photoId);
        return Map.of("success", true, "message", "Photo supprimée");
    }
}
