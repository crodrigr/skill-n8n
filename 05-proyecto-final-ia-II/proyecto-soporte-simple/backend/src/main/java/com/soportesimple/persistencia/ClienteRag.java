package com.soportesimple.persistencia;

import java.net.http.HttpClient;
import java.time.Duration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/** Acceso al conocimiento externo: el flujo RAG publicado en n8n. */
@Component
public class ClienteRag {

    private record Pregunta(String pregunta) {}
    private record Respuesta(String response) {}

    private final RestClient http;
    private final String apiKey;

    public ClienteRag(@Value("${n8n.url}") String url, @Value("${n8n.api-key}") String apiKey) {
        HttpClient cliente = HttpClient.newBuilder()
                .version(HttpClient.Version.HTTP_1_1)
                .connectTimeout(Duration.ofSeconds(5))
                .build();
        JdkClientHttpRequestFactory fabrica = new JdkClientHttpRequestFactory(cliente);
        fabrica.setReadTimeout(Duration.ofSeconds(120)); // un modelo en CPU tarda
        this.http = RestClient.builder().baseUrl(url).requestFactory(fabrica).build();
        this.apiKey = apiKey;
    }

    /** Equivale al curl: cabecera api-key, Basic Auth y el JSON {"pregunta": "..."}. */
    public String preguntar(String pregunta) {
        Respuesta respuesta = http.post()
                .header("api-key", apiKey)
                .headers(h -> h.setBasicAuth("api-key", apiKey))
                .contentType(MediaType.APPLICATION_JSON)
                .body(new Pregunta(pregunta))
                .retrieve()
                .body(Respuesta.class);
        return respuesta == null ? null : respuesta.response();
    }
}
