package com.soporteia.categoria.domain;

import java.util.Collection;
import java.util.Map;
import java.util.Optional;

import com.soporteia.shared.domain.Pagina;
import com.soporteia.shared.domain.PaginaSolicitud;

/** Puerto de salida: el dominio no conoce la tecnología de persistencia. */
public interface CategoriaRepository {

    Categoria guardar(Categoria categoria);

    Optional<Categoria> buscarPorId(Long id);

    Map<Long, Categoria> buscarPorIds(Collection<Long> ids);

    Pagina<Categoria> listar(PaginaSolicitud solicitud);

    void eliminar(Long id);

    boolean existePorNombre(String nombre);

    boolean existePorNombreExcluyendo(String nombre, Long id);
}
