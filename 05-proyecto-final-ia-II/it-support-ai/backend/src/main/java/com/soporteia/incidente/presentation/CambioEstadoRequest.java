package com.soporteia.incidente.presentation;

import com.soporteia.incidente.domain.EstadoIncidente;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CambioEstadoRequest(@NotNull(message = "El estado es obligatorio") EstadoIncidente estado,
        @Size(max = 5000, message = "Máximo 5000 caracteres") String solucion) {
}
