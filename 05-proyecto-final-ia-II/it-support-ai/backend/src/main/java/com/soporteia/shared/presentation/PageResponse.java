package com.soporteia.shared.presentation;

import java.util.List;
import java.util.function.Function;

import com.soporteia.shared.domain.Pagina;

public record PageResponse<T>(List<T> content, int page, int size, long totalElements, int totalPages) {

    public static <E, T> PageResponse<T> from(Pagina<E> p, Function<E, T> mapper) {
        return new PageResponse<>(p.contenido().stream().map(mapper).toList(), p.pagina(), p.tamanio(),
                p.totalElementos(), p.totalPaginas());
    }
}
