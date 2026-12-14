package com.soportesimple.presentacion;

import com.soportesimple.negocio.AsistenteService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AsistenteController {

    record Consulta(@NotBlank @Size(max = 2000) String pregunta) {}

    record Respuesta(String respuesta) {}

    private final AsistenteService asistente;

    public AsistenteController(AsistenteService asistente) {
        this.asistente = asistente;
    }

    @PostMapping("/api/asistente")
    public Respuesta preguntar(@Valid @RequestBody Consulta consulta) {
        return new Respuesta(asistente.preguntar(consulta.pregunta()));
    }
}
