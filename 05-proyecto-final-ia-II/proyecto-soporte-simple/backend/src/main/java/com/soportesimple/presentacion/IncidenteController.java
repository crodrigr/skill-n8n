package com.soportesimple.presentacion;

import com.soportesimple.negocio.IncidenteService;
import com.soportesimple.persistencia.Incidente;
import com.soportesimple.persistencia.Origen;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/incidentes")
public class IncidenteController {

    record NuevoIncidente(@NotBlank @Size(max = 200) String titulo,
                          @NotBlank @Size(max = 2000) String descripcion) {}

    record Resolucion(@NotBlank @Size(max = 5000) String solucion, @NotNull Origen origen) {}

    record Sugerencia(String respuesta) {}

    private final IncidenteService servicio;

    public IncidenteController(IncidenteService servicio) {
        this.servicio = servicio;
    }

    @GetMapping
    public List<Incidente> listar() {
        return servicio.listar();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Incidente crear(@Valid @RequestBody NuevoIncidente datos) {
        return servicio.crear(datos.titulo(), datos.descripcion());
    }

    @PostMapping("/{id}/asistente")
    public Sugerencia sugerir(@PathVariable Long id) {
        return new Sugerencia(servicio.sugerirSolucion(id));
    }

    @PostMapping("/{id}/resolver")
    public Incidente resolver(@PathVariable Long id, @Valid @RequestBody Resolucion datos) {
        return servicio.resolver(id, datos.solucion(), datos.origen());
    }
}
