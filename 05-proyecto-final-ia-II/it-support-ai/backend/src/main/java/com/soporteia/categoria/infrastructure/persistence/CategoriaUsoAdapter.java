package com.soporteia.categoria.infrastructure.persistence;

import org.springframework.stereotype.Component;

import com.soporteia.articulo.domain.ArticuloRepository;
import com.soporteia.categoria.domain.CategoriaUsoPort;
import com.soporteia.incidente.domain.IncidenteRepository;

/** Implementa el puerto consultando los puertos de los otros contextos. */
@Component
class CategoriaUsoAdapter implements CategoriaUsoPort {

    private final IncidenteRepository incidentes;
    private final ArticuloRepository articulos;

    CategoriaUsoAdapter(IncidenteRepository incidentes, ArticuloRepository articulos) {
        this.incidentes = incidentes;
        this.articulos = articulos;
    }

    @Override
    public boolean estaEnUso(Long categoriaId) {
        return incidentes.existePorCategoria(categoriaId) || articulos.existePorCategoria(categoriaId);
    }
}
