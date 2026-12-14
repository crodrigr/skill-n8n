package com.soporteia.incidente.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.soporteia.categoria.application.CategoriaService;
import com.soporteia.categoria.domain.Categoria;
import com.soporteia.incidente.domain.EstadoIncidente;
import com.soporteia.incidente.domain.Incidente;
import com.soporteia.incidente.domain.IncidenteFiltro;
import com.soporteia.incidente.domain.IncidenteRepository;
import com.soporteia.incidente.domain.OrigenSolucion;
import com.soporteia.incidente.domain.Prioridad;
import com.soporteia.shared.domain.OperacionNoPermitidaException;
import com.soporteia.shared.domain.Pagina;
import com.soporteia.shared.domain.PaginaSolicitud;
import com.soporteia.shared.domain.RecursoNoEncontradoException;
import com.soporteia.shared.domain.TransicionInvalidaException;

@ExtendWith(MockitoExtension.class)
class IncidenteServiceTest {

    @Mock
    IncidenteRepository repository;
    @Mock
    CategoriaService categorias;

    @Mock
    AsistenteIA asistente;

    static final Instant AHORA = Instant.parse("2026-05-01T12:00:00Z");
    IncidenteService service;
    Categoria categoria = Categoria.reconstruir(1L, "Redes", null);

    @BeforeEach
    void setUp() {
        service = new IncidenteService(repository, categorias, () -> 7L, Clock.fixed(AHORA, ZoneOffset.UTC), asistente);
    }

    private Incidente existente(EstadoIncidente estado) {
        var i = Incidente.reconstruir(1L, "t", "d", 1L, Prioridad.ALTA, estado, 7L, AHORA, AHORA, null, null, null, 0L);
        when(repository.buscarPorId(1L)).thenReturn(Optional.of(i));
        return i;
    }

    private void guardarDevuelveElMismo() {
        when(repository.guardar(any(Incidente.class))).thenAnswer(i -> i.getArgument(0));
    }

    private void categoriaResuelta() {
        when(categorias.obtenerPorIds(List.of(1L))).thenReturn(Map.of(1L, categoria));
    }

    @Test
    void creaAbiertoConUsuarioActual() {
        when(categorias.obtener(1L)).thenReturn(categoria);
        guardarDevuelveElMismo();
        var d = service.crear(new CrearIncidenteCommand(" t ", "d", 1L, Prioridad.BAJA));
        assertThat(d.incidente().getEstado()).isEqualTo(EstadoIncidente.ABIERTO);
        assertThat(d.incidente().getCreadoPor()).isEqualTo(7L);
        assertThat(d.incidente().getTitulo()).isEqualTo("t");
        assertThat(d.categoria().getNombre()).isEqualTo("Redes");
    }

    @Test
    void crearConCategoriaInexistentePropaga404() {
        when(categorias.obtener(9L)).thenThrow(new RecursoNoEncontradoException("x"));
        assertThatThrownBy(() -> service.crear(new CrearIncidenteCommand("t", "d", 9L, Prioridad.BAJA)))
                .isInstanceOf(RecursoNoEncontradoException.class);
        verify(repository, never()).guardar(any());
    }

    @Test
    void obtenerInexistente() {
        when(repository.buscarPorId(1L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.obtener(1L)).isInstanceOf(RecursoNoEncontradoException.class);
    }

    @Test
    void listaResolviendoCategoriasEnUnaConsulta() {
        var i = Incidente.reconstruir(1L, "t", "d", 1L, Prioridad.ALTA, EstadoIncidente.ABIERTO, 7L, AHORA, AHORA,
                null, null, null, 0L);
        var sol = new PaginaSolicitud(0, 20, List.of());
        var filtro = new IncidenteFiltro(null, null, null, null, null, null);
        when(repository.buscar(filtro, sol)).thenReturn(new Pagina<>(List.of(i), 0, 20, 1, 1));
        when(categorias.obtenerPorIds(java.util.Set.of(1L))).thenReturn(Map.of(1L, categoria));
        var r = service.listar(filtro, sol);
        assertThat(r.contenido().get(0).categoria().getNombre()).isEqualTo("Redes");
    }

    @Test
    void actualizaIncidenteAbierto() {
        existente(EstadoIncidente.ABIERTO);
        when(categorias.obtener(1L)).thenReturn(categoria);
        guardarDevuelveElMismo();
        var d = service.actualizar(1L, new ActualizarIncidenteCommand("nuevo", "desc", 1L, Prioridad.CRITICA));
        assertThat(d.incidente().getTitulo()).isEqualTo("nuevo");
        assertThat(d.incidente().getPrioridad()).isEqualTo(Prioridad.CRITICA);
    }

    @Test
    void noActualizaIncidenteCerrado() {
        existente(EstadoIncidente.CERRADO);
        when(categorias.obtener(1L)).thenReturn(categoria);
        assertThatThrownBy(() -> service.actualizar(1L, new ActualizarIncidenteCommand("n", "d", 1L, Prioridad.BAJA)))
                .isInstanceOf(OperacionNoPermitidaException.class);
        verify(repository, never()).guardar(any());
    }

    @Test
    void resolverUsaElRelojInyectado() {
        existente(EstadoIncidente.EN_PROCESO);
        guardarDevuelveElMismo();
        categoriaResuelta();
        var d = service.cambiarEstado(1L, EstadoIncidente.RESUELTO, null);
        assertThat(d.incidente().getFechaResolucion()).isEqualTo(AHORA);
        assertThat(d.incidente().getFechaCierre()).isNull();
    }

    @Test
    void cerrarFijaFechaCierre() {
        existente(EstadoIncidente.RESUELTO);
        guardarDevuelveElMismo();
        categoriaResuelta();
        assertThat(service.cambiarEstado(1L, EstadoIncidente.CERRADO, null).incidente().getFechaCierre()).isEqualTo(AHORA);
    }

    @Test
    void transicionInvalidaNoPersiste() {
        existente(EstadoIncidente.ABIERTO);
        assertThatThrownBy(() -> service.cambiarEstado(1L, EstadoIncidente.RESUELTO, null))
                .isInstanceOf(TransicionInvalidaException.class);
        verify(repository, never()).guardar(any());
    }

    @Test
    void aceptarSugerenciaResuelveUnIncidenteAbierto() {
        existente(EstadoIncidente.ABIERTO);
        guardarDevuelveElMismo();
        categoriaResuelta();
        var i = service.aceptarSugerencia(1L, "Renovar IP", List.of("ART-1001")).incidente();
        assertThat(i.getEstado()).isEqualTo(EstadoIncidente.RESUELTO);
        assertThat(i.getFechaResolucion()).isEqualTo(AHORA);
        assertThat(i.getSolucion().origen()).isEqualTo(OrigenSolucion.IA);
        assertThat(i.getSolucion().fuentes()).containsExactly("ART-1001");
    }

    @Test
    void resolverConSolucionManualYReabrirLaDescarta() {
        existente(EstadoIncidente.EN_PROCESO);
        guardarDevuelveElMismo();
        categoriaResuelta();
        var i = service.cambiarEstado(1L, EstadoIncidente.RESUELTO, "Cambio de cable").incidente();
        assertThat(i.getSolucion().origen()).isEqualTo(OrigenSolucion.MANUAL);
        assertThat(service.cambiarEstado(1L, EstadoIncidente.EN_PROCESO, null).incidente().getSolucion()).isNull();
    }

    @Test
    void asistenteRechazaIncidenteResuelto() {
        existente(EstadoIncidente.RESUELTO);
        assertThatThrownBy(() -> service.sugerirSolucion(1L)).isInstanceOf(OperacionNoPermitidaException.class);
    }
}
