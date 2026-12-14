package com.soporteia.incidente.presentation;

import java.util.List;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SolucionIaRequest(
        @NotBlank(message = "La solución es obligatoria") @Size(max = 5000, message = "Máximo 5000 caracteres") String solucion,
        @Size(max = 5, message = "Máximo 5 fuentes") List<@NotBlank @Size(max = 50) String> fuentes) {
}
