package com.soporteia.incidente.domain;

import java.util.List;

import com.soporteia.shared.domain.Validaciones;

/** Cómo se resolvió un incidente. {@code fuentes} son códigos de artículos (vacío si es manual). */
public record Solucion(String texto, OrigenSolucion origen, List<String> fuentes) {

    public Solucion {
        texto = Validaciones.textoObligatorio(texto, "solucion", 5000);
        Validaciones.obligatorio(origen, "origen");
        fuentes = fuentes == null ? List.of() : List.copyOf(fuentes);
    }
}
