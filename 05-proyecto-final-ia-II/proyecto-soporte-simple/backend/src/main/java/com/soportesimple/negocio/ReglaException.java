package com.soportesimple.negocio;

/** Se intentó algo que las reglas no permiten. */
public class ReglaException extends RuntimeException {
    public ReglaException(String mensaje) {
        super(mensaje);
    }
}
