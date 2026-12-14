package com.soporteia.categoria.presentation;

import java.net.URI;

import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.soporteia.categoria.application.CategoriaCommand;
import com.soporteia.categoria.application.CategoriaService;
import com.soporteia.categoria.domain.Categoria;
import com.soporteia.shared.presentation.PageResponse;
import com.soporteia.shared.presentation.PaginacionRest;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/categorias")
public class CategoriaController {

    private final CategoriaService service;

    public CategoriaController(CategoriaService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<CategoriaResponse> crear(@Valid @RequestBody CategoriaRequest r) {
        var creada = toResponse(service.crear(new CategoriaCommand(r.nombre(), r.descripcion())));
        return ResponseEntity.created(URI.create("/api/v1/categorias/" + creada.id())).body(creada);
    }

    @GetMapping
    public PageResponse<CategoriaResponse> listar(Pageable pageable) {
        return PageResponse.from(service.listar(PaginacionRest.toSolicitud(pageable)), CategoriaController::toResponse);
    }

    @GetMapping("/{id}")
    public CategoriaResponse obtener(@PathVariable Long id) {
        return toResponse(service.obtener(id));
    }

    @PutMapping("/{id}")
    public CategoriaResponse actualizar(@PathVariable Long id, @Valid @RequestBody CategoriaRequest r) {
        return toResponse(service.actualizar(id, new CategoriaCommand(r.nombre(), r.descripcion())));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Long id) {
        service.eliminar(id);
        return ResponseEntity.noContent().build();
    }

    private static CategoriaResponse toResponse(Categoria c) {
        return new CategoriaResponse(c.getId(), c.getNombre(), c.getDescripcion());
    }
}
