package ca.udem.maville.repository;

import ca.udem.maville.entity.EvenementEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface EvenementRepository extends JpaRepository<EvenementEntity, Long> {
    List<EvenementEntity> findByProblemeIdOrderByDateAscIdAsc(Long problemeId);

    boolean existsByProblemeId(Long problemeId);
}
