package com.soporteia.categoria.presentation;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.soporteia.categoria.application.CategoriaService;
import com.soporteia.categoria.domain.Categoria;
import com.soporteia.shared.domain.ConflictoException;
import com.soporteia.shared.domain.Pagina;
import com.soporteia.shared.domain.RecursoNoEncontradoException;

@WebMvcTest(CategoriaController.class)
class CategoriaControllerTest {

    @Autowired
    MockMvc mvc;
    @MockitoBean
    CategoriaService service;

    static final String JSON = "{\"nombre\":\"Redes\",\"descripcion\":\"d\"}";

    @Test
    void crea201() throws Exception {
        when(service.crear(any())).thenReturn(Categoria.reconstruir(1L, "Redes", "d"));
        mvc.perform(post("/api/v1/categorias").contentType(MediaType.APPLICATION_JSON).content(JSON))
                .andExpect(status().isCreated()).andExpect(header().string("Location", "/api/v1/categorias/1"))
                .andExpect(jsonPath("$.id").value(1));
    }

    @Test
    void nombreVacio400() throws Exception {
        mvc.perform(post("/api/v1/categorias").contentType(MediaType.APPLICATION_JSON).content("{\"nombre\":\" \"}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors[0].campo").value("nombre"));
    }

    @Test
    void duplicado409() throws Exception {
        when(service.crear(any())).thenThrow(new ConflictoException("duplicada"));
        mvc.perform(post("/api/v1/categorias").contentType(MediaType.APPLICATION_JSON).content(JSON))
                .andExpect(status().isConflict());
    }

    @Test
    void lista200() throws Exception {
        when(service.listar(any())).thenReturn(new Pagina<>(List.of(Categoria.reconstruir(1L, "A", null)), 0, 20, 1, 1));
        mvc.perform(get("/api/v1/categorias")).andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].nombre").value("A")).andExpect(jsonPath("$.totalElements").value(1));
    }

    @Test
    void obtener404() throws Exception {
        when(service.obtener(5L)).thenThrow(new RecursoNoEncontradoException("x"));
        mvc.perform(get("/api/v1/categorias/5")).andExpect(status().isNotFound());
    }

    @Test
    void actualiza200() throws Exception {
        when(service.actualizar(eq(1L), any())).thenReturn(Categoria.reconstruir(1L, "Redes", "d"));
        mvc.perform(put("/api/v1/categorias/1").contentType(MediaType.APPLICATION_JSON).content(JSON))
                .andExpect(status().isOk());
    }

    @Test
    void elimina204() throws Exception {
        mvc.perform(delete("/api/v1/categorias/1")).andExpect(status().isNoContent());
    }

    @Test
    void eliminarEnUso409() throws Exception {
        doThrow(new ConflictoException("en uso")).when(service).eliminar(1L);
        mvc.perform(delete("/api/v1/categorias/1")).andExpect(status().isConflict());
    }
}
