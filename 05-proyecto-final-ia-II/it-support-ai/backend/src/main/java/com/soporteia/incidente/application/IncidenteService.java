package com.soporteia.incidente.application;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.soporteia.categoria.application.CategoriaService;
import com.soporteia.categoria.domain.Categoria;
import com.soporteia.incidente.domain.EstadoIncidente;
import com.soporteia.incidente.domain.Incidente;
import com.soporteia.incidente.domain.IncidenteFiltro;
import com.soporteia.incidente.domain.IncidenteRepository;
import com.soporteia.incidente.domain.OrigenSolucion;
import com.soporteia.incidente.domain.Solucion;
import com.soporteia.shared.domain.OperacionNoPermitidaException;
import com.soporteia.shared.domain.Pagina;
import com.soporteia.shared.domain.PaginaSolicitud;
import com.soporteia.shared.domain.RecursoNoEncontradoException;
import com.soporteia.shared.domain.SolicitudInvalidaException;

/** Casos de uso de incidentes. */
@Service
@Transactional
public class IncidenteService {

    private final IncidenteRepository repository;
    private final CategoriaService categorias;
    private final UsuarioActual usuario;
    private final Clock clock;
    private final AsistenteIA asistente;

    public IncidenteService(IncidenteRepository repository, CategoriaService categorias, UsuarioActual usuario,
            Clock clock, AsistenteIA asistente) {
        this.repository = repository;
        this.categorias = categorias;
        this.usuario = usuario;
        this.clock = clock;
        this.asistente = asistente;
    }

    public IncidenteDetalle crear(CrearIncidenteCommand cmd) {
        var categoria = categorias.obtener(cmd.categoriaId());
        var incidente = Incidente.crear(cmd.titulo(), cmd.descripcion(), cmd.categoriaId(), cmd.prioridad(),
                usuario.id());
        return new IncidenteDetalle(repository.guardar(incidente), categoria);
    }

    @Transactional(readOnly = true)
    public IncidenteDetalle obtener(Long id) {
        return detalle(buscar(id));
    }

    @Transactional(readOnly = true)
    public Pagina<IncidenteDetalle> listar(IncidenteFiltro filtro, PaginaSolicitud solicitud) {
        Pagina<Incidente> pagina = repository.buscar(filtro, solicitud);
        Set<Long> ids = pagina.contenido().stream().map(Incidente::getCategoriaId).collect(Collectors.toSet());
        Map<Long, Categoria> cats = ids.isEmpty() ? Map.of() : categorias.obtenerPorIds(ids);
        return pagina.map(i -> new IncidenteDetalle(i, cats.get(i.getCategoriaId())));
    }

    public IncidenteDetalle actualizar(Long id, ActualizarIncidenteCommand cmd) {
        var incidente = buscar(id);
        var categoria = categorias.obtener(cmd.categoriaId());
        incidente.actualizar(cmd.titulo(), cmd.descripcion(), cmd.categoriaId(), cmd.prioridad());
        return new IncidenteDetalle(repository.guardar(incidente), categoria);
    }

    /** @param solucion texto opcional; solo se admite al pasar a RESUELTO. */
    public IncidenteDetalle cambiarEstado(Long id, EstadoIncidente nuevo, String solucion) {
        var incidente = buscar(id);
        boolean conSolucion = solucion != null && !solucion.isBlank();
        if (conSolucion && nuevo != EstadoIncidente.RESUELTO) {
            throw new SolicitudInvalidaException("La solución solo se registra al pasar a RESUELTO");
        }
        if (conSolucion && incidente.getEstado() == EstadoIncidente.EN_PROCESO) {
            incidente.resolver(new Solucion(solucion, OrigenSolucion.MANUAL, List.of()), Instant.now(clock));
        } else {
            incidente.cambiarEstado(nuevo, Instant.now(clock));
        }
        return detalle(repository.guardar(incidente));
    }

    @Transactional(readOnly = true)
    public SugerenciaSolucion sugerirSolucion(Long id) {
        var incidente = buscar(id);
        if (!incidente.estaPendiente()) {
            throw new OperacionNoPermitidaException("El asistente solo analiza incidentes pendientes");
        }
        return asistente.sugerir(incidente);
    }

    /** El usuario validó la propuesta del asistente: se registra y el incidente queda RESUELTO. */
    public IncidenteDetalle aceptarSugerencia(Long id, String solucion, List<String> fuentes) {
        var incidente = buscar(id);
        incidente.resolver(new Solucion(solucion, OrigenSolucion.IA, fuentes), Instant.now(clock));
        return detalle(repository.guardar(incidente));
    }

    private Incidente buscar(Long id) {
        return repository.buscarPorId(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("Incidente no encontrado: " + id));
    }

    private IncidenteDetalle detalle(Incidente i) {
        return new IncidenteDetalle(i, categorias.obtenerPorIds(List.of(i.getCategoriaId())).get(i.getCategoriaId()));
    }
}
