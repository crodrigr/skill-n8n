package com.soporteia.incidente.infrastructure;

import java.text.Normalizer;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Component;

import com.soporteia.articulo.domain.Articulo;
import com.soporteia.articulo.domain.ArticuloFiltro;
import com.soporteia.articulo.domain.ArticuloRepository;
import com.soporteia.incidente.application.AsistenteIA;
import com.soporteia.incidente.application.SugerenciaSolucion;
import com.soporteia.incidente.domain.Incidente;
import com.soporteia.shared.domain.PaginaSolicitud;

/**
 * Asistente SIMULADO: no usa IA. Elige, por palabras en común, artículos activos y verificados de la
 * misma categoría y presenta la solución del mejor. Se sustituirá por el flujo RAG.
 */
@Component
class AsistenteSimulado implements AsistenteIA {

    private static final Set<String> IGNORADAS = Set.of("para", "pero", "como", "cuando", "desde", "esta", "este",
            "tiene", "tengo", "usuario", "equipo", "reportado", "area");

    private final ArticuloRepository articulos;

    AsistenteSimulado(ArticuloRepository articulos) {
        this.articulos = articulos;
    }

    @Override
    public SugerenciaSolucion sugerir(Incidente incidente) {
        var palabras = palabras(incidente.getTitulo() + " " + incidente.getDescripcion());
        var filtro = new ArticuloFiltro(incidente.getCategoriaId(), true, true, null);
        var candidatos = articulos.buscar(filtro, new PaginaSolicitud(0, 100, List.of())).contenido().stream()
                .filter(a -> coincidencias(a, palabras) > 0)
                .sorted(Comparator.comparingLong((Articulo a) -> coincidencias(a, palabras)).reversed())
                .limit(3).toList();
        if (candidatos.isEmpty()) {
            return SugerenciaSolucion.sinResultados();
        }
        var mejor = candidatos.get(0).getContenido();
        String causa = mejor.causas() == null || mejor.causas().isBlank() ? mejor.problema() : mejor.causas();
        return new SugerenciaSolucion(true, causa, pasos(mejor.solucion()), candidatos.stream()
                .map(a -> new SugerenciaSolucion.Fuente(a.getCodigo(), a.getContenido().titulo())).toList());
    }

    private static long coincidencias(Articulo a, Set<String> palabras) {
        var c = a.getContenido();
        var delArticulo = palabras(c.titulo() + " " + c.problema() + " " + c.sintomas());
        return palabras.stream().filter(delArticulo::contains).count();
    }

    private static Set<String> palabras(String texto) {
        String plano = Normalizer.normalize(texto.toLowerCase(Locale.ROOT), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "");
        return Arrays.stream(plano.split("[^a-z0-9]+"))
                .filter(p -> p.length() > 3 && !IGNORADAS.contains(p))
                .collect(Collectors.toSet());
    }

    /** Divide por líneas, frases o numeración y quita los marcadores de lista. */
    static List<String> pasos(String solucion) {
        return Arrays.stream(solucion.split("\\R|(?<=[.;])\\s+(?=\\p{Lu}|\\d+[.)])"))
                .map(p -> p.replaceFirst("^\\s*(\\d+[.)]|[-*•])\\s*", "").trim())
                .filter(p -> !p.isEmpty() && !p.matches("\\d+[.)]?"))
                .toList();
    }
}
