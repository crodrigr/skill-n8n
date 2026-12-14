package com.soporteia.articulo.domain;

public record ArticuloFiltro(Long categoriaId, Boolean active, Boolean verified, String texto) {
}
