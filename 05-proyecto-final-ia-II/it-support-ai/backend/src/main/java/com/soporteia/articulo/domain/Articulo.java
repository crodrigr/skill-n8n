package com.soporteia.articulo.domain;

import java.time.Instant;
import java.util.Locale;

import com.soporteia.shared.domain.Validaciones;

/** Agregado raíz: artículo de la base de conocimiento. */
public class Articulo {

    private final Long id;
    private final String codigo;
    private ContenidoArticulo contenido;
    private boolean active;
    private boolean verified;
    private final Instant fechaCreacion;
    private final Instant fechaActualizacion;
    private final Long version;

    private Articulo(Long id, String codigo, ContenidoArticulo contenido, boolean active, boolean verified,
            Instant fechaCreacion, Instant fechaActualizacion, Long version) {
        this.id = id;
        this.codigo = codigo;
        this.contenido = contenido;
        this.active = active;
        this.verified = verified;
        this.fechaCreacion = fechaCreacion;
        this.fechaActualizacion = fechaActualizacion;
        this.version = version;
    }

    public static Articulo crear(String codigo, ContenidoArticulo contenido) {
        String normalizado = Validaciones.textoObligatorio(codigo, "codigo", 50).toUpperCase(Locale.ROOT);
        return new Articulo(null, normalizado, validar(contenido), true, false, null, null, null);
    }

    public static Articulo reconstruir(Long id, String codigo, ContenidoArticulo contenido, boolean active,
            boolean verified, Instant fechaCreacion, Instant fechaActualizacion, Long version) {
        return new Articulo(id, codigo, contenido, active, verified, fechaCreacion, fechaActualizacion, version);
    }

    public static String normalizarCodigo(String codigo) {
        return Validaciones.textoObligatorio(codigo, "codigo", 50).toUpperCase(Locale.ROOT);
    }

    public void actualizar(ContenidoArticulo nuevo, Boolean verified) {
        this.contenido = validar(nuevo);
        if (verified != null) {
            this.verified = verified;
        }
    }

    public void activar() {
        this.active = true;
    }

    public void desactivar() {
        this.active = false;
    }

    /** Solo los artículos activos y verificados pueden usarse como fuente de IA en etapas futuras. */
    public boolean esFuenteValida() {
        return active && verified;
    }

    private static ContenidoArticulo validar(ContenidoArticulo c) {
        Validaciones.obligatorio(c, "contenido");
        return new ContenidoArticulo(Validaciones.textoObligatorio(c.titulo(), "titulo", 200),
                Validaciones.obligatorio(c.categoriaId(), "categoriaId"),
                Validaciones.textoObligatorio(c.problema(), "problema"), c.sintomas(), c.causas(), c.diagnostico(),
                Validaciones.textoObligatorio(c.solucion(), "solucion"), c.validacion(), c.prevencion());
    }

    public Long getId() { return id; }
    public String getCodigo() { return codigo; }
    public ContenidoArticulo getContenido() { return contenido; }
    public boolean isActive() { return active; }
    public boolean isVerified() { return verified; }
    public Instant getFechaCreacion() { return fechaCreacion; }
    public Instant getFechaActualizacion() { return fechaActualizacion; }
    public Long getVersion() { return version; }
}
