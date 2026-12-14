package com.soporteia.shared.infrastructure.persistence;

import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Crea la base de datos PostgreSQL indicada en la URL JDBC si todavía no existe.
 * Se conecta a la base de mantenimiento {@code postgres} del mismo servidor. No borra datos existentes.
 */
public final class CreadorBaseDeDatos {

    private static final Logger log = LoggerFactory.getLogger(CreadorBaseDeDatos.class);
    private static final Pattern URL = Pattern
            .compile("^(jdbc:postgresql://[^/]+)/([A-Za-z0-9_]+)(\\?.*)?$");

    private CreadorBaseDeDatos() {
    }

    /** @return true si la base se creó en esta llamada. */
    public static boolean asegurar(String jdbcUrl, String usuario, String password) {
        Matcher m = jdbcUrl == null ? null : URL.matcher(jdbcUrl);
        if (m == null || !m.matches()) {
            log.warn("URL no reconocida como PostgreSQL con nombre simple; no se intenta crear la base: {}", jdbcUrl);
            return false;
        }
        String nombre = m.group(2);
        String adminUrl = m.group(1) + "/postgres" + (m.group(3) == null ? "" : m.group(3));
        try (var con = DriverManager.getConnection(adminUrl, usuario, password)) {
            try (var ps = con.prepareStatement("SELECT 1 FROM pg_database WHERE datname = ?")) {
                ps.setString(1, nombre);
                try (var rs = ps.executeQuery()) {
                    if (rs.next()) {
                        return false;
                    }
                }
            }
            try (var st = con.createStatement()) {
                st.executeUpdate("CREATE DATABASE \"" + nombre + "\""); // nombre validado por la expresión regular
            }
            log.info("Base de datos '{}' creada", nombre);
            return true;
        } catch (SQLException e) {
            log.warn("No se pudo verificar/crear la base '{}' ({}). Se continúa con la conexión normal.", nombre,
                    e.getMessage());
            return false;
        }
    }
}
