package ca.udem.maville.repository;

import ca.udem.maville.entity.ProjetEntity;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ProjetRepository extends JpaRepository<ProjetEntity, Long> {
    record Reputation(Long prestataireId, Double moyenne, Long nombre) {}

    @EntityGraph(attributePaths = {"prestataire", "problemes"})
    @Query("SELECT p FROM ProjetEntity p WHERE p.prestataire.numeroEntreprise = :neq ORDER BY p.id DESC")
    List<ProjetEntity> findByPrestataireNeq(@Param("neq") String neq);

    /** La note moyenne que les résidents donnent à chaque entreprise. */
    @Query("SELECT new ca.udem.maville.repository.ProjetRepository$Reputation(p.prestataire.id, AVG(pr.note), COUNT(pr.note)) "
         + "FROM ProjetEntity p JOIN p.problemes pr WHERE pr.note IS NOT NULL GROUP BY p.prestataire.id")
    List<Reputation> reputations();
}
