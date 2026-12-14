package com.soporteia.categoria.domain;

/** Puerto: consulta si otros contextos (incidentes, artículos) usan la categoría. */
public interface CategoriaUsoPort {

    boolean estaEnUso(Long categoriaId);
}
