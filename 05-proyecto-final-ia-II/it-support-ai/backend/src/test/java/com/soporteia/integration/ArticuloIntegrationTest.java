package com.soporteia.integration;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

class ArticuloIntegrationTest extends AbstractIntegrationTest {

    private long categoria(String nombre) throws Exception {
        var res = mvc.perform(post("/api/v1/categorias").contentType(MediaType.APPLICATION_JSON)
                .content("{\"nombre\":\"" + nombre + "\"}")).andExpect(status().isCreated()).andReturn();
        return json.readTree(res.getResponse().getContentAsString()).get("id").asLong();
    }

    private String body(String codigo, String titulo, long cat) {
        return "{\"codigo\":\"" + codigo + "\",\"titulo\":\"" + titulo + "\",\"categoriaId\":" + cat
                + ",\"problema\":\"p\",\"solucion\":\"s\",\"sintomas\":\"x\"}";
    }

    private long crear(String codigo, String titulo, long cat) throws Exception {
        var res = mvc.perform(post("/api/v1/articulos").contentType(MediaType.APPLICATION_JSON)
                .content(body(codigo, titulo, cat))).andExpect(status().isCreated()).andReturn();
        return json.readTree(res.getResponse().getContentAsString()).get("id").asLong();
    }

    @Test
    void ciclo() throws Exception {
        long cat = categoria("ART-ciclo");
        long id = crear("kb-ciclo-1", "Wifi caído", cat);

        mvc.perform(get("/api/v1/articulos/" + id)).andExpect(jsonPath("$.codigo").value("KB-CICLO-1"))
                .andExpect(jsonPath("$.active").value(true)).andExpect(jsonPath("$.verified").value(false));
        mvc.perform(get("/api/v1/articulos/codigo/kb-ciclo-1")).andExpect(status().isOk());

        // código duplicado (mayúsculas/minúsculas) -> 409
        mvc.perform(post("/api/v1/articulos").contentType(MediaType.APPLICATION_JSON)
                .content(body("KB-CICLO-1", "otro", cat))).andExpect(status().isConflict());

        mvc.perform(put("/api/v1/articulos/" + id).contentType(MediaType.APPLICATION_JSON)
                .content("{\"titulo\":\"Wifi corregido\",\"categoriaId\":" + cat
                        + ",\"problema\":\"p2\",\"solucion\":\"s2\",\"verified\":true}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.titulo").value("Wifi corregido"))
                .andExpect(jsonPath("$.verified").value(true)).andExpect(jsonPath("$.codigo").value("KB-CICLO-1"));

        mvc.perform(patch("/api/v1/articulos/" + id + "/desactivar")).andExpect(jsonPath("$.active").value(false));
        mvc.perform(patch("/api/v1/articulos/" + id + "/desactivar")).andExpect(jsonPath("$.active").value(false));
        mvc.perform(get("/api/v1/articulos").param("categoriaId", "" + cat).param("active", "true"))
                .andExpect(jsonPath("$.totalElements").value(0));
        mvc.perform(get("/api/v1/articulos").param("categoriaId", "" + cat).param("active", "false")
                .param("verified", "true")).andExpect(jsonPath("$.totalElements").value(1));
        mvc.perform(patch("/api/v1/articulos/" + id + "/activar")).andExpect(jsonPath("$.active").value(true));
    }

    @Test
    void busquedaYValidaciones() throws Exception {
        long cat = categoria("ART-busqueda");
        crear("KB-B1", "Impresora atascada", cat);
        crear("KB-B2", "VPN no conecta", cat);
        mvc.perform(get("/api/v1/articulos").param("categoriaId", "" + cat).param("q", "vpn"))
                .andExpect(jsonPath("$.totalElements").value(1));
        mvc.perform(get("/api/v1/articulos").param("categoriaId", "" + cat).param("q", "kb-b"))
                .andExpect(jsonPath("$.totalElements").value(2));

        mvc.perform(post("/api/v1/articulos").contentType(MediaType.APPLICATION_JSON)
                .content(body("KB-X", "t", 999999))).andExpect(status().isNotFound());
        mvc.perform(post("/api/v1/articulos").contentType(MediaType.APPLICATION_JSON)
                .content("{\"codigo\":\"\",\"titulo\":\"\"}")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/v1/articulos/codigo/NOEXISTE")).andExpect(status().isNotFound());
    }

    @Test
    void categoriaEnUsoPorArticuloNoSeElimina() throws Exception {
        long cat = categoria("ART-en-uso");
        crear("KB-USO", "uso", cat);
        mvc.perform(delete("/api/v1/categorias/" + cat)).andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("en uso")));
    }

    @Test
    void restriccionUnicaDeCodigoEnBaseDeDatos(@org.springframework.beans.factory.annotation.Autowired
            com.soporteia.articulo.domain.ArticuloRepository repo,
            @org.springframework.beans.factory.annotation.Autowired com.soporteia.categoria.domain.CategoriaRepository cats) {
        var c = cats.guardar(com.soporteia.categoria.domain.Categoria.crear("ART-unica", null));
        java.util.function.Supplier<com.soporteia.articulo.domain.Articulo> nuevo = () -> com.soporteia.articulo.domain.Articulo
                .crear("KB-UNICO", new com.soporteia.articulo.domain.ContenidoArticulo("t", c.getId(), "p", null, null,
                        null, "s", null, null));
        repo.guardar(nuevo.get());
        org.assertj.core.api.Assertions.assertThatThrownBy(() -> repo.guardar(nuevo.get()))
                .isInstanceOf(org.springframework.dao.DataIntegrityViolationException.class);
    }
}
