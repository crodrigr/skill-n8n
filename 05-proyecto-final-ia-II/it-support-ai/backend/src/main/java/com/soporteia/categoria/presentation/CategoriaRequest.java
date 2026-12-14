package com.soporteia.categoria.presentation;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CategoriaRequest(
        @NotBlank(message = "El nombre es obligatorio") @Size(max = 100, message = "Máximo 100 caracteres") String nombre,
        @Size(max = 500, message = "Máximo 500 caracteres") String descripcion) {
}
