package com.soporteia.articulo.infrastructure.persistence;

import java.util.Optional;

import org.springframework.stereotype.Repository;

import com.soporteia.articulo.domain.Articulo;
import com.soporteia.articulo.domain.ArticuloFiltro;
import com.soporteia.articulo.domain.ArticuloRepository;
import com.soporteia.articulo.domain.ContenidoArticulo;
import com.soporteia.shared.domain.Pagina;
import com.soporteia.shared.domain.PaginaSolicitud;
import com.soporteia.shared.infrastructure.persistence.PaginacionJpa;

@Repository
class ArticuloRepositoryAdapter implements ArticuloRepository {

    private final ArticuloJpaRepository jpa;

    ArticuloRepositoryAdapter(ArticuloJpaRepository jpa) {
        this.jpa = jpa;
    }

    @Override
    public Articulo guardar(Articulo a) {
        var c = a.getContenido();
        var e = new ArticuloJpaEntity();
        e.id = a.getId();
        e.codigo = a.getCodigo();
        e.titulo = c.titulo();
        e.categoriaId = c.categoriaId();
        e.problema = c.problema();
        e.sintomas = c.sintomas();
        e.causas = c.causas();
        e.diagnostico = c.diagnostico();
        e.solucion = c.solucion();
        e.validacion = c.validacion();
        e.prevencion = c.prevencion();
        e.active = a.isActive();
        e.verified = a.isVerified();
        e.fechaCreacion = a.getFechaCreacion();
        e.fechaActualizacion = a.getFechaActualizacion();
        e.version = a.getVersion();
        return toDomain(jpa.saveAndFlush(e));
    }

    @Override
    public Optional<Articulo> buscarPorId(Long id) {
        return jpa.findById(id).map(this::toDomain);
    }

    @Override
    public Optional<Articulo> buscarPorCodigo(String codigo) {
        return jpa.findByCodigo(codigo).map(this::toDomain);
    }

    @Override
    public Pagina<Articulo> buscar(ArticuloFiltro filtro, PaginaSolicitud solicitud) {
        return PaginacionJpa.toPagina(
                jpa.findAll(ArticuloSpecifications.desde(filtro), PaginacionJpa.toPageable(solicitud)),
                this::toDomain);
    }

    @Override
    public boolean existePorCodigo(String codigo) {
        return jpa.existsByCodigo(codigo);
    }

    @Override
    public boolean existePorCategoria(Long categoriaId) {
        return jpa.existsByCategoriaId(categoriaId);
    }

    private Articulo toDomain(ArticuloJpaEntity e) {
        var contenido = new ContenidoArticulo(e.titulo, e.categoriaId, e.problema, e.sintomas, e.causas,
                e.diagnostico, e.solucion, e.validacion, e.prevencion);
        return Articulo.reconstruir(e.id, e.codigo, contenido, e.active, e.verified, e.fechaCreacion,
                e.fechaActualizacion, e.version);
    }
}
