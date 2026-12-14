package com.soportesimple.presentacion;

import com.soportesimple.negocio.AsistenteException;
import com.soportesimple.negocio.NoEncontradoException;
import com.soportesimple.negocio.ReglaException;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** Traduce los errores del negocio a respuestas HTTP. */
@RestControllerAdvice
public class ManejadorErrores {

    record Error(String mensaje) {}

    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    Error datosInvalidos() {
        return new Error("Revisa los datos: hay campos vacíos o demasiado largos");
    }

    @ExceptionHandler(NoEncontradoException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    Error noEncontrado(NoEncontradoException e) {
        return new Error(e.getMessage());
    }

    @ExceptionHandler(ReglaException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    Error regla(ReglaException e) {
        return new Error(e.getMessage());
    }

    @ExceptionHandler(AsistenteException.class)
    @ResponseStatus(HttpStatus.BAD_GATEWAY)
    Error asistente(AsistenteException e) {
        LoggerFactory.getLogger(ManejadorErrores.class).warn(e.getMessage(), e);
        return new Error(e.getMessage());
    }
}
