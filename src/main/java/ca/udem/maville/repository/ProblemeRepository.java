package ca.udem.maville.repository;

import ca.udem.maville.entity.ProblemeEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;

public interface ProblemeRepository extends JpaRepository<ProblemeEntity, Long>, JpaSpecificationExecutor<ProblemeEntity> {
    @Override
    @EntityGraph(attributePaths = {"declarant"})
    Page<ProblemeEntity> findAll(Specification<ProblemeEntity> filtre, Pageable page);

    List<ProblemeEntity> findByDeclarantEmail(String email);

    List<ProblemeEntity> findByLieu(String lieu);
}
