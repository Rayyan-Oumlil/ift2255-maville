package ca.udem.maville.api.controller;

import ca.udem.maville.api.dto.PaginatedResponse;
import ca.udem.maville.api.dto.ProblemeRequest;
import ca.udem.maville.entity.AbonnementEntity;
import ca.udem.maville.entity.ProblemeEntity;
import ca.udem.maville.modele.EtapeSignalement;
import ca.udem.maville.service.BoiteNotificationsService;
import ca.udem.maville.service.BoiteNotificationsService.Boite;
import ca.udem.maville.service.DatabaseStorageService;
import ca.udem.maville.service.Dates;
import ca.udem.maville.service.SuiviTravauxService;
import ca.udem.maville.service.TravauxVilleService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.*;

/**
 * REST Controller for residents
 */
@RestController
@RequestMapping("/api/residents")
@Tag(name = "Residents", description = "Endpoints for residents: report problems, view public works and notifications")
public class ResidentController {
    private static final Logger logger = LoggerFactory.getLogger(ResidentController.class);

    private final DatabaseStorageService dbStorage;
    private final SuiviTravauxService suivi;
    private final TravauxVilleService travaux;
    private final BoiteNotificationsService notifications;

    public ResidentController(DatabaseStorageService dbStorage, SuiviTravauxService suivi,
                              TravauxVilleService travaux, BoiteNotificationsService notifications) {
        this.dbStorage = dbStorage;
        this.suivi = suivi;
        this.travaux = travaux;
        this.notifications = notifications;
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
            .map(p -> Map.of(
                "id", p.getId(),
                "lieu", p.getLieu(),
                "description", Objects.toString(p.getDescription(), ""),
                "type", p.getTypeProbleme().getDescription(),
                "date", Dates.iso(p.getDateSignalement()),
                "etape", EtapeSignalement.de(p).name()))
            .toList());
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

    @PostMapping("/{email}/abonnements")
    @Transactional
    public ResponseEntity<?> creerAbonnement(@PathVariable String email, @RequestBody Map<String, Object> requestData) {
        String type = (String) requestData.get("type");
        String valeur = (String) requestData.get("valeur");
        
        dbStorage.createAbonnement(email, type, valeur);
        
        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("message", "Abonnement créé avec succès");
        return ResponseEntity.ok(response);
    }
    
    @GetMapping("/{email}/abonnements")
    public ResponseEntity<?> consulterAbonnements(@PathVariable String email) {
        List<AbonnementEntity> mesAbonnements = dbStorage.findAbonnementsByResident(email);
        
        List<Map<String, Object>> abonnementsJson = new ArrayList<>();
        for (AbonnementEntity a : mesAbonnements) {
            Map<String, Object> abo = new HashMap<>();
            abo.put("type", a.getType());
            abo.put("valeur", a.getValeur());
            abonnementsJson.add(abo);
        }
        
        Map<String, Object> response = new HashMap<>();
        response.put("abonnements", abonnementsJson);
        response.put("total", abonnementsJson.size());
        return ResponseEntity.ok(response);
    }
    
    @GetMapping("/{email}/preferences")
    @Operation(summary = "Get resident preferences")
    public ResponseEntity<?> getPreferences(@PathVariable @org.springframework.lang.NonNull String email) {
        try {
            ca.udem.maville.entity.PreferenceEntity prefs = dbStorage.findOrCreatePreferencesByEmail(email);
            
            Map<String, Object> response = new HashMap<>();
            Boolean notificationsEmail = prefs.getNotificationsEmail();
            Boolean notificationsQuartier = prefs.getNotificationsQuartier();
            List<String> notificationsType = prefs.getNotificationsType();
            response.put("success", true);
            response.put("preferences", Map.of(
                "notificationsEmail", notificationsEmail != null ? notificationsEmail : true,
                "notificationsQuartier", notificationsQuartier != null ? notificationsQuartier : true,
                "notificationsType", notificationsType != null ? notificationsType : new ArrayList<>()
            ));
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            logger.error("Erreur lors de la récupération des préférences pour {}", email, e);
            Map<String, Object> error = new HashMap<>();
            error.put("success", false);
            error.put("message", "Erreur lors de la récupération des préférences");
            return ResponseEntity.status(500).body(error);
        }
    }
    
    @PutMapping("/{email}/preferences")
    @Transactional
    @Operation(summary = "Update resident preferences")
    public ResponseEntity<?> modifierPreferences(@PathVariable String email, @RequestBody Map<String, Object> preferences) {
        try {
            Boolean notificationsEmail = preferences.get("notificationsEmail") != null 
                ? (Boolean) preferences.get("notificationsEmail") : null;
            Boolean notificationsQuartier = preferences.get("notificationsQuartier") != null 
                ? (Boolean) preferences.get("notificationsQuartier") : null;
            @SuppressWarnings("unchecked")
            List<String> notificationsType = preferences.get("notificationsType") != null 
                ? (List<String>) preferences.get("notificationsType") : null;
            
            ca.udem.maville.entity.PreferenceEntity savedPrefs = dbStorage.savePreferences(
                email, null, notificationsEmail, notificationsQuartier, notificationsType
            );
            
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Préférences mises à jour avec succès");
            response.put("preferences", Map.of(
                "notificationsEmail", savedPrefs.getNotificationsEmail(),
                "notificationsQuartier", savedPrefs.getNotificationsQuartier(),
                "notificationsType", savedPrefs.getNotificationsType()
            ));
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            logger.error("Erreur lors de la mise à jour des préférences pour {}", email, e);
            Map<String, Object> error = new HashMap<>();
            error.put("success", false);
            error.put("message", "Erreur lors de la mise à jour des préférences: " + e.getMessage());
            return ResponseEntity.status(500).body(error);
        }
    }
}

