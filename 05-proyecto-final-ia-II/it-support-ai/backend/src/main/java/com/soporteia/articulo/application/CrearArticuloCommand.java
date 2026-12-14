package com.soporteia.articulo.application;

import com.soporteia.articulo.domain.ContenidoArticulo;

public record CrearArticuloCommand(String codigo, ContenidoArticulo contenido) {
}
