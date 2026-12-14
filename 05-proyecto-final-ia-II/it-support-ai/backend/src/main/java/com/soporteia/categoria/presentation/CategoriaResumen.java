package com.soporteia.categoria.presentation;

import com.soporteia.categoria.domain.Categoria;

/** Vista mínima de la categoría para anidar en respuestas de otros recursos. */
public record CategoriaResumen(Long id, String nombre) {

    public static CategoriaResumen of(Categoria c) {
        return c == null ? null : new CategoriaResumen(c.getId(), c.getNombre());
    }
}
