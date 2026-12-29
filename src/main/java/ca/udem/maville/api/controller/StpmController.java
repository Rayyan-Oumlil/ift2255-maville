package ca.udem.maville.api.controller;

import ca.udem.maville.api.dto.PaginatedResponse;
import ca.udem.maville.api.exception.ResourceNotFoundException;
import ca.udem.maville.entity.CandidatureEntity;
import ca.udem.maville.entity.ProblemeEntity;
import ca.udem.maville.entity.ProjetEntity;
import ca.udem.maville.modele.EtapeSignalement;
import ca.udem.maville.modele.Priorite;
import ca.udem.maville.modele.TypeTravaux;
import ca.udem.maville.repository.ProjetRepository.Reputation;
import ca.udem.maville.service.FiltreProblemes;
import ca.udem.maville.service.FiltreProblemes.Tri;
import ca.udem.maville.service.StatistiquesService;
import ca.udem.maville.service.BoiteNotificationsService;
import ca.udem.maville.service.BoiteNotificationsService.Boite;
import ca.udem.maville.service.DatabaseStorageService;
import ca.udem.maville.service.SuiviTravauxService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import org.springframework.data.domain.Page;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

/**
 * REST Controller for STPM agents (city staff)
 */
@RestController
@RequestMapping("/api/stpm")
@Tag(name = "STPM", description = "Endpoints for STPM agents: validate applications, manage problems and priorities")
public class StpmController {
    private static final Boite VILLE = Boite.ville();

    public record Decision(@NotNull(message = "Indiquez si la candidature est acceptée ou refusée") Boolean accepter) {}
    public record NouvellePriorite(@NotNull(message = "La priorité est requise") Priorite priorite) {}

    private final DatabaseStorageService dbStorage;
    private final SuiviTravauxService suivi;
    private final BoiteNotificationsService notifications;
    private final StatistiquesService statistiques;

    public StpmController(DatabaseStorageService dbStorage, SuiviTravauxService suivi,
                          BoiteNotificationsService notifications, StatistiquesService statistiques) {
        this.dbStorage = dbStorage;
        this.suivi = suivi;
        this.notifications = notifications;
        this.statistiques = statistiques;
    }

    @GetMapping("/candidatures")
    @Operation(summary = "View applications", description = "Applications waiting for a decision first, then the most recent")
    @Transactional(readOnly = true)
    public PaginatedResponse<Map<String, Object>> consulterCandidatures(
            @RequestParam(defaultValue = "0") @Min(0) int page, @RequestParam(defaultValue = "10") @Min(1) @Max(100) int size) {
        Page<CandidatureEntity> resultat = dbStorage.findAllCandidatures(page, size);
        Map<Long, Reputation> reputations = statistiques.reputations();
        return new PaginatedResponse<>(resultat.map(c -> {
            Map<String, Object> json = CandidatureJson.de(c);
            Reputation reputation = reputations.get(c.getPrestataire().getId());
            json.put("noteMoyenne", reputation == null ? null : reputation.moyenne());
            json.put("nombreAvis", reputation == null ? 0 : reputation.nombre());
            return json;
        }).getContent(), page, size, resultat.getTotalElements());
    }

    @PutMapping("/candidatures/{id}/valider")
    @Operation(summary = "Accept or refuse an application",
               description = "Accepting creates a project and refuses the other applications for the same problem")
    public Map<String, Object> validerCandidature(@PathVariable Long id, @Valid @RequestBody Decision decision) {
        Optional<ProjetEntity> projet = suivi.decider(id, decision.accepter());
        Map<String, Object> reponse = new HashMap<>();
        reponse.put("success", true);
        reponse.put("message", projet.isPresent() ? "Candidature acceptée et projet créé" : "Candidature refusée");
        projet.ifPresent(p -> reponse.put("projetId", p.getId()));
        return reponse;
    }

    @GetMapping("/problemes")
    @Operation(summary = "View problems", description = "Open ones by default, etape=TERMINE for finished ones. recherche ignores accents and case")
    @Transactional(readOnly = true)
    public PaginatedResponse<Map<String, Object>> consulterProblemes(
            @RequestParam(defaultValue = "") String recherche,
            @RequestParam(required = false) TypeTravaux type,
            @RequestParam(required = false) Priorite priorite,
            @RequestParam(required = false) EtapeSignalement etape,
            @RequestParam(defaultValue = "recents") Tri tri,
            @RequestParam(defaultValue = "0") @Min(0) int page, @RequestParam(defaultValue = "10") @Min(1) @Max(100) int size) {
        Page<ProblemeEntity> resultat = dbStorage.chercherProblemes(
            new FiltreProblemes(recherche, type, priorite, etape, false, tri), page, size);
        return new PaginatedResponse<>(resultat.map(ProblemeJson::de).getContent(), page, size, resultat.getTotalElements());
    }

    @GetMapping("/statistiques")
    @Operation(summary = "Figures for the city dashboard", description = "Counted from the reports and projects at the time of the call")
    public StatistiquesService.Bilan consulterStatistiques() {
        return statistiques.bilan();
    }

    @PutMapping("/problemes/{id}/priorite")
    @Operation(summary = "Modify a problem's priority", description = "FAIBLE, MOYENNE or ELEVEE")
    @Transactional
    public Map<String, Object> modifierPrioriteProbleme(@PathVariable Long id, @Valid @RequestBody NouvellePriorite demande) {
        ProblemeEntity probleme = dbStorage.findProblemeById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Problème introuvable"));
        probleme.setPriorite(demande.priorite());
        return Map.of("success", true, "message", "Priorité modifiée");
    }

    @GetMapping("/notifications")
    public Map<String, Object> consulterNotifications() {
        return notifications.lire(VILLE);
    }

    @PutMapping("/notifications/marquer-lu")
    public Map<String, Object> marquerNotificationsLues() {
        return notifications.marquerToutesLues(VILLE);
    }

    @PutMapping("/notifications/{id}/marquer-lu")
    public Map<String, Object> marquerNotificationLue(@PathVariable Long id) {
        return notifications.marquerLue(VILLE, id);
    }

    @DeleteMapping("/notifications/{id}")
    public Map<String, Object> supprimerNotification(@PathVariable Long id) {
        return notifications.supprimer(VILLE, id);
    }

    @DeleteMapping("/notifications")
    public Map<String, Object> supprimerToutesNotifications() {
        return notifications.vider(VILLE);
    }
}
