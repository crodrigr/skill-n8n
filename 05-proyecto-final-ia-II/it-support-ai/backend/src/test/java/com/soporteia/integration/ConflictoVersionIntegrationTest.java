package com.soporteia.integration;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.MediaType;

import com.soporteia.categoria.domain.Categoria;
import com.soporteia.categoria.domain.CategoriaRepository;
import com.soporteia.incidente.domain.Incidente;
import com.soporteia.incidente.domain.IncidenteRepository;
import com.soporteia.incidente.domain.Prioridad;

class ConflictoVersionIntegrationTest extends AbstractIntegrationTest {

    @Autowired
    CategoriaRepository categorias;
    @Autowired
    IncidenteRepository incidentes;

    @Test
    void edicionConcurrenteDetectadaPorVersion() {
        var cat = categorias.guardar(Categoria.crear("VER-conflicto", null));
        long id = incidentes.guardar(Incidente.crear("t", "d", cat.getId(), Prioridad.BAJA, 1L)).getId();

        var copiaA = incidentes.buscarPorId(id).orElseThrow();
        var copiaB = incidentes.buscarPorId(id).orElseThrow();
        copiaA.actualizar("cambio A", "d", cat.getId(), Prioridad.BAJA);
        copiaB.actualizar("cambio B", "d", cat.getId(), Prioridad.BAJA);

        incidentes.guardar(copiaA);
        assertThatThrownBy(() -> incidentes.guardar(copiaB)).isInstanceOf(OptimisticLockingFailureException.class);
        org.assertj.core.api.Assertions.assertThat(incidentes.buscarPorId(id).orElseThrow().getTitulo())
                .isEqualTo("cambio A");
    }

    @Test
    void categoriaInexistenteEnCreacionDeArticuloDevuelve404() throws Exception {
        mvc.perform(post("/api/v1/articulos").contentType(MediaType.APPLICATION_JSON).content(
                "{\"codigo\":\"KB-Z\",\"titulo\":\"t\",\"categoriaId\":987654,\"problema\":\"p\",\"solucion\":\"s\"}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void ordenarPorPropiedadInexistenteDevuelve400() throws Exception {
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get("/api/v1/incidentes")
                .param("sort", "noExiste,asc")).andExpect(status().isBadRequest());
    }
}
