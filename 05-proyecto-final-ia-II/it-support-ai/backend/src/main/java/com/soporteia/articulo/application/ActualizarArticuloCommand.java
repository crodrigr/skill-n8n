package com.soporteia.articulo.application;

import com.soporteia.articulo.domain.ContenidoArticulo;

public record ActualizarArticuloCommand(ContenidoArticulo contenido, Boolean verified) {
}
