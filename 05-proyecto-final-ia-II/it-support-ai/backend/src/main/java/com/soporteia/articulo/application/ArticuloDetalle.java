package com.soporteia.articulo.application;

import com.soporteia.articulo.domain.Articulo;
import com.soporteia.categoria.domain.Categoria;

public record ArticuloDetalle(Articulo articulo, Categoria categoria) {
}
