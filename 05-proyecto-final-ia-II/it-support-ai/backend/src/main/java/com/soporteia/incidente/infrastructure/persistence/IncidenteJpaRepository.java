package com.soporteia.incidente.infrastructure.persistence;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

interface IncidenteJpaRepository
        extends JpaRepository<IncidenteJpaEntity, Long>, JpaSpecificationExecutor<IncidenteJpaEntity> {

    boolean existsByCategoriaId(Long categoriaId);
}
