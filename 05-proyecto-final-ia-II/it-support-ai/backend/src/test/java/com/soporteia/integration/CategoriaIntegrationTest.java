package com.soporteia.integration;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

class CategoriaIntegrationTest extends AbstractIntegrationTest {

    @Test
    void flujoCompleto() throws Exception {
        String body = "{\"nombre\":\"Seguridad-it\",\"descripcion\":\"d\"}";
        var res = mvc.perform(post("/api/v1/categorias").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andReturn();
        long id = json.readTree(res.getResponse().getContentAsString()).get("id").asLong();

        mvc.perform(get("/api/v1/categorias/" + id)).andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Seguridad-it"));
        mvc.perform(get("/api/v1/categorias?size=2")).andExpect(status().isOk())
                .andExpect(jsonPath("$.size").value(2));

        mvc.perform(put("/api/v1/categorias/" + id).contentType(MediaType.APPLICATION_JSON)
                .content("{\"nombre\":\"Seguridad\",\"descripcion\":\"nueva\"}")).andExpect(status().isOk())
                .andExpect(jsonPath("$.descripcion").value("nueva"));

        // duplicado (semilla)
        mvc.perform(post("/api/v1/categorias").contentType(MediaType.APPLICATION_JSON)
                .content("{\"nombre\":\"software\"}")).andExpect(status().isConflict());

        mvc.perform(delete("/api/v1/categorias/" + id)).andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/categorias/" + id)).andExpect(status().isNotFound());
    }
}
