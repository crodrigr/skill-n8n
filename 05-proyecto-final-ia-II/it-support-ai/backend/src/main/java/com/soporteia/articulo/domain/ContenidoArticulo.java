package com.soporteia.articulo.domain;

/** Objeto de valor con el contenido técnico editable de un artículo. */
public record ContenidoArticulo(String titulo, Long categoriaId, String problema, String sintomas, String causas,
        String diagnostico, String solucion, String validacion, String prevencion) {
}
