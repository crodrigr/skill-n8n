package com.soporteia.shared.presentation;

import java.time.Instant;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ErrorResponse(Instant timestamp, int status, String error, String message, String path,
        List<CampoError> errors) {

    public record CampoError(String campo, String mensaje) {
    }
}
