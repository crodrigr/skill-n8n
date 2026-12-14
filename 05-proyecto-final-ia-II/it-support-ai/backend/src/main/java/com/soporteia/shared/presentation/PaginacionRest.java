package com.soporteia.shared.presentation;

import org.springframework.data.domain.Pageable;

import com.soporteia.shared.domain.Orden;
import com.soporteia.shared.domain.PaginaSolicitud;

public final class PaginacionRest {

    private PaginacionRest() {
    }

    public static PaginaSolicitud toSolicitud(Pageable p) {
        var orden = p.getSort().stream().map(o -> new Orden(o.getProperty(), o.isDescending())).toList();
        return new PaginaSolicitud(p.getPageNumber(), p.getPageSize(), orden);
    }
}
