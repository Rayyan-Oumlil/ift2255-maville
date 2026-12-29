package ca.udem.maville.api.controller;

import ca.udem.maville.api.dto.CandidatureRequest;
import ca.udem.maville.api.dto.PaginatedResponse;
import ca.udem.maville.entity.CandidatureEntity;
import ca.udem.maville.entity.ProblemeEntity;
import ca.udem.maville.entity.ProjetEntity;
import ca.udem.maville.modele.StatutProjet;
import ca.udem.maville.modele.TypeTravaux;
import ca.udem.maville.modele.Priorite;
import ca.udem.maville.service.FiltreProblemes;
import ca.udem.maville.service.FiltreProblemes.Tri;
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
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

/**
 * REST Controller for service providers
 */
@RestController
@RequestMapping("/api/prestataires")
@Tag(name = "Service Providers", description = "Endpoints for service providers: view problems, submit applications, manage projects")
public class PrestataireController {
    public record Avancement(@NotNull(message = "Le statut est requis") StatutProjet statut) {}

    private final DatabaseStorageService dbStorage;
    private final SuiviTravauxService suivi;
    private final BoiteNotificationsService notifications;

    public PrestataireController(DatabaseStorageService dbStorage, SuiviTravauxService suivi, BoiteNotificationsService notifications) {
        this.dbStorage = dbStorage;
        this.suivi = suivi;
        this.notifications = notifications;
    }

    @GetMapping("/problemes")
    @Operation(summary = "View available problems",
               description = "Problems not yet given to a company, most recent first. With neq, dejaPostule tells which ones that company applied to")
    @Transactional(readOnly = true)
    public PaginatedResponse<Map<String, Object>> consulterProblemes(
            @RequestParam(required = false) String neq,
            @RequestParam(defaultValue = "") String recherche,
            @RequestParam(required = false) TypeTravaux type,
            @RequestParam(required = false) Priorite priorite,
            @RequestParam(defaultValue = "recents") Tri tri,
            @RequestParam(defaultValue = "0") @Min(0) int page, @RequestParam(defaultValue = "10") @Min(1) @Max(100) int size) {
        Page<ProblemeEntity> resultat = dbStorage.chercherProblemes(
            new FiltreProblemes(recherche, type, priorite, null, true, tri), page, size);
        Set<Long> dejaVises = neq == null ? Set.of() : suivi.problemesVisesPar(neq);
        return new PaginatedResponse<>(resultat.map(p -> {
            Map<String, Object> json = ProblemeJson.de(p);
            json.put("dejaPostule", dejaVises.contains(p.getId()));
            return json;
        }).getContent(), page, size, resultat.getTotalElements());
    }

    @PostMapping("/candidatures")
    @Operation(summary = "Submit an application")
    public Map<String, Object> soumettreCandidature(@Valid @RequestBody CandidatureRequest request) {
        CandidatureEntity candidature = suivi.postuler(request);
        return Map.of("success", true, "message", "Candidature envoyée", "candidatureId", candidature.getId());
    }

    @GetMapping("/{neq}/candidatures")
    @Operation(summary = "View a company's own applications", description = "Most recent first")
    @Transactional(readOnly = true)
    public Map<String, Object> consulterCandidatures(@PathVariable String neq) {
        List<Map<String, Object>> liste = dbStorage.findCandidaturesByPrestataire(neq).stream().map(CandidatureJson::de).toList();
        return Map.of("candidatures", liste, "total", liste.size());
    }

    @PutMapping("/{neq}/candidatures/{id}/annuler")
    @Operation(summary = "Withdraw an application that has no answer yet")
    public Map<String, Object> retirerCandidature(@PathVariable String neq, @PathVariable Long id) {
        suivi.retirer(neq, id);
        return Map.of("success", true, "message", "Candidature retirée");
    }

    @GetMapping("/{neq}/projets")
    @Operation(summary = "View a company's projects", description = "Most recent first")
    @Transactional(readOnly = true)
    public Map<String, Object> consulterProjetsDuPrestataire(@PathVariable String neq) {
        List<Map<String, Object>> projets = dbStorage.findProjetsByPrestataire(neq).stream()
            .map(PrestataireController::json).toList();
        return Map.of("projets", projets, "total", projets.size());
    }

    private static Map<String, Object> json(ProjetEntity p) {
        Map<String, Object> json = new HashMap<>();
        json.put("id", p.getId());
        json.put("problemeId", p.getProblemes().getFirst().getId());
        json.put("note", p.getProblemes().getFirst().getNote());
        json.put("description", p.getDescriptionProjet());
        json.put("statut", p.getStatut().getDescription());
        json.put("localisation", p.getLocalisation());
        json.put("cout", p.getCout());
        json.put("dateDebut", Objects.toString(p.getDateDebutPrevue(), null));
        json.put("dateFin", Objects.toString(p.getDateFinPrevue(), null));
        json.put("dateFinReelle", Objects.toString(p.getDateFinReelle(), null));
        return json;
    }

    @PutMapping("/projets/{id}")
    @Operation(summary = "Move a project forward",
               description = "APPROUVE to EN_COURS, EN_COURS to SUSPENDU or TERMINE, SUSPENDU to EN_COURS. The resident and the city are told")
    public Map<String, Object> mettreAJourProjet(@PathVariable Long id, @Valid @RequestBody Avancement demande) {
        suivi.avancer(id, demande.statut());
        return Map.of("success", true, "message", "Projet mis à jour");
    }

    @GetMapping("/{neq}/notifications")
    public Map<String, Object> consulterNotifications(@PathVariable String neq) {
        return notifications.lire(Boite.prestataire(neq));
    }

    @PutMapping("/{neq}/notifications/marquer-lu")
    public Map<String, Object> marquerNotificationsLues(@PathVariable String neq) {
        return notifications.marquerToutesLues(Boite.prestataire(neq));
    }

    @PutMapping("/{neq}/notifications/{id}/marquer-lu")
    public Map<String, Object> marquerNotificationLue(@PathVariable String neq, @PathVariable Long id) {
        return notifications.marquerLue(Boite.prestataire(neq), id);
    }

    @DeleteMapping("/{neq}/notifications/{id}")
    public Map<String, Object> supprimerNotification(@PathVariable String neq, @PathVariable Long id) {
        return notifications.supprimer(Boite.prestataire(neq), id);
    }

    @DeleteMapping("/{neq}/notifications")
    public Map<String, Object> supprimerToutesNotifications(@PathVariable String neq) {
        return notifications.vider(Boite.prestataire(neq));
    }
}
