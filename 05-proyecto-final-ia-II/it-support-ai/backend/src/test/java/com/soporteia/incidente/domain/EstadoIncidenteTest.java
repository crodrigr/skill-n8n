package com.soporteia.incidente.domain;

import static com.soporteia.incidente.domain.EstadoIncidente.*;
import static org.assertj.core.api.Assertions.assertThat;

import java.util.Set;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

class EstadoIncidenteTest {

    @Test
    void transicionesValidas() {
        assertThat(ABIERTO.destinosPermitidos()).isEqualTo(Set.of(EN_PROCESO, CERRADO));
        assertThat(EN_PROCESO.destinosPermitidos()).isEqualTo(Set.of(RESUELTO));
        assertThat(RESUELTO.destinosPermitidos()).isEqualTo(Set.of(CERRADO, EN_PROCESO));
    }

    @ParameterizedTest
    @EnumSource(EstadoIncidente.class)
    void cerradoNoPuedeCambiar(EstadoIncidente destino) {
        assertThat(CERRADO.puedePasarA(destino)).isFalse();
    }

    @Test
    void transicionesInvalidas() {
        assertThat(ABIERTO.puedePasarA(RESUELTO)).isFalse();
        assertThat(EN_PROCESO.puedePasarA(ABIERTO)).isFalse();
        assertThat(EN_PROCESO.puedePasarA(CERRADO)).isFalse();
        assertThat(RESUELTO.puedePasarA(ABIERTO)).isFalse();
        assertThat(ABIERTO.puedePasarA(ABIERTO)).isFalse();
    }
}
