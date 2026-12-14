package com.soporteia.incidente.application;

import java.util.List;

/** Propuesta del asistente. Sin resultados: {@code disponible} falso y el resto vacío. */
public record SugerenciaSolucion(boolean disponible, String posibleCausa, List<String> pasos, List<Fuente> fuentes) {

    public record Fuente(String codigo, String titulo) {
    }

    public static SugerenciaSolucion sinResultados() {
        return new SugerenciaSolucion(false, null, List.of(), List.of());
    }
}
