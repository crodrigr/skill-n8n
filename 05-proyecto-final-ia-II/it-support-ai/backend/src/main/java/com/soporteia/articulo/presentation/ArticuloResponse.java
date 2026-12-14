package com.soporteia.articulo.presentation;

import java.time.Instant;

import com.soporteia.articulo.application.ArticuloDetalle;
import com.soporteia.categoria.presentation.CategoriaResumen;

public record ArticuloResponse(Long id, String codigo, String titulo, CategoriaResumen categoria, String problema,
        String sintomas, String causas, String diagnostico, String solucion, String validacion, String prevencion,
        boolean active, boolean verified, Instant fechaCreacion, Instant fechaActualizacion) {

    public static ArticuloResponse from(ArticuloDetalle d) {
        var a = d.articulo();
        var c = a.getContenido();
        return new ArticuloResponse(a.getId(), a.getCodigo(), c.titulo(), CategoriaResumen.of(d.categoria()),
                c.problema(), c.sintomas(), c.causas(), c.diagnostico(), c.solucion(), c.validacion(),
                c.prevencion(), a.isActive(), a.isVerified(), a.getFechaCreacion(), a.getFechaActualizacion());
    }
}
