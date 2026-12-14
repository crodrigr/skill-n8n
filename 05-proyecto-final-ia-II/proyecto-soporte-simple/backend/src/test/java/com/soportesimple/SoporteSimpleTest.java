package com.soportesimple;

import static org.assertj.core.api.Assertions.assertThat;

import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

/** Recorre las tres capas. Un servidor local hace de n8n. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "spring.datasource.url=jdbc:h2:mem:prueba")
class SoporteSimpleTest {

    static final HttpServer N8N = n8nFalso();

    @LocalServerPort
    int puerto;

    static HttpServer n8nFalso() {
        try {
            HttpServer servidor = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
            servidor.createContext("/webhook/rag", peticion -> {
                boolean autorizado = "clave-prueba".equals(peticion.getRequestHeaders().getFirst("api-key"));
                byte[] cuerpo = "{\"response\":\"Reinicia el router\"}".getBytes(StandardCharsets.UTF_8);
                peticion.getResponseHeaders().add("Content-Type", "application/json");
                peticion.sendResponseHeaders(autorizado ? 200 : 403, cuerpo.length);
                peticion.getResponseBody().write(cuerpo);
                peticion.close();
            });
            servidor.start();
            return servidor;
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    @DynamicPropertySource
    static void propiedades(DynamicPropertyRegistry registro) {
        registro.add("n8n.url", () -> "http://127.0.0.1:" + N8N.getAddress().getPort() + "/webhook/rag");
        registro.add("n8n.api-key", () -> "clave-prueba");
    }

    @AfterAll
    static void apagar() {
        N8N.stop(0);
    }

    @Test
    void registraConsultaLaIaYResuelve() throws Exception {
        var creado = post("/api/incidentes", "{\"titulo\":\"Sin internet\",\"descripcion\":\"No carga nada\"}");
        assertThat(creado.statusCode()).isEqualTo(201);
        assertThat(creado.body()).contains("\"estado\":\"ABIERTO\"");

        var sugerencia = post("/api/incidentes/1/asistente", "{}");
        assertThat(sugerencia.body()).contains("Reinicia el router");

        var resuelto = post("/api/incidentes/1/resolver", "{\"solucion\":\"Reinicia el router\",\"origen\":\"IA\"}");
        assertThat(resuelto.body()).contains("\"estado\":\"RESUELTO\"");

        assertThat(post("/api/incidentes/1/asistente", "{}").statusCode()).isEqualTo(409);
        assertThat(post("/api/incidentes/99/asistente", "{}").statusCode()).isEqualTo(404);
        assertThat(post("/api/incidentes", "{\"titulo\":\"\"}").statusCode()).isEqualTo(400);
    }

    @Test
    void soloElFrontendPuedeLlamarDesdeElNavegador() throws Exception {
        assertThat(listarDesde("http://localhost:9192").statusCode()).isEqualTo(200);
        assertThat(listarDesde("http://otro-sitio.example").statusCode()).isEqualTo(403);
    }

    private HttpResponse<String> listarDesde(String origen) throws Exception {
        var peticion = HttpRequest.newBuilder(URI.create("http://localhost:" + puerto + "/api/incidentes"))
                .header("Origin", origen)
                .build();
        return HttpClient.newHttpClient().send(peticion, HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> post(String ruta, String json) throws Exception {
        var peticion = HttpRequest.newBuilder(URI.create("http://localhost:" + puerto + ruta))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json))
                .build();
        return HttpClient.newHttpClient().send(peticion, HttpResponse.BodyHandlers.ofString());
    }
}
