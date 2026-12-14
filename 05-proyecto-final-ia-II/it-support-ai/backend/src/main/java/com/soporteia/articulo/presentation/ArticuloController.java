package com.soporteia.articulo.presentation;

import java.net.URI;

import org.springframework.data.domain.Pageable;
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

import com.soporteia.articulo.application.ActualizarArticuloCommand;
import com.soporteia.articulo.application.ArticuloService;
import com.soporteia.articulo.application.CrearArticuloCommand;
import com.soporteia.articulo.domain.ArticuloFiltro;
import com.soporteia.articulo.domain.ContenidoArticulo;
import com.soporteia.shared.presentation.PageResponse;
import com.soporteia.shared.presentation.PaginacionRest;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/articulos")
public class ArticuloController {

    private final ArticuloService service;

    public ArticuloController(ArticuloService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<ArticuloResponse> crear(@Valid @RequestBody ArticuloCreateRequest r) {
        var contenido = new ContenidoArticulo(r.titulo(), r.categoriaId(), r.problema(), r.sintomas(), r.causas(),
                r.diagnostico(), r.solucion(), r.validacion(), r.prevencion());
        var creado = ArticuloResponse.from(service.crear(new CrearArticuloCommand(r.codigo(), contenido)));
        return ResponseEntity.created(URI.create("/api/v1/articulos/" + creado.id())).body(creado);
    }

    @GetMapping
    public PageResponse<ArticuloResponse> listar(@RequestParam(required = false) Long categoriaId,
            @RequestParam(required = false) Boolean active, @RequestParam(required = false) Boolean verified,
            @RequestParam(required = false) String q, Pageable pageable) {
        return PageResponse.from(service.listar(new ArticuloFiltro(categoriaId, active, verified, q),
                PaginacionRest.toSolicitud(pageable)), ArticuloResponse::from);
    }

    @GetMapping("/{id}")
    public ArticuloResponse obtener(@PathVariable Long id) {
        return ArticuloResponse.from(service.obtener(id));
    }

    @GetMapping("/codigo/{codigo}")
    public ArticuloResponse obtenerPorCodigo(@PathVariable String codigo) {
        return ArticuloResponse.from(service.obtenerPorCodigo(codigo));
    }

    @PutMapping("/{id}")
    public ArticuloResponse actualizar(@PathVariable Long id, @Valid @RequestBody ArticuloUpdateRequest r) {
        var contenido = new ContenidoArticulo(r.titulo(), r.categoriaId(), r.problema(), r.sintomas(), r.causas(),
                r.diagnostico(), r.solucion(), r.validacion(), r.prevencion());
        return ArticuloResponse.from(service.actualizar(id, new ActualizarArticuloCommand(contenido, r.verified())));
    }

    @PatchMapping("/{id}/activar")
    public ArticuloResponse activar(@PathVariable Long id) {
        return ArticuloResponse.from(service.activar(id));
    }

    @PatchMapping("/{id}/desactivar")
    public ArticuloResponse desactivar(@PathVariable Long id) {
        return ArticuloResponse.from(service.desactivar(id));
    }
}
