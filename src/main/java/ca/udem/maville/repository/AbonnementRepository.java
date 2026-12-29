package ca.udem.maville.repository;

import ca.udem.maville.entity.AbonnementEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AbonnementRepository extends JpaRepository<AbonnementEntity, Long> {
    List<AbonnementEntity> findByResidentEmailOrderById(String residentEmail);

    List<AbonnementEntity> findByResidentEmailAndTypeAndValeur(String residentEmail, String type, String valeur);

    List<AbonnementEntity> findByTypeAndValeur(String type, String valeur);
}
