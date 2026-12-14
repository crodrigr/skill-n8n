package com.soporteia.incidente.infrastructure.persistence;

import java.time.Instant;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import com.soporteia.incidente.domain.EstadoIncidente;
import com.soporteia.incidente.domain.OrigenSolucion;
import com.soporteia.incidente.domain.Prioridad;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityListeners;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

@Entity
@Table(name = "incidente")
@EntityListeners(AuditingEntityListener.class)
class IncidenteJpaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    Long id;

    @Column(nullable = false, length = 200)
    String titulo;

    @Column(nullable = false, columnDefinition = "text")
    String descripcion;

    @Column(name = "categoria_id", nullable = false)
    Long categoriaId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    Prioridad prioridad;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    EstadoIncidente estado;

    @Column(name = "creado_por", nullable = false)
    Long creadoPor;

    @CreatedDate
    @Column(name = "fecha_creacion", nullable = false, updatable = false)
    Instant fechaCreacion;

    @LastModifiedDate
    @Column(name = "fecha_actualizacion", nullable = false)
    Instant fechaActualizacion;

    @Column(name = "fecha_resolucion")
    Instant fechaResolucion;

    @Column(name = "fecha_cierre")
    Instant fechaCierre;

    @Column(columnDefinition = "text")
    String solucion;

    @Enumerated(EnumType.STRING)
    @Column(name = "solucion_origen", length = 20)
    OrigenSolucion solucionOrigen;

    @Column(name = "solucion_fuentes", columnDefinition = "text")
    String solucionFuentes;

    @Version
    Long version;

    protected IncidenteJpaEntity() {
    }
}
