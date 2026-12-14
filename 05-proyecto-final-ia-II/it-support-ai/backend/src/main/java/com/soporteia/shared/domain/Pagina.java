package com.soporteia.shared.domain;

import java.util.List;
import java.util.function.Function;

public record Pagina<T>(List<T> contenido, int pagina, int tamanio, long totalElementos, int totalPaginas) {

    public <R> Pagina<R> map(Function<T, R> f) {
        return new Pagina<>(contenido.stream().map(f).toList(), pagina, tamanio, totalElementos, totalPaginas);
    }
}
