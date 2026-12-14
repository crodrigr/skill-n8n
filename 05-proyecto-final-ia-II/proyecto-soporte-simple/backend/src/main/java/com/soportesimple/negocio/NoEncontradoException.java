package com.soportesimple.negocio;

public class NoEncontradoException extends RuntimeException {
    public NoEncontradoException(Long id) {
        super("No existe el incidente " + id);
    }
}
