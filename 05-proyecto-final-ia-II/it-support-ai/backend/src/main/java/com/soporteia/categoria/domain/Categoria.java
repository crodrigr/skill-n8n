package com.soporteia.categoria.domain;

import com.soporteia.shared.domain.Validaciones;

public class Categoria {

    private final Long id;
    private String nombre;
    private String descripcion;

    private Categoria(Long id, String nombre, String descripcion) {
        this.id = id;
        this.nombre = nombre;
        this.descripcion = descripcion;
    }

    public static Categoria crear(String nombre, String descripcion) {
        return new Categoria(null, Validaciones.textoObligatorio(nombre, "nombre", 100), limitar(descripcion));
    }

    /** Reconstruye el agregado desde persistencia (sin revalidar). */
    public static Categoria reconstruir(Long id, String nombre, String descripcion) {
        return new Categoria(id, nombre, descripcion);
    }

    public void actualizar(String nombre, String descripcion) {
        this.nombre = Validaciones.textoObligatorio(nombre, "nombre", 100);
        this.descripcion = limitar(descripcion);
    }

    private static String limitar(String d) {
        if (d != null && d.length() > 500) {
            throw new com.soporteia.shared.domain.SolicitudInvalidaException("La descripción excede 500 caracteres");
        }
        return d;
    }

    public Long getId() { return id; }
    public String getNombre() { return nombre; }
    public String getDescripcion() { return descripcion; }
}
