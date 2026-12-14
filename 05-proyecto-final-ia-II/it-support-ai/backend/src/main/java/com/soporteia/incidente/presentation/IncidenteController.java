package com.soporteia.incidente.presentation;

import java.net.URI;
import java.time.LocalDate;
import java.time.ZoneOffset;

import org.springframework.data.domain.Pageable;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.soporteia.incidente.application.ActualizarIncidenteCommand;
import com.soporteia.incidente.application.CrearIncidenteCommand;
import com.soporteia.incidente.application.IncidenteService;
import com.soporteia.incidente.domain.EstadoIncidente;
import com.soporteia.incidente.domain.IncidenteFiltro;
import com.soporteia.incidente.domain.Prioridad;
import com.soporteia.shared.presentation.PageResponse;
import com.soporteia.shared.presentation.PaginacionRest;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/incidentes")
public class IncidenteController {

    private final IncidenteService service;

    public IncidenteController(IncidenteService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<IncidenteResponse> crear(@Valid @RequestBody IncidenteCreateRequest r) {
        var creado = IncidenteResponse.from(
                service.crear(new CrearIncidenteCommand(r.titulo(), r.descripcion(), r.categoriaId(), r.prioridad())));
        return ResponseEntity.created(URI.create("/api/v1/incidentes/" + creado.id())).body(creado);
    }

    @GetMapping
    public PageResponse<IncidenteResponse> listar(@RequestParam(required = false) EstadoIncidente estado,
            @RequestParam(required = false) Prioridad prioridad, @RequestParam(required = false) Long categoriaId,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta,
            Pageable pageable) {
        var filtro = new IncidenteFiltro(estado, prioridad, categoriaId, q,
                desde == null ? null : desde.atStartOfDay().toInstant(ZoneOffset.UTC),
                hasta == null ? null : hasta.plusDays(1).atStartOfDay().toInstant(ZoneOffset.UTC));
        return PageResponse.from(service.listar(filtro, PaginacionRest.toSolicitud(pageable)),
                IncidenteResponse::from);
    }

    @GetMapping("/{id}")
    public IncidenteResponse obtener(@PathVariable Long id) {
        return IncidenteResponse.from(service.obtener(id));
    }

    @PutMapping("/{id}")
    public IncidenteResponse actualizar(@PathVariable Long id, @Valid @RequestBody IncidenteUpdateRequest r) {
        return IncidenteResponse.from(service.actualizar(id,
                new ActualizarIncidenteCommand(r.titulo(), r.descripcion(), r.categoriaId(), r.prioridad())));
    }

    @PatchMapping("/{id}/estado")
    public IncidenteResponse cambiarEstado(@PathVariable Long id, @Valid @RequestBody CambioEstadoRequest r) {
        return IncidenteResponse.from(service.cambiarEstado(id, r.estado(), r.solucion()));
    }

    @PostMapping("/{id}/asistente")
    public SugerenciaResponse asistente(@PathVariable Long id) {
        return SugerenciaResponse.from(service.sugerirSolucion(id));
    }

    @PostMapping("/{id}/solucion-ia")
    public IncidenteResponse aceptarSugerencia(@PathVariable Long id, @Valid @RequestBody SolucionIaRequest r) {
        return IncidenteResponse.from(service.aceptarSugerencia(id, r.solucion(), r.fuentes()));
    }
}
