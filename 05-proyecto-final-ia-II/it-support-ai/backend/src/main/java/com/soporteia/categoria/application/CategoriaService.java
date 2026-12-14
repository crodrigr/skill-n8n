package com.soporteia.categoria.application;

import java.util.Collection;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.soporteia.categoria.domain.Categoria;
import com.soporteia.categoria.domain.CategoriaRepository;
import com.soporteia.categoria.domain.CategoriaUsoPort;
import com.soporteia.shared.domain.ConflictoException;
import com.soporteia.shared.domain.Pagina;
import com.soporteia.shared.domain.PaginaSolicitud;
import com.soporteia.shared.domain.RecursoNoEncontradoException;

/** Casos de uso de categorías. */
@Service
@Transactional
public class CategoriaService {

    private final CategoriaRepository repository;
    private final CategoriaUsoPort uso;

    public CategoriaService(CategoriaRepository repository, CategoriaUsoPort uso) {
        this.repository = repository;
        this.uso = uso;
    }

    public Categoria crear(CategoriaCommand cmd) {
        var categoria = Categoria.crear(cmd.nombre(), cmd.descripcion());
        if (repository.existePorNombre(categoria.getNombre())) {
            throw new ConflictoException("Ya existe una categoría con el nombre '" + categoria.getNombre() + "'");
        }
        return repository.guardar(categoria);
    }

    @Transactional(readOnly = true)
    public Pagina<Categoria> listar(PaginaSolicitud solicitud) {
        return repository.listar(solicitud);
    }

    @Transactional(readOnly = true)
    public Categoria obtener(Long id) {
        return repository.buscarPorId(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("Categoría no encontrada: " + id));
    }

    @Transactional(readOnly = true)
    public Map<Long, Categoria> obtenerPorIds(Collection<Long> ids) {
        return repository.buscarPorIds(ids);
    }

    public Categoria actualizar(Long id, CategoriaCommand cmd) {
        var categoria = obtener(id);
        categoria.actualizar(cmd.nombre(), cmd.descripcion());
        if (repository.existePorNombreExcluyendo(categoria.getNombre(), id)) {
            throw new ConflictoException("Ya existe una categoría con el nombre '" + categoria.getNombre() + "'");
        }
        return repository.guardar(categoria);
    }

    public void eliminar(Long id) {
        obtener(id);
        if (uso.estaEnUso(id)) {
            throw new ConflictoException("La categoría está en uso por incidentes o artículos y no puede eliminarse");
        }
        repository.eliminar(id);
    }
}
