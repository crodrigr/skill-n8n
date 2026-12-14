package com.soporteia.shared.infrastructure.persistence;

import java.util.function.Function;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import com.soporteia.shared.domain.Pagina;
import com.soporteia.shared.domain.PaginaSolicitud;

/** Traduce los tipos de paginación del dominio a Spring Data. */
public final class PaginacionJpa {

    private PaginacionJpa() {
    }

    public static Pageable toPageable(PaginaSolicitud s) {
        var orders = s.orden().stream()
                .map(o -> o.descendente() ? Sort.Order.desc(o.propiedad()) : Sort.Order.asc(o.propiedad()))
                .toList();
        return PageRequest.of(s.pagina(), s.tamanio(), Sort.by(orders));
    }

    public static <E, D> Pagina<D> toPagina(Page<E> page, Function<E, D> mapper) {
        return new Pagina<>(page.getContent().stream().map(mapper).toList(), page.getNumber(), page.getSize(),
                page.getTotalElements(), page.getTotalPages());
    }
}
