package com.soporteia.articulo.presentation;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ArticuloCreateRequest(
        @NotBlank(message = "El código es obligatorio") @Size(max = 50, message = "Máximo 50 caracteres") String codigo,
        @NotBlank(message = "El título es obligatorio") @Size(max = 200, message = "Máximo 200 caracteres") String titulo,
        @NotNull(message = "La categoría es obligatoria") Long categoriaId,
        @NotBlank(message = "El problema es obligatorio") String problema,
        String sintomas,
        String causas,
        String diagnostico,
        @NotBlank(message = "La solución es obligatoria") String solucion,
        String validacion,
        String prevencion) {
}
