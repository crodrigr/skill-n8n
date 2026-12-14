package com.soporteia.categoria.infrastructure.persistence;

import java.util.Collection;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Repository;

import com.soporteia.categoria.domain.Categoria;
import com.soporteia.categoria.domain.CategoriaRepository;
import com.soporteia.shared.domain.Pagina;
import com.soporteia.shared.domain.PaginaSolicitud;
import com.soporteia.shared.infrastructure.persistence.PaginacionJpa;

@Repository
class CategoriaRepositoryAdapter implements CategoriaRepository {

    private final CategoriaJpaRepository jpa;

    CategoriaRepositoryAdapter(CategoriaJpaRepository jpa) {
        this.jpa = jpa;
    }

    @Override
    public Categoria guardar(Categoria c) {
        var e = new CategoriaJpaEntity();
        e.id = c.getId();
        e.nombre = c.getNombre();
        e.descripcion = c.getDescripcion();
        return toDomain(jpa.saveAndFlush(e));
    }

    @Override
    public Optional<Categoria> buscarPorId(Long id) {
        return jpa.findById(id).map(this::toDomain);
    }

    @Override
    public Map<Long, Categoria> buscarPorIds(Collection<Long> ids) {
        return jpa.findAllById(ids).stream().map(this::toDomain)
                .collect(Collectors.toMap(Categoria::getId, Function.identity()));
    }

    @Override
    public Pagina<Categoria> listar(PaginaSolicitud s) {
        return PaginacionJpa.toPagina(jpa.findAll(PaginacionJpa.toPageable(s)), this::toDomain);
    }

    @Override
    public void eliminar(Long id) {
        jpa.deleteById(id);
        jpa.flush();
    }

    @Override
    public boolean existePorNombre(String nombre) {
        return jpa.existsByNombreIgnoreCase(nombre);
    }

    @Override
    public boolean existePorNombreExcluyendo(String nombre, Long id) {
        return jpa.existsByNombreIgnoreCaseAndIdNot(nombre, id);
    }

    private Categoria toDomain(CategoriaJpaEntity e) {
        return Categoria.reconstruir(e.id, e.nombre, e.descripcion);
    }
}
