package com.soporteia.articulo.infrastructure.persistence;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

interface ArticuloJpaRepository
        extends JpaRepository<ArticuloJpaEntity, Long>, JpaSpecificationExecutor<ArticuloJpaEntity> {

    boolean existsByCodigo(String codigo);

    boolean existsByCategoriaId(Long categoriaId);

    Optional<ArticuloJpaEntity> findByCodigo(String codigo);
}
