package com.soporteia.incidente.presentation;

import java.util.List;

import com.soporteia.incidente.application.SugerenciaSolucion;

public record SugerenciaResponse(boolean disponible, String posibleCausa, List<String> pasos, List<Fuente> fuentes) {

    public record Fuente(String codigo, String titulo) {
    }

    public static SugerenciaResponse from(SugerenciaSolucion s) {
        return new SugerenciaResponse(s.disponible(), s.posibleCausa(), s.pasos(),
                s.fuentes().stream().map(f -> new Fuente(f.codigo(), f.titulo())).toList());
    }
}
