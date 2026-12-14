package com.soportesimple.negocio;

import com.soportesimple.persistencia.ClienteRag;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;

@Service
public class AsistenteService {

    private final ClienteRag rag;

    public AsistenteService(ClienteRag rag) {
        this.rag = rag;
    }

    public String preguntar(String pregunta) {
        String respuesta;
        try {
            respuesta = rag.preguntar(pregunta);
        } catch (RestClientException e) {
            throw new AsistenteException("El asistente no está disponible. Revisa que n8n esté encendido "
                    + "y el workflow publicado.", e);
        }
        if (respuesta == null || respuesta.isBlank()) {
            throw new AsistenteException("El asistente respondió vacío.", null);
        }
        return respuesta;
    }
}
