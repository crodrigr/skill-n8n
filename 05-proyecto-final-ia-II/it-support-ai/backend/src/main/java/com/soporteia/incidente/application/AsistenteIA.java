package com.soporteia.incidente.application;

import com.soporteia.incidente.domain.Incidente;

/** Puerto del asistente inteligente. Hoy es simulado; después lo implementará el flujo RAG. */
public interface AsistenteIA {

    SugerenciaSolucion sugerir(Incidente incidente);
}
