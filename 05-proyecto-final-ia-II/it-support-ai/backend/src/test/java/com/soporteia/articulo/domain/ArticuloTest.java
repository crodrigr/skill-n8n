package com.soporteia.articulo.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

import com.soporteia.shared.domain.SolicitudInvalidaException;

class ArticuloTest {

    ContenidoArticulo contenido(String solucion) {
        return new ContenidoArticulo(" Wifi ", 1L, "problema", null, null, null, solucion, null, null);
    }

    @Test
    void creaActivoNoVerificadoConCodigoNormalizado() {
        var a = Articulo.crear("  kb-001 ", contenido("s"));
        assertThat(a.getCodigo()).isEqualTo("KB-001");
        assertThat(a.isActive()).isTrue();
        assertThat(a.isVerified()).isFalse();
        assertThat(a.getContenido().titulo()).isEqualTo("Wifi");
    }

    @Test
    void exigeSolucionYCodigo() {
        assertThatThrownBy(() -> Articulo.crear("KB", contenido(" "))).isInstanceOf(SolicitudInvalidaException.class);
        assertThatThrownBy(() -> Articulo.crear(" ", contenido("s"))).isInstanceOf(SolicitudInvalidaException.class);
    }

    @Test
    void soloActivoYVerificadoEsFuenteValida() {
        var a = Articulo.crear("KB-2", contenido("s"));
        assertThat(a.esFuenteValida()).isFalse();
        a.actualizar(contenido("s2"), true);
        assertThat(a.esFuenteValida()).isTrue();
        a.desactivar();
        assertThat(a.esFuenteValida()).isFalse();
        a.activar();
        assertThat(a.esFuenteValida()).isTrue();
    }

    @Test
    void actualizarSinVerifiedLoConserva() {
        var a = Articulo.crear("KB-3", contenido("s"));
        a.actualizar(contenido("s"), true);
        a.actualizar(contenido("s"), null);
        assertThat(a.isVerified()).isTrue();
    }
}
