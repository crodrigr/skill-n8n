package com.soporteia.shared.domain;

/** Invariantes de dominio reutilizables. */
public final class Validaciones {

    private Validaciones() {
    }

    public static String textoObligatorio(String valor, String campo, int max) {
        if (valor == null || valor.isBlank()) {
            throw new SolicitudInvalidaException("El campo '" + campo + "' es obligatorio");
        }
        String limpio = valor.trim();
        if (limpio.length() > max) {
            throw new SolicitudInvalidaException("El campo '" + campo + "' excede " + max + " caracteres");
        }
        return limpio;
    }

    public static String textoObligatorio(String valor, String campo) {
        return textoObligatorio(valor, campo, Integer.MAX_VALUE);
    }

    public static <T> T obligatorio(T valor, String campo) {
        if (valor == null) {
            throw new SolicitudInvalidaException("El campo '" + campo + "' es obligatorio");
        }
        return valor;
    }
}
