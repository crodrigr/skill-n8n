package com.soportesimple.negocio;

import com.soportesimple.persistencia.Estado;
import com.soportesimple.persistencia.Incidente;
import com.soportesimple.persistencia.IncidenteRepository;
import com.soportesimple.persistencia.Origen;
import java.util.List;
import org.springframework.stereotype.Service;

/** Las reglas del sistema viven aquí. */
@Service
public class IncidenteService {

    private final IncidenteRepository repositorio;
    private final AsistenteService asistente;

    public IncidenteService(IncidenteRepository repositorio, AsistenteService asistente) {
        this.repositorio = repositorio;
        this.asistente = asistente;
    }

    public List<Incidente> listar() {
        return repositorio.findAllByOrderByIdDesc();
    }

    public Incidente crear(String titulo, String descripcion) {
        return repositorio.save(new Incidente(titulo.strip(), descripcion.strip()));
    }

    /** Pide una propuesta a la IA. No cambia el incidente: la persona decide. */
    public String sugerirSolucion(Long id) {
        Incidente incidente = buscarAbierto(id);
        return asistente.preguntar(incidente.getTitulo() + ". " + incidente.getDescripcion());
    }

    public Incidente resolver(Long id, String solucion, Origen origen) {
        Incidente incidente = buscarAbierto(id);
        incidente.resolver(solucion.strip(), origen);
        return repositorio.save(incidente);
    }

    private Incidente buscarAbierto(Long id) {
        Incidente incidente = repositorio.findById(id).orElseThrow(() -> new NoEncontradoException(id));
        if (incidente.getEstado() == Estado.RESUELTO) {
            throw new ReglaException("El incidente " + id + " ya está resuelto");
        }
        return incidente;
    }
}
