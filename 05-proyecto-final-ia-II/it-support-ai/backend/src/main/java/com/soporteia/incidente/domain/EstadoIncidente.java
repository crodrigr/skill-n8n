package com.soporteia.incidente.domain;

import java.util.EnumSet;
import java.util.Set;

public enum EstadoIncidente {
    ABIERTO, EN_PROCESO, RESUELTO, CERRADO;

    public Set<EstadoIncidente> destinosPermitidos() {
        return switch (this) {
            case ABIERTO -> EnumSet.of(EN_PROCESO, CERRADO);
            case EN_PROCESO -> EnumSet.of(RESUELTO);
            case RESUELTO -> EnumSet.of(CERRADO, EN_PROCESO);
            case CERRADO -> EnumSet.noneOf(EstadoIncidente.class);
        };
    }

    public boolean puedePasarA(EstadoIncidente destino) {
        return destinosPermitidos().contains(destino);
    }
}
