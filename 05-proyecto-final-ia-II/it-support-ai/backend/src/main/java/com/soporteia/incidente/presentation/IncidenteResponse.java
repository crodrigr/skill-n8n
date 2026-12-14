package com.soporteia.incidente.presentation;

import java.time.Instant;
import java.util.List;

import com.soporteia.categoria.presentation.CategoriaResumen;
import com.soporteia.incidente.application.IncidenteDetalle;
import com.soporteia.incidente.domain.EstadoIncidente;
import com.soporteia.incidente.domain.OrigenSolucion;
import com.soporteia.incidente.domain.Prioridad;

public record IncidenteResponse(Long id, String titulo, String descripcion, CategoriaResumen categoria,
        Prioridad prioridad, EstadoIncidente estado, Long creadoPor, Instant fechaCreacion,
        Instant fechaActualizacion, Instant fechaResolucion, Instant fechaCierre, String solucion, OrigenSolucion origenSolucion, List<String> fuentesSolucion) {

    public static IncidenteResponse from(IncidenteDetalle d) {
        var i = d.incidente();
        var s = i.getSolucion();
        return new IncidenteResponse(i.getId(), i.getTitulo(), i.getDescripcion(), CategoriaResumen.of(d.categoria()),
                i.getPrioridad(), i.getEstado(), i.getCreadoPor(), i.getFechaCreacion(), i.getFechaActualizacion(),
                i.getFechaResolucion(), i.getFechaCierre(),
                s == null ? null : s.texto(), s == null ? null : s.origen(), s == null ? List.of() : s.fuentes());
    }
}
