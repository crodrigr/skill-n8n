package com.soportesimple.negocio;

public class AsistenteException extends RuntimeException {
    public AsistenteException(String mensaje, Throwable causa) {
        super(mensaje, causa);
    }
}
