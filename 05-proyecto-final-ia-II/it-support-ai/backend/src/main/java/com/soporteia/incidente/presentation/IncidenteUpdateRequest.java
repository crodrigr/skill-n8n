package com.soporteia.incidente.presentation;

import com.soporteia.incidente.domain.Prioridad;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record IncidenteUpdateRequest(
        @NotBlank(message = "El título es obligatorio") @Size(max = 200, message = "Máximo 200 caracteres") String titulo,
        @NotBlank(message = "La descripción es obligatoria") String descripcion,
        @NotNull(message = "La categoría es obligatoria") Long categoriaId,
        @NotNull(message = "La prioridad es obligatoria") Prioridad prioridad) {
}
