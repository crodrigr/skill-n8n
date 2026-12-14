package com.soporteia.articulo.presentation;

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

import com.soporteia.articulo.application.ArticuloDetalle;
import com.soporteia.articulo.application.ArticuloService;
import com.soporteia.articulo.domain.Articulo;
import com.soporteia.articulo.domain.ArticuloFiltro;
import com.soporteia.articulo.domain.ContenidoArticulo;
import com.soporteia.categoria.domain.Categoria;
import com.soporteia.shared.domain.ConflictoException;
import com.soporteia.shared.domain.Pagina;
import com.soporteia.shared.domain.RecursoNoEncontradoException;

@WebMvcTest(ArticuloController.class)
class ArticuloControllerTest {

    @Autowired
    MockMvc mvc;
    @MockitoBean
    ArticuloService service;

    static final String OK = "{\"codigo\":\"KB-1\",\"titulo\":\"t\",\"categoriaId\":1,\"problema\":\"p\",\"solucion\":\"s\"}";

    ArticuloDetalle resp(boolean active) {
        var c = new ContenidoArticulo("t", 1L, "p", null, null, null, "s", null, null);
        var a = Articulo.reconstruir(1L, "KB-1", c, active, false, Instant.now(), Instant.now(), 0L);
        return new ArticuloDetalle(a, Categoria.reconstruir(1L, "Redes", null));
    }

    @Test
    void crea201() throws Exception {
        when(service.crear(any())).thenReturn(resp(true));
        mvc.perform(post("/api/v1/articulos").contentType(MediaType.APPLICATION_JSON).content(OK))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.codigo").value("KB-1"))
                .andExpect(jsonPath("$.active").value(true)).andExpect(jsonPath("$.verified").value(false));
    }

    @Test
    void camposObligatorios400() throws Exception {
        mvc.perform(post("/api/v1/articulos").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.length()").value(5));
    }

    @Test
    void codigoDuplicado409() throws Exception {
        when(service.crear(any())).thenThrow(new ConflictoException("dup"));
        mvc.perform(post("/api/v1/articulos").contentType(MediaType.APPLICATION_JSON).content(OK))
                .andExpect(status().isConflict());
    }

    @Test
    void lista200ConFiltros() throws Exception {
        when(service.listar(any(), any()))
                .thenReturn(new Pagina<>(List.of(resp(true)), 0, 20, 1, 1));
        mvc.perform(get("/api/v1/articulos").param("active", "true").param("verified", "false")
                .param("categoriaId", "1").param("q", "wifi")).andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));
        verify(service).listar(eq(new ArticuloFiltro(1L, true, false, "wifi")), any());
    }

    @Test
    void filtroBooleanoInvalido400() throws Exception {
        mvc.perform(get("/api/v1/articulos").param("active", "quizas")).andExpect(status().isBadRequest());
    }

    @Test
    void obtener404() throws Exception {
        when(service.obtener(8L)).thenThrow(new RecursoNoEncontradoException("no"));
        mvc.perform(get("/api/v1/articulos/8")).andExpect(status().isNotFound());
    }

    @Test
    void obtenerPorCodigo200() throws Exception {
        when(service.obtenerPorCodigo("KB-1")).thenReturn(resp(true));
        mvc.perform(get("/api/v1/articulos/codigo/KB-1")).andExpect(status().isOk());
    }

    @Test
    void actualiza200() throws Exception {
        when(service.actualizar(eq(1L), any())).thenReturn(resp(true));
        mvc.perform(put("/api/v1/articulos/1").contentType(MediaType.APPLICATION_JSON)
                .content("{\"titulo\":\"t\",\"categoriaId\":1,\"problema\":\"p\",\"solucion\":\"s\",\"verified\":true}"))
                .andExpect(status().isOk());
    }

    @Test
    void actualizaSinTitulo400() throws Exception {
        mvc.perform(put("/api/v1/articulos/1").contentType(MediaType.APPLICATION_JSON)
                .content("{\"categoriaId\":1,\"problema\":\"p\",\"solucion\":\"s\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void activaYDesactiva() throws Exception {
        when(service.desactivar(1L)).thenReturn(resp(false));
        when(service.activar(1L)).thenReturn(resp(true));
        mvc.perform(patch("/api/v1/articulos/1/desactivar")).andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(false));
        mvc.perform(patch("/api/v1/articulos/1/activar")).andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(true));
    }

    @Test
    void desactivarInexistente404() throws Exception {
        when(service.desactivar(5L)).thenThrow(new RecursoNoEncontradoException("no"));
        mvc.perform(patch("/api/v1/articulos/5/desactivar")).andExpect(status().isNotFound());
    }
}
