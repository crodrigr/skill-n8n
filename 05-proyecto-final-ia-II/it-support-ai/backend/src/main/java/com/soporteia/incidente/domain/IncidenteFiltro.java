package com.soporteia.incidente.domain;

import java.time.Instant;

/** Criterios de búsqueda; cualquier campo nulo se ignora. {@code hasta} es exclusivo. */
public record IncidenteFiltro(EstadoIncidente estado, Prioridad prioridad, Long categoriaId, String texto,
        Instant desde, Instant hasta) {
}
