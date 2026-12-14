package com.soporteia.incidente.application;

import com.soporteia.incidente.domain.Prioridad;

public record ActualizarIncidenteCommand(String titulo, String descripcion, Long categoriaId, Prioridad prioridad) {
}
