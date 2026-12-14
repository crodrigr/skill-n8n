package com.soporteia.incidente.presentation;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.time.Instant;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.soporteia.categoria.domain.Categoria;
import com.soporteia.incidente.application.IncidenteDetalle;
import com.soporteia.incidente.application.IncidenteService;
import com.soporteia.incidente.domain.EstadoIncidente;
import com.soporteia.incidente.domain.Incidente;
import com.soporteia.incidente.domain.IncidenteFiltro;
import com.soporteia.incidente.domain.Prioridad;
import com.soporteia.shared.domain.Pagina;
import com.soporteia.shared.domain.RecursoNoEncontradoException;
import com.soporteia.shared.domain.TransicionInvalidaException;

@WebMvcTest(IncidenteController.class)
class IncidenteControllerTest {

    @Autowired
    MockMvc mvc;
    @MockitoBean
    IncidenteService service;

    static final String OK = "{\"titulo\":\"t\",\"descripcion\":\"d\",\"categoriaId\":1,\"prioridad\":\"ALTA\"}";

    IncidenteDetalle resp(EstadoIncidente e) {
        var i = Incidente.reconstruir(1L, "t", "d", 1L, Prioridad.ALTA, e, 1L, Instant.now(), Instant.now(), null,
                null, null, 0L);
        return new IncidenteDetalle(i, Categoria.reconstruir(1L, "Redes", null));
    }

    @Test
    void crea201() throws Exception {
        when(service.crear(any())).thenReturn(resp(EstadoIncidente.ABIERTO));
        mvc.perform(post("/api/v1/incidentes").contentType(MediaType.APPLICATION_JSON).content(OK))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.estado").value("ABIERTO"))
                .andExpect(jsonPath("$.categoria.nombre").value("Redes"));
    }

    @Test
    void camposObligatorios400() throws Exception {
        mvc.perform(post("/api/v1/incidentes").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.length()").value(4));
    }

    @Test
    void prioridadInvalida400() throws Exception {
        mvc.perform(post("/api/v1/incidentes").contentType(MediaType.APPLICATION_JSON)
                .content("{\"titulo\":\"t\",\"descripcion\":\"d\",\"categoriaId\":1,\"prioridad\":\"URGENTE\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void obtener404() throws Exception {
        when(service.obtener(3L)).thenThrow(new RecursoNoEncontradoException("no"));
        mvc.perform(get("/api/v1/incidentes/3")).andExpect(status().isNotFound());
    }

    @Test
    void listaConFiltros() throws Exception {
        when(service.listar(any(), any()))
                .thenReturn(new Pagina<>(List.of(resp(EstadoIncidente.ABIERTO)), 0, 20, 1, 1));
        mvc.perform(get("/api/v1/incidentes").param("estado", "ABIERTO").param("prioridad", "ALTA")
                .param("categoriaId", "1").param("q", "red").param("desde", "2026-01-01").param("hasta", "2026-12-31"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.content[0].id").value(1));
        verify(service).listar(eq(new IncidenteFiltro(EstadoIncidente.ABIERTO, Prioridad.ALTA, 1L, "red",
                java.time.Instant.parse("2026-01-01T00:00:00Z"), java.time.Instant.parse("2027-01-01T00:00:00Z"))),
                any());
    }

    @Test
    void filtroEstadoInvalido400() throws Exception {
        mvc.perform(get("/api/v1/incidentes").param("estado", "NOPE")).andExpect(status().isBadRequest());
    }

    @Test
    void fechaInvalida400() throws Exception {
        mvc.perform(get("/api/v1/incidentes").param("desde", "ayer")).andExpect(status().isBadRequest());
    }

    @Test
    void actualiza200() throws Exception {
        when(service.actualizar(eq(1L), any())).thenReturn(resp(EstadoIncidente.ABIERTO));
        mvc.perform(put("/api/v1/incidentes/1").contentType(MediaType.APPLICATION_JSON).content(OK))
                .andExpect(status().isOk());
    }

    @Test
    void cambiaEstado200() throws Exception {
        when(service.cambiarEstado(eq(1L), any(), any())).thenReturn(resp(EstadoIncidente.EN_PROCESO));
        mvc.perform(patch("/api/v1/incidentes/1/estado").contentType(MediaType.APPLICATION_JSON)
                .content("{\"estado\":\"EN_PROCESO\"}")).andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("EN_PROCESO"));
    }

    @Test
    void transicionInvalida409() throws Exception {
        when(service.cambiarEstado(eq(1L), any(), any())).thenThrow(new TransicionInvalidaException("no"));
        mvc.perform(patch("/api/v1/incidentes/1/estado").contentType(MediaType.APPLICATION_JSON)
                .content("{\"estado\":\"RESUELTO\"}")).andExpect(status().isConflict());
    }

    @Test
    void estadoFaltante400() throws Exception {
        mvc.perform(patch("/api/v1/incidentes/1/estado").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
    }
}
