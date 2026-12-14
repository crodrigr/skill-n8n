package com.soporteia.incidente.application;

import com.soporteia.incidente.domain.Prioridad;

public record CrearIncidenteCommand(String titulo, String descripcion, Long categoriaId, Prioridad prioridad) {
}
