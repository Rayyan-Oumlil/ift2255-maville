package ca.udem.maville.service;

import ca.udem.maville.api.exception.ForbiddenException;
import ca.udem.maville.api.exception.ResourceNotFoundException;
import ca.udem.maville.entity.NotificationEntity;
import ca.udem.maville.repository.NotificationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** La boîte de notifications d'un résident, d'une entreprise ou de la Ville. */
@Service
@Transactional
public class BoiteNotificationsService {
    /** Propriétaire d'une boîte : un rôle et son courriel ou NEQ. */
    public record Boite(String role, String destinataire) {
        public static Boite resident(String email) { return new Boite("RESIDENT", email); }
        public static Boite prestataire(String neq) { return new Boite("PRESTATAIRE", neq); }
        public static Boite ville() { return new Boite("STPM", "STPM"); }
    }

    private final NotificationRepository notifications;

    public BoiteNotificationsService(NotificationRepository notifications) {
        this.notifications = notifications;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> lire(Boite boite) {
        List<NotificationEntity> toutes = contenu(boite);
        return Map.of(
            "notifications", toutes.stream().map(BoiteNotificationsService::json).toList(),
            "total", toutes.size(),
            "non_lues", toutes.stream().filter(n -> !n.isLu()).count());
    }

    public Map<String, Object> marquerLue(Boite boite, Long id) {
        trouver(boite, id).setLu(true);
        return succes("Notification marquée comme lue");
    }

    public Map<String, Object> marquerToutesLues(Boite boite) {
        contenu(boite).forEach(n -> n.setLu(true));
        return succes("Notifications marquées comme lues");
    }

    public Map<String, Object> supprimer(Boite boite, Long id) {
        notifications.delete(trouver(boite, id));
        return succes("Notification supprimée");
    }

    public Map<String, Object> vider(Boite boite) {
        notifications.deleteAll(contenu(boite));
        return succes("Notifications supprimées");
    }

    private List<NotificationEntity> contenu(Boite boite) {
        return notifications.findByTypeDestinataireAndDestinataireOrderByDateCreationDesc(boite.role(), boite.destinataire());
    }

    private NotificationEntity trouver(Boite boite, Long id) {
        NotificationEntity notification = notifications.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Notification introuvable"));
        if (!boite.equals(new Boite(notification.getTypeDestinataire(), notification.getDestinataire()))) {
            throw new ForbiddenException("Cette notification ne vous appartient pas");
        }
        return notification;
    }

    private static Map<String, Object> json(NotificationEntity n) {
        Map<String, Object> corps = new HashMap<>();
        corps.put("id", n.getId().toString());
        corps.put("message", n.getMessage());
        corps.put("type", n.getTypeChangement());
        corps.put("date", Dates.iso(n.getDateCreation()));
        corps.put("lu", n.isLu());
        corps.put("problemeId", n.getProblemeId());
        return corps;
    }

    private static Map<String, Object> succes(String message) {
        return Map.of("success", true, "message", message);
    }
}
