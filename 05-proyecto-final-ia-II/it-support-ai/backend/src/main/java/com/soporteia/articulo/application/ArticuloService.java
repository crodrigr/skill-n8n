package com.soporteia.articulo.application;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.soporteia.articulo.domain.Articulo;
import com.soporteia.articulo.domain.ArticuloFiltro;
import com.soporteia.articulo.domain.ArticuloRepository;
import com.soporteia.categoria.application.CategoriaService;
import com.soporteia.categoria.domain.Categoria;
import com.soporteia.shared.domain.ConflictoException;
import com.soporteia.shared.domain.Pagina;
import com.soporteia.shared.domain.PaginaSolicitud;
import com.soporteia.shared.domain.RecursoNoEncontradoException;

/** Casos de uso de artículos técnicos. */
@Service
@Transactional
public class ArticuloService {

    private final ArticuloRepository repository;
    private final CategoriaService categorias;

    public ArticuloService(ArticuloRepository repository, CategoriaService categorias) {
        this.repository = repository;
        this.categorias = categorias;
    }

    public ArticuloDetalle crear(CrearArticuloCommand cmd) {
        var articulo = Articulo.crear(cmd.codigo(), cmd.contenido());
        if (repository.existePorCodigo(articulo.getCodigo())) {
            throw new ConflictoException("Ya existe un artículo con el código '" + articulo.getCodigo() + "'");
        }
        var categoria = categorias.obtener(cmd.contenido().categoriaId());
        return new ArticuloDetalle(repository.guardar(articulo), categoria);
    }

    @Transactional(readOnly = true)
    public ArticuloDetalle obtener(Long id) {
        return detalle(buscar(id));
    }

    @Transactional(readOnly = true)
    public ArticuloDetalle obtenerPorCodigo(String codigo) {
        String normalizado = Articulo.normalizarCodigo(codigo);
        return detalle(repository.buscarPorCodigo(normalizado)
                .orElseThrow(() -> new RecursoNoEncontradoException("Artículo no encontrado: " + normalizado)));
    }

    @Transactional(readOnly = true)
    public Pagina<ArticuloDetalle> listar(ArticuloFiltro filtro, PaginaSolicitud solicitud) {
        Pagina<Articulo> pagina = repository.buscar(filtro, solicitud);
        Set<Long> ids = pagina.contenido().stream().map(a -> a.getContenido().categoriaId())
                .collect(Collectors.toSet());
        Map<Long, Categoria> cats = ids.isEmpty() ? Map.of() : categorias.obtenerPorIds(ids);
        return pagina.map(a -> new ArticuloDetalle(a, cats.get(a.getContenido().categoriaId())));
    }

    public ArticuloDetalle actualizar(Long id, ActualizarArticuloCommand cmd) {
        var articulo = buscar(id);
        var categoria = categorias.obtener(cmd.contenido().categoriaId());
        articulo.actualizar(cmd.contenido(), cmd.verified());
        return new ArticuloDetalle(repository.guardar(articulo), categoria);
    }

    public ArticuloDetalle activar(Long id) {
        var articulo = buscar(id);
        if (!articulo.isActive()) {
            articulo.activar();
            articulo = repository.guardar(articulo);
        }
        return detalle(articulo);
    }

    public ArticuloDetalle desactivar(Long id) {
        var articulo = buscar(id);
        if (articulo.isActive()) {
            articulo.desactivar();
            articulo = repository.guardar(articulo);
        }
        return detalle(articulo);
    }

    private Articulo buscar(Long id) {
        return repository.buscarPorId(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("Artículo no encontrado: " + id));
    }

    private ArticuloDetalle detalle(Articulo a) {
        Long catId = a.getContenido().categoriaId();
        return new ArticuloDetalle(a, categorias.obtenerPorIds(List.of(catId)).get(catId));
    }
}
