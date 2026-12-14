package com.soporteia.articulo.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.soporteia.articulo.domain.Articulo;
import com.soporteia.articulo.domain.ArticuloRepository;
import com.soporteia.articulo.domain.ContenidoArticulo;
import com.soporteia.categoria.application.CategoriaService;
import com.soporteia.categoria.domain.Categoria;
import com.soporteia.shared.domain.ConflictoException;
import com.soporteia.shared.domain.RecursoNoEncontradoException;

@ExtendWith(MockitoExtension.class)
class ArticuloServiceTest {

    @Mock
    ArticuloRepository repository;
    @Mock
    CategoriaService categorias;
    @InjectMocks
    ArticuloService service;

    Categoria categoria = Categoria.reconstruir(1L, "Redes", null);

    ContenidoArticulo contenido(String titulo) {
        return new ContenidoArticulo(titulo, 1L, "p", null, null, null, "s", null, null);
    }

    private Articulo existente(boolean active) {
        var a = Articulo.reconstruir(1L, "KB-1", contenido("t"), active, false, null, null, 0L);
        when(repository.buscarPorId(1L)).thenReturn(Optional.of(a));
        return a;
    }

    private void categoriaResuelta() {
        when(categorias.obtenerPorIds(List.of(1L))).thenReturn(Map.of(1L, categoria));
    }

    @Test
    void creaNormalizandoCodigo() {
        when(repository.existePorCodigo("KB-001")).thenReturn(false);
        when(categorias.obtener(1L)).thenReturn(categoria);
        when(repository.guardar(any(Articulo.class))).thenAnswer(i -> i.getArgument(0));
        var d = service.crear(new CrearArticuloCommand("  kb-001 ", contenido("T")));
        assertThat(d.articulo().getCodigo()).isEqualTo("KB-001");
        assertThat(d.articulo().isActive()).isTrue();
        assertThat(d.articulo().isVerified()).isFalse();
    }

    @Test
    void rechazaCodigoDuplicado() {
        when(repository.existePorCodigo("KB-001")).thenReturn(true);
        assertThatThrownBy(() -> service.crear(new CrearArticuloCommand("kb-001", contenido("T"))))
                .isInstanceOf(ConflictoException.class);
        verify(repository, never()).guardar(any());
    }

    @Test
    void rechazaCategoriaInexistente() {
        when(categorias.obtener(1L)).thenThrow(new RecursoNoEncontradoException("x"));
        assertThatThrownBy(() -> service.crear(new CrearArticuloCommand("KB-2", contenido("T"))))
                .isInstanceOf(RecursoNoEncontradoException.class);
    }

    @Test
    void obtenerPorCodigoNormaliza() {
        var a = Articulo.reconstruir(1L, "KB-9", contenido("t"), true, false, null, null, 0L);
        when(repository.buscarPorCodigo("KB-9")).thenReturn(Optional.of(a));
        categoriaResuelta();
        assertThat(service.obtenerPorCodigo(" kb-9 ").articulo().getCodigo()).isEqualTo("KB-9");
    }

    @Test
    void obtenerPorCodigoInexistente() {
        when(repository.buscarPorCodigo("X")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.obtenerPorCodigo("x")).isInstanceOf(RecursoNoEncontradoException.class);
    }

    @Test
    void actualizaYMarcaVerificado() {
        existente(true);
        when(categorias.obtener(1L)).thenReturn(categoria);
        when(repository.guardar(any(Articulo.class))).thenAnswer(i -> i.getArgument(0));
        var d = service.actualizar(1L, new ActualizarArticuloCommand(contenido("Nuevo"), true));
        assertThat(d.articulo().getContenido().titulo()).isEqualTo("Nuevo");
        assertThat(d.articulo().isVerified()).isTrue();
    }

    @Test
    void desactivar() {
        existente(true);
        categoriaResuelta();
        when(repository.guardar(any(Articulo.class))).thenAnswer(i -> i.getArgument(0));
        assertThat(service.desactivar(1L).articulo().isActive()).isFalse();
    }

    @Test
    void desactivarEsIdempotente() {
        existente(false);
        categoriaResuelta();
        assertThat(service.desactivar(1L).articulo().isActive()).isFalse();
        verify(repository, never()).guardar(any());
    }

    @Test
    void activar() {
        existente(false);
        categoriaResuelta();
        when(repository.guardar(any(Articulo.class))).thenAnswer(i -> i.getArgument(0));
        assertThat(service.activar(1L).articulo().isActive()).isTrue();
    }
}
