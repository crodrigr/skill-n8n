# Especificación: solución del incidente y asistente (simulado)

## Objetivo
Registrar cómo se solucionó cada incidente y recorrer el flujo completo del asistente antes de implementar el módulo de IA.

## Requisitos
- El incidente guarda `solucion` (texto, máx. 5000), `solucion_origen` (MANUAL | IA) y `solucion_fuentes` (códigos de artículos).
- En un incidente ABIERTO o EN_PROCESO, el botón **Asistente IA** abre una ventana con posible causa, pasos y fuentes.
- El usuario valida la propuesta. **Sí, se solucionó**: se registra con origen IA y el incidente pasa a RESUELTO (si estaba ABIERTO, pasa antes por EN_PROCESO). **No, continúa el problema**: no se modifica nada.
- Al pasar a RESUELTO manualmente, la solución es **opcional**.
- Reabrir un incidente (RESUELTO → EN_PROCESO) descarta la solución, porque no funcionó.
- Sin artículos relacionados, el asistente lo informa y no inventa pasos.

## Simulación
`AsistenteSimulado` implementa el puerto `AsistenteIA`: busca por palabras en común entre artículos activos y verificados de la categoría. No usa modelos. La interfaz avisa de que es una demostración.

## Pendiente para la etapa de IA
- Implementar `AsistenteIA` llamando al flujo RAG de n8n.
- Persistir ConsultaIA, RespuestaIA, FuenteRespuesta y Calificacion (principios V y VII de la constitución).
- Validar al aceptar que la solución corresponde a una respuesta registrada (hoy el texto lo envía el cliente).
