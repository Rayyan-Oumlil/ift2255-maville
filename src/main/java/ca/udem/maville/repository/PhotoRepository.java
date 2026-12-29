package ca.udem.maville.repository;

import ca.udem.maville.entity.PhotoEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface PhotoRepository extends JpaRepository<PhotoEntity, Long> {
    /** Les numéros seuls : une liste ne charge jamais les images. */
    @Query("SELECT p.id FROM PhotoEntity p WHERE p.problemeId = :problemeId ORDER BY p.id")
    List<Long> findIds(@Param("problemeId") Long problemeId);

    long countByDateCreationAfter(LocalDateTime date);

    @Modifying
    @Query("DELETE FROM PhotoEntity p WHERE p.dateCreation < :date")
    int deleteAvant(@Param("date") LocalDateTime date);
}
