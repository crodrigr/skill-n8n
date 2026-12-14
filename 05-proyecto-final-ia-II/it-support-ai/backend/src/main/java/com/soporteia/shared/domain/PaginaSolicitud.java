package com.soporteia.shared.domain;

import java.util.List;

/** Solicitud de paginación independiente del framework. */
public record PaginaSolicitud(int pagina, int tamanio, List<Orden> orden) {
}
