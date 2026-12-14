package com.soporteia.categoria.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.soporteia.categoria.domain.Categoria;
import com.soporteia.categoria.domain.CategoriaRepository;
import com.soporteia.categoria.domain.CategoriaUsoPort;
import com.soporteia.shared.domain.ConflictoException;
import com.soporteia.shared.domain.RecursoNoEncontradoException;
import com.soporteia.shared.domain.SolicitudInvalidaException;

@ExtendWith(MockitoExtension.class)
class CategoriaServiceTest {

    @Mock
    CategoriaRepository repository;
    @Mock
    CategoriaUsoPort uso;
    @InjectMocks
    CategoriaService service;

    @Test
    void creaCategoria() {
        when(repository.existePorNombre("Redes")).thenReturn(false);
        when(repository.guardar(any(Categoria.class))).thenAnswer(i -> i.getArgument(0));
        assertThat(service.crear(new CategoriaCommand("  Redes ", "desc")).getNombre()).isEqualTo("Redes");
    }

    @Test
    void rechazaNombreDuplicadoAlCrear() {
        when(repository.existePorNombre("Redes")).thenReturn(true);
        assertThatThrownBy(() -> service.crear(new CategoriaCommand("Redes", null)))
                .isInstanceOf(ConflictoException.class);
        verify(repository, never()).guardar(any());
    }

    @Test
    void rechazaNombreVacioPorInvarianteDeDominio() {
        assertThatThrownBy(() -> service.crear(new CategoriaCommand(" ", null)))
                .isInstanceOf(SolicitudInvalidaException.class);
    }

    @Test
    void obtenerInexistenteLanza404() {
        when(repository.buscarPorId(9L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.obtener(9L)).isInstanceOf(RecursoNoEncontradoException.class);
    }

    @Test
    void actualizaCategoria() {
        var c = Categoria.reconstruir(1L, "Vieja", null);
        when(repository.buscarPorId(1L)).thenReturn(Optional.of(c));
        when(repository.existePorNombreExcluyendo("Nueva", 1L)).thenReturn(false);
        when(repository.guardar(c)).thenReturn(c);
        assertThat(service.actualizar(1L, new CategoriaCommand("Nueva", "d")).getNombre()).isEqualTo("Nueva");
    }

    @Test
    void rechazaNombreDuplicadoAlActualizar() {
        when(repository.buscarPorId(1L)).thenReturn(Optional.of(Categoria.reconstruir(1L, "A", null)));
        when(repository.existePorNombreExcluyendo("B", 1L)).thenReturn(true);
        assertThatThrownBy(() -> service.actualizar(1L, new CategoriaCommand("B", null)))
                .isInstanceOf(ConflictoException.class);
        verify(repository, never()).guardar(any());
    }

    @Test
    void eliminaCategoriaLibre() {
        when(repository.buscarPorId(1L)).thenReturn(Optional.of(Categoria.reconstruir(1L, "A", null)));
        when(uso.estaEnUso(1L)).thenReturn(false);
        service.eliminar(1L);
        verify(repository).eliminar(1L);
    }

    @Test
    void noEliminaCategoriaEnUso() {
        when(repository.buscarPorId(1L)).thenReturn(Optional.of(Categoria.reconstruir(1L, "A", null)));
        when(uso.estaEnUso(1L)).thenReturn(true);
        assertThatThrownBy(() -> service.eliminar(1L)).isInstanceOf(ConflictoException.class);
        verify(repository, never()).eliminar(any());
    }
}
