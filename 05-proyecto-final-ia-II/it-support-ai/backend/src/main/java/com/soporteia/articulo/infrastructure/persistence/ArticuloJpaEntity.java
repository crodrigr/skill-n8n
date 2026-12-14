package com.soporteia.articulo.infrastructure.persistence;

import java.time.Instant;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityListeners;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

@Entity
@Table(name = "articulo_conocimiento")
@EntityListeners(AuditingEntityListener.class)
class ArticuloJpaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    Long id;

    @Column(nullable = false, length = 50, unique = true, updatable = false)
    String codigo;

    @Column(nullable = false, length = 200)
    String titulo;

    @Column(name = "categoria_id", nullable = false)
    Long categoriaId;

    @Column(nullable = false, columnDefinition = "text")
    String problema;
    @Column(columnDefinition = "text")
    String sintomas;
    @Column(columnDefinition = "text")
    String causas;
    @Column(columnDefinition = "text")
    String diagnostico;
    @Column(nullable = false, columnDefinition = "text")
    String solucion;
    @Column(columnDefinition = "text")
    String validacion;
    @Column(columnDefinition = "text")
    String prevencion;

    @Column(nullable = false)
    boolean active = true;

    @Column(nullable = false)
    boolean verified = false;

    @CreatedDate
    @Column(name = "fecha_creacion", nullable = false, updatable = false)
    Instant fechaCreacion;

    @LastModifiedDate
    @Column(name = "fecha_actualizacion", nullable = false)
    Instant fechaActualizacion;

    @Version
    Long version;

    protected ArticuloJpaEntity() {
    }
}
