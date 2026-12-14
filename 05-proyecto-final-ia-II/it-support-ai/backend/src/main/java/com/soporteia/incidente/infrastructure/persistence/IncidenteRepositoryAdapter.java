package com.soporteia.incidente.infrastructure.persistence;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Repository;

import com.soporteia.incidente.domain.Incidente;
import com.soporteia.incidente.domain.IncidenteFiltro;
import com.soporteia.incidente.domain.IncidenteRepository;
import com.soporteia.incidente.domain.Solucion;
import com.soporteia.shared.domain.Pagina;
import com.soporteia.shared.domain.PaginaSolicitud;
import com.soporteia.shared.infrastructure.persistence.PaginacionJpa;

@Repository
class IncidenteRepositoryAdapter implements IncidenteRepository {

    private final IncidenteJpaRepository jpa;

    IncidenteRepositoryAdapter(IncidenteJpaRepository jpa) {
        this.jpa = jpa;
    }

    @Override
    public Incidente guardar(Incidente i) {
        var e = new IncidenteJpaEntity();
        e.id = i.getId();
        e.titulo = i.getTitulo();
        e.descripcion = i.getDescripcion();
        e.categoriaId = i.getCategoriaId();
        e.prioridad = i.getPrioridad();
        e.estado = i.getEstado();
        e.creadoPor = i.getCreadoPor();
        e.fechaCreacion = i.getFechaCreacion();
        e.fechaActualizacion = i.getFechaActualizacion();
        e.fechaResolucion = i.getFechaResolucion();
        e.fechaCierre = i.getFechaCierre();
        var s = i.getSolucion();
        if (s != null) {
            e.solucion = s.texto();
            e.solucionOrigen = s.origen();
            e.solucionFuentes = s.fuentes().isEmpty() ? null : String.join(",", s.fuentes());
        }
        e.version = i.getVersion(); // el @Version detecta ediciones concurrentes
        return toDomain(jpa.saveAndFlush(e));
    }

    @Override
    public Optional<Incidente> buscarPorId(Long id) {
        return jpa.findById(id).map(this::toDomain);
    }

    @Override
    public Pagina<Incidente> buscar(IncidenteFiltro filtro, PaginaSolicitud solicitud) {
        return PaginacionJpa.toPagina(
                jpa.findAll(IncidenteSpecifications.desde(filtro), PaginacionJpa.toPageable(solicitud)),
                this::toDomain);
    }

    @Override
    public boolean existePorCategoria(Long categoriaId) {
        return jpa.existsByCategoriaId(categoriaId);
    }

    private Incidente toDomain(IncidenteJpaEntity e) {
        return Incidente.reconstruir(e.id, e.titulo, e.descripcion, e.categoriaId, e.prioridad, e.estado,
                e.creadoPor, e.fechaCreacion, e.fechaActualizacion, e.fechaResolucion, e.fechaCierre, toSolucion(e), e.version);
    }

    private Solucion toSolucion(IncidenteJpaEntity e) {
        if (e.solucion == null) {
            return null;
        }
        List<String> fuentes = e.solucionFuentes == null ? List.of() : List.of(e.solucionFuentes.split(","));
        return new Solucion(e.solucion, e.solucionOrigen, fuentes);
    }
}
