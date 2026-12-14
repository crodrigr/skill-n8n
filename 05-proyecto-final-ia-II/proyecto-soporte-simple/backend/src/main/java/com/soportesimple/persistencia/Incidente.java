package com.soportesimple.persistencia;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import java.time.Instant;

@Entity
public class Incidente {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 200)
    private String titulo;

    @Column(nullable = false, length = 2000)
    private String descripcion;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Estado estado = Estado.ABIERTO;

    @Column(length = 5000)
    private String solucion;

    @Enumerated(EnumType.STRING)
    private Origen origen;

    @Column(nullable = false)
    private Instant creado = Instant.now();

    protected Incidente() {
        // lo exige JPA
    }

    public Incidente(String titulo, String descripcion) {
        this.titulo = titulo;
        this.descripcion = descripcion;
    }

    public void resolver(String solucion, Origen origen) {
        this.solucion = solucion;
        this.origen = origen;
        this.estado = Estado.RESUELTO;
    }

    public Long getId() { return id; }
    public String getTitulo() { return titulo; }
    public String getDescripcion() { return descripcion; }
    public Estado getEstado() { return estado; }
    public String getSolucion() { return solucion; }
    public Origen getOrigen() { return origen; }
    public Instant getCreado() { return creado; }
}
