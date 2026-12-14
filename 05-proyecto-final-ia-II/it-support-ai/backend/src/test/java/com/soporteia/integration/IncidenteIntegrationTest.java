package com.soporteia.integration;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

class IncidenteIntegrationTest extends AbstractIntegrationTest {

    private long categoria(String nombre) throws Exception {
        var res = mvc.perform(post("/api/v1/categorias").contentType(MediaType.APPLICATION_JSON)
                .content("{\"nombre\":\"" + nombre + "\"}")).andExpect(status().isCreated()).andReturn();
        return json.readTree(res.getResponse().getContentAsString()).get("id").asLong();
    }

    private long incidente(String titulo, long cat, String prioridad) throws Exception {
        var body = "{\"titulo\":\"" + titulo + "\",\"descripcion\":\"desc\",\"categoriaId\":" + cat
                + ",\"prioridad\":\"" + prioridad + "\"}";
        var res = mvc.perform(post("/api/v1/incidentes").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andReturn();
        return json.readTree(res.getResponse().getContentAsString()).get("id").asLong();
    }

    private void estado(long id, String estado, int http) throws Exception {
        mvc.perform(patch("/api/v1/incidentes/" + id + "/estado").contentType(MediaType.APPLICATION_JSON)
                .content("{\"estado\":\"" + estado + "\"}")).andExpect(status().is(http));
    }

    @Test
    void flujoDeEstadosYFechas() throws Exception {
        long cat = categoria("INC-flujo");
        long id = incidente("Sin internet", cat, "ALTA");
        mvc.perform(get("/api/v1/incidentes/" + id)).andExpect(jsonPath("$.estado").value("ABIERTO"))
                .andExpect(jsonPath("$.creadoPor").value(1)).andExpect(jsonPath("$.fechaCreacion").exists());

        estado(id, "RESUELTO", 409);
        estado(id, "EN_PROCESO", 200);
        estado(id, "RESUELTO", 200);
        mvc.perform(get("/api/v1/incidentes/" + id)).andExpect(jsonPath("$.fechaResolucion").isNotEmpty());
        estado(id, "CERRADO", 200);
        mvc.perform(get("/api/v1/incidentes/" + id)).andExpect(jsonPath("$.fechaCierre").isNotEmpty());

        mvc.perform(put("/api/v1/incidentes/" + id).contentType(MediaType.APPLICATION_JSON)
                .content("{\"titulo\":\"x\",\"descripcion\":\"d\",\"categoriaId\":" + cat + ",\"prioridad\":\"BAJA\"}"))
                .andExpect(status().isConflict());
        estado(id, "ABIERTO", 409);
    }

    @Test
    void filtrosPaginacionYOrden() throws Exception {
        long c1 = categoria("INC-filtro-1");
        long c2 = categoria("INC-filtro-2");
        incidente("Alpha wifi", c1, "ALTA");
        incidente("Beta impresora", c1, "BAJA");
        long gamma = incidente("Gamma 100%_ok", c2, "ALTA");
        estado(gamma, "EN_PROCESO", 200);

        mvc.perform(get("/api/v1/incidentes").param("categoriaId", "" + c1)).andExpect(jsonPath("$.totalElements").value(2));
        mvc.perform(get("/api/v1/incidentes").param("categoriaId", "" + c1).param("prioridad", "ALTA"))
                .andExpect(jsonPath("$.totalElements").value(1)).andExpect(jsonPath("$.content[0].titulo").value("Alpha wifi"));
        mvc.perform(get("/api/v1/incidentes").param("categoriaId", "" + c2).param("estado", "EN_PROCESO"))
                .andExpect(jsonPath("$.totalElements").value(1));
        mvc.perform(get("/api/v1/incidentes").param("categoriaId", "" + c1).param("q", "IMPRES"))
                .andExpect(jsonPath("$.totalElements").value(1));
        // los comodines de LIKE se tratan como texto literal
        mvc.perform(get("/api/v1/incidentes").param("q", "%")).andExpect(jsonPath("$.totalElements").value(1));
        mvc.perform(get("/api/v1/incidentes").param("categoriaId", "" + c1).param("size", "1").param("page", "1")
                .param("sort", "titulo,desc")).andExpect(jsonPath("$.content[0].titulo").value("Alpha wifi"))
                .andExpect(jsonPath("$.totalPages").value(2));
        mvc.perform(get("/api/v1/incidentes").param("desde", "2999-01-01")).andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(0));
        mvc.perform(get("/api/v1/incidentes").param("desde", "2000-01-01").param("hasta", "2999-01-01")
                .param("categoriaId", "" + c1)).andExpect(jsonPath("$.totalElements").value(2));
    }

    @Test
    void validacionesYReferencias() throws Exception {
        mvc.perform(post("/api/v1/incidentes").contentType(MediaType.APPLICATION_JSON)
                .content("{\"titulo\":\"t\",\"descripcion\":\"d\",\"categoriaId\":999999,\"prioridad\":\"ALTA\"}"))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/v1/incidentes/999999")).andExpect(status().isNotFound());
        mvc.perform(get("/api/v1/incidentes").param("size", "1000")).andExpect(jsonPath("$.size").value(100));
    }

    @Test
    void categoriaEnUsoNoSeElimina() throws Exception {
        long cat = categoria("INC-en-uso");
        incidente("uso", cat, "MEDIA");
        mvc.perform(delete("/api/v1/categorias/" + cat)).andExpect(status().isConflict());
    }

    @Test
    void asistenteSimuladoProponeYLaSolucionAceptadaQuedaGuardada() throws Exception {
        long cat = categoria("INC-asistente");
        long id = incidente("Conexion wifi sin internet", cat, "MEDIA");
        mvc.perform(post("/api/v1/incidentes/" + id + "/asistente")).andExpect(jsonPath("$.disponible").value(false));

        mvc.perform(post("/api/v1/articulos").contentType(MediaType.APPLICATION_JSON)
                .content("{\"codigo\":\"ART-ASIS\",\"titulo\":\"Wifi sin internet\",\"categoriaId\":" + cat
                        + ",\"problema\":\"Conexion wifi sin acceso\",\"solucion\":\"1. Reconectar.\\n2. Renovar la IP.\"}"))
                .andExpect(status().isCreated());
        // sin verificar no puede ser fuente
        mvc.perform(post("/api/v1/incidentes/" + id + "/asistente")).andExpect(jsonPath("$.disponible").value(false));
        var res = mvc.perform(get("/api/v1/articulos/codigo/ART-ASIS")).andReturn();
        long art = json.readTree(res.getResponse().getContentAsString()).get("id").asLong();
        mvc.perform(put("/api/v1/articulos/" + art).contentType(MediaType.APPLICATION_JSON)
                .content("{\"titulo\":\"Wifi sin internet\",\"categoriaId\":" + cat
                        + ",\"problema\":\"Conexion wifi sin acceso\",\"solucion\":\"1. Reconectar.\\n2. Renovar la IP.\",\"verified\":true}"))
                .andExpect(status().isOk());

        mvc.perform(post("/api/v1/incidentes/" + id + "/asistente")).andExpect(jsonPath("$.disponible").value(true))
                .andExpect(jsonPath("$.pasos.length()").value(2)).andExpect(jsonPath("$.pasos[1]").value("Renovar la IP."))
                .andExpect(jsonPath("$.fuentes[0].codigo").value("ART-ASIS"));

        mvc.perform(post("/api/v1/incidentes/" + id + "/solucion-ia").contentType(MediaType.APPLICATION_JSON)
                .content("{\"solucion\":\"Renovar la IP\",\"fuentes\":[\"ART-ASIS\"]}")).andExpect(status().isOk());
        mvc.perform(get("/api/v1/incidentes/" + id)).andExpect(jsonPath("$.estado").value("RESUELTO"))
                .andExpect(jsonPath("$.solucion").value("Renovar la IP"))
                .andExpect(jsonPath("$.origenSolucion").value("IA"))
                .andExpect(jsonPath("$.fuentesSolucion[0]").value("ART-ASIS"));
        mvc.perform(post("/api/v1/incidentes/" + id + "/asistente")).andExpect(status().isConflict());

        estado(id, "EN_PROCESO", 200);
        mvc.perform(get("/api/v1/incidentes/" + id)).andExpect(jsonPath("$.solucion").isEmpty());
    }
}
