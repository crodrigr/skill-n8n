package com.soporteia.incidente.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;

import org.junit.jupiter.api.Test;

import com.soporteia.shared.domain.OperacionNoPermitidaException;
import com.soporteia.shared.domain.SolicitudInvalidaException;
import com.soporteia.shared.domain.TransicionInvalidaException;

class IncidenteTest {

    Instant t = Instant.parse("2026-01-01T10:00:00Z");

    Incidente nuevo() {
        return Incidente.crear(" Sin internet ", "desc", 1L, Prioridad.ALTA, 7L);
    }

    @Test
    void nacePorDefectoAbiertoYNormalizado() {
        var i = nuevo();
        assertThat(i.getEstado()).isEqualTo(EstadoIncidente.ABIERTO);
        assertThat(i.getTitulo()).isEqualTo("Sin internet");
        assertThat(i.getCreadoPor()).isEqualTo(7L);
    }

    @Test
    void rechazaTituloVacioYPrioridadNula() {
        assertThatThrownBy(() -> Incidente.crear(" ", "d", 1L, Prioridad.BAJA, 1L))
                .isInstanceOf(SolicitudInvalidaException.class);
        assertThatThrownBy(() -> Incidente.crear("t", "d", 1L, null, 1L))
                .isInstanceOf(SolicitudInvalidaException.class);
    }

    @Test
    void cicloDeVidaConFechas() {
        var i = nuevo();
        i.cambiarEstado(EstadoIncidente.EN_PROCESO, t);
        i.cambiarEstado(EstadoIncidente.RESUELTO, t);
        assertThat(i.getFechaResolucion()).isEqualTo(t);
        i.cambiarEstado(EstadoIncidente.EN_PROCESO, t.plusSeconds(5)); // reapertura
        assertThat(i.getFechaResolucion()).isNull();
        i.cambiarEstado(EstadoIncidente.RESUELTO, t.plusSeconds(10));
        i.cambiarEstado(EstadoIncidente.CERRADO, t.plusSeconds(20));
        assertThat(i.getFechaCierre()).isEqualTo(t.plusSeconds(20));
    }

    @Test
    void transicionInvalida() {
        assertThatThrownBy(() -> nuevo().cambiarEstado(EstadoIncidente.RESUELTO, t))
                .isInstanceOf(TransicionInvalidaException.class);
    }

    @Test
    void cerradoEsInmutable() {
        var i = nuevo();
        i.cambiarEstado(EstadoIncidente.CERRADO, t);
        assertThatThrownBy(() -> i.actualizar("x", "y", 1L, Prioridad.BAJA))
                .isInstanceOf(OperacionNoPermitidaException.class);
        assertThatThrownBy(() -> i.cambiarEstado(EstadoIncidente.ABIERTO, t))
                .isInstanceOf(TransicionInvalidaException.class);
    }
}
