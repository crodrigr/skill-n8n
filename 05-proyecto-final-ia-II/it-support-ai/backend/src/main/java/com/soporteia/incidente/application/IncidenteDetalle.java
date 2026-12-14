package com.soporteia.incidente.application;

import com.soporteia.categoria.domain.Categoria;
import com.soporteia.incidente.domain.Incidente;

/** Resultado de caso de uso: el incidente junto con la categoría referenciada. */
public record IncidenteDetalle(Incidente incidente, Categoria categoria) {
}
