package com.soporteia.incidente.domain;

import java.util.Optional;

import com.soporteia.shared.domain.Pagina;
import com.soporteia.shared.domain.PaginaSolicitud;

public interface IncidenteRepository {

    Incidente guardar(Incidente incidente);

    Optional<Incidente> buscarPorId(Long id);

    Pagina<Incidente> buscar(IncidenteFiltro filtro, PaginaSolicitud solicitud);

    boolean existePorCategoria(Long categoriaId);
}
