package com.soporteia.shared.infrastructure.persistence;

import static org.assertj.core.api.Assertions.assertThat;

import java.sql.DriverManager;

import org.junit.jupiter.api.Test;
import org.testcontainers.postgresql.PostgreSQLContainer;

class CreadorBaseDeDatosTest {

    @Test
    void creaLaBaseSoloSiNoExiste() throws Exception {
        try (var pg = new PostgreSQLContainer("postgres:16")) {
            pg.start();
            String base = "jdbc:postgresql://" + pg.getHost() + ":" + pg.getFirstMappedPort();
            String url = base + "/soporte_nueva?loggerLevel=OFF";

            assertThat(CreadorBaseDeDatos.asegurar(url, pg.getUsername(), pg.getPassword())).isTrue();
            assertThat(CreadorBaseDeDatos.asegurar(url, pg.getUsername(), pg.getPassword())).isFalse();
            try (var con = DriverManager.getConnection(url, pg.getUsername(), pg.getPassword())) {
                assertThat(con.isValid(2)).isTrue();
            }
        }
    }

    @Test
    void urlNoReconocidaNoFalla() {
        assertThat(CreadorBaseDeDatos.asegurar("jdbc:mysql://x/y", "u", "p")).isFalse();
        assertThat(CreadorBaseDeDatos.asegurar(null, "u", "p")).isFalse();
    }
}
