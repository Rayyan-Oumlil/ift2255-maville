package ca.udem.maville.repository;

import ca.udem.maville.entity.NotificationEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Repository pour les notifications
 */
@Repository
public interface NotificationRepository extends JpaRepository<NotificationEntity, Long> {
    List<NotificationEntity> findByTypeDestinataireAndDestinataireOrderByDateCreationDesc(String typeDestinataire, String destinataire);
}
