package com.soporteia.shared.presentation;

import com.soporteia.shared.domain.*;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;

@WebMvcTest(GlobalExceptionHandlerTest.Dummy.class)
@Import({ GlobalExceptionHandler.class, GlobalExceptionHandlerTest.Dummy.class })
class GlobalExceptionHandlerTest {

    record Body(@NotBlank String nombre) {
    }

    @RestController
    static class Dummy {
        @GetMapping("/t/404")
        void nf() {
            throw new RecursoNoEncontradoException("no existe");
        }

        @GetMapping("/t/409")
        void conf() {
            throw new TransicionInvalidaException("transición inválida");
        }

        @GetMapping("/t/500")
        void err() {
            throw new IllegalStateException("secreto interno");
        }

        @GetMapping("/t/int")
        void num(@RequestParam Integer n) {
        }

        @PostMapping("/t/val")
        void val(@Valid @RequestBody Body b) {
        }
    }

    @Autowired
    MockMvc mvc;

    @Test
    void noEncontrado404() throws Exception {
        mvc.perform(get("/t/404")).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404)).andExpect(jsonPath("$.message").value("no existe"))
                .andExpect(jsonPath("$.path").value("/t/404")).andExpect(jsonPath("$.timestamp").exists());
    }

    @Test
    void conflicto409() throws Exception {
        mvc.perform(get("/t/409")).andExpect(status().isConflict());
    }

    @Test
    void validacion400ConErroresPorCampo() throws Exception {
        mvc.perform(post("/t/val").contentType(MediaType.APPLICATION_JSON).content("{\"nombre\":\"\"}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors[0].campo").value("nombre"));
    }

    @Test
    void jsonMalformado400() throws Exception {
        mvc.perform(post("/t/val").contentType(MediaType.APPLICATION_JSON).content("{x"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void tipoInvalido400() throws Exception {
        mvc.perform(get("/t/int").param("n", "abc")).andExpect(status().isBadRequest());
    }

    @Test
    void errorInesperado500SinExponerDetalle() throws Exception {
        mvc.perform(get("/t/500")).andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.message").value("Error interno del servidor"));
    }
}
