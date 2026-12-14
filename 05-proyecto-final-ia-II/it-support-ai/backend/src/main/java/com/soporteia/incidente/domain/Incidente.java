package com.soporteia.incidente.domain;

import java.time.Instant;

import com.soporteia.shared.domain.OperacionNoPermitidaException;
import com.soporteia.shared.domain.TransicionInvalidaException;
import com.soporteia.shared.domain.Validaciones;

/** Agregado raíz: encapsula las reglas del ciclo de vida de un incidente. */
public class Incidente {

    private final Long id;
    private String titulo;
    private String descripcion;
    private Long categoriaId;
    private Prioridad prioridad;
    private EstadoIncidente estado;
    private final Long creadoPor;
    private final Instant fechaCreacion;
    private final Instant fechaActualizacion;
    private Instant fechaResolucion;
    private Instant fechaCierre;
    private Solucion solucion;
    private final Long version;

    private Incidente(Long id, String titulo, String descripcion, Long categoriaId, Prioridad prioridad,
            EstadoIncidente estado, Long creadoPor, Instant fechaCreacion, Instant fechaActualizacion,
            Instant fechaResolucion, Instant fechaCierre, Solucion solucion, Long version) {
        this.id = id;
        this.titulo = titulo;
        this.descripcion = descripcion;
        this.categoriaId = categoriaId;
        this.prioridad = prioridad;
        this.estado = estado;
        this.creadoPor = creadoPor;
        this.fechaCreacion = fechaCreacion;
        this.fechaActualizacion = fechaActualizacion;
        this.fechaResolucion = fechaResolucion;
        this.fechaCierre = fechaCierre;
        this.solucion = solucion;
        this.version = version;
    }

    public static Incidente crear(String titulo, String descripcion, Long categoriaId, Prioridad prioridad,
            Long creadoPor) {
        return new Incidente(null, Validaciones.textoObligatorio(titulo, "titulo", 200),
                Validaciones.textoObligatorio(descripcion, "descripcion"),
                Validaciones.obligatorio(categoriaId, "categoriaId"), Validaciones.obligatorio(prioridad, "prioridad"),
                EstadoIncidente.ABIERTO, Validaciones.obligatorio(creadoPor, "creadoPor"), null, null, null, null,
                null, null);
    }

    public static Incidente reconstruir(Long id, String titulo, String descripcion, Long categoriaId,
            Prioridad prioridad, EstadoIncidente estado, Long creadoPor, Instant fechaCreacion,
            Instant fechaActualizacion, Instant fechaResolucion, Instant fechaCierre, Solucion solucion, Long version) {
        return new Incidente(id, titulo, descripcion, categoriaId, prioridad, estado, creadoPor, fechaCreacion,
                fechaActualizacion, fechaResolucion, fechaCierre, solucion, version);
    }

    public void actualizar(String titulo, String descripcion, Long categoriaId, Prioridad prioridad) {
        if (estado == EstadoIncidente.CERRADO) {
            throw new OperacionNoPermitidaException("Un incidente CERRADO no puede modificarse");
        }
        this.titulo = Validaciones.textoObligatorio(titulo, "titulo", 200);
        this.descripcion = Validaciones.textoObligatorio(descripcion, "descripcion");
        this.categoriaId = Validaciones.obligatorio(categoriaId, "categoriaId");
        this.prioridad = Validaciones.obligatorio(prioridad, "prioridad");
    }

    public void cambiarEstado(EstadoIncidente nuevo, Instant ahora) {
        Validaciones.obligatorio(nuevo, "estado");
        if (!estado.puedePasarA(nuevo)) {
            throw new TransicionInvalidaException("Transición no permitida: " + estado + " -> " + nuevo);
        }
        switch (nuevo) {
            case RESUELTO -> fechaResolucion = ahora;
            case CERRADO -> fechaCierre = ahora;
            case EN_PROCESO -> { // reapertura: la solución anterior no funcionó
                fechaResolucion = null;
                solucion = null;
            }
            default -> { }
        }
        this.estado = nuevo;
    }

    /** Solo se puede asistir o resolver un incidente pendiente (ABIERTO o EN_PROCESO). */
    public boolean estaPendiente() {
        return estado == EstadoIncidente.ABIERTO || estado == EstadoIncidente.EN_PROCESO;
    }

    /** Resuelve registrando la solución; un incidente ABIERTO pasa antes por EN_PROCESO. */
    public void resolver(Solucion nueva, Instant ahora) {
        Validaciones.obligatorio(nueva, "solucion");
        if (!estaPendiente()) {
            throw new TransicionInvalidaException("No se puede resolver un incidente en estado " + estado);
        }
        if (estado == EstadoIncidente.ABIERTO) {
            cambiarEstado(EstadoIncidente.EN_PROCESO, ahora);
        }
        cambiarEstado(EstadoIncidente.RESUELTO, ahora);
        this.solucion = nueva;
    }

    public Solucion getSolucion() { return solucion; }
    public Long getId() { return id; }
    public String getTitulo() { return titulo; }
    public String getDescripcion() { return descripcion; }
    public Long getCategoriaId() { return categoriaId; }
    public Prioridad getPrioridad() { return prioridad; }
    public EstadoIncidente getEstado() { return estado; }
    public Long getCreadoPor() { return creadoPor; }
    public Instant getFechaCreacion() { return fechaCreacion; }
    public Instant getFechaActualizacion() { return fechaActualizacion; }
    public Instant getFechaResolucion() { return fechaResolucion; }
    public Instant getFechaCierre() { return fechaCierre; }
    public Long getVersion() { return version; }
}
