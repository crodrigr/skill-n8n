package com.soporteia.articulo.domain;

import java.util.Optional;

import com.soporteia.shared.domain.Pagina;
import com.soporteia.shared.domain.PaginaSolicitud;

public interface ArticuloRepository {

    Articulo guardar(Articulo articulo);

    Optional<Articulo> buscarPorId(Long id);

    Optional<Articulo> buscarPorCodigo(String codigo);

    Pagina<Articulo> buscar(ArticuloFiltro filtro, PaginaSolicitud solicitud);

    boolean existePorCodigo(String codigo);

    boolean existePorCategoria(Long categoriaId);
}
