# Base de conocimiento técnica
## Soporte de infraestructura y servicios tecnológicos

**Versión:** 1.0  
**Tipo de documento:** Base de conocimiento para sistema RAG  
**Dominio:** Soporte técnico, infraestructura y servicios TI  
**Idioma:** Español  
**Uso:** Diagnóstico y resolución de incidentes tecnológicos mediante inteligencia artificial.

---

# 1. Introducción

Este documento contiene artículos técnicos relacionados con problemas frecuentes en infraestructura tecnológica, sistemas operativos, redes, servidores, bases de datos y aplicaciones empresariales.

Su propósito es servir como fuente de conocimiento para un asistente inteligente basado en la arquitectura RAG (Retrieval-Augmented Generation).

Cada artículo contiene información estructurada que permite identificar problemas, reconocer síntomas, analizar posibles causas y aplicar procedimientos de solución.

El asistente deberá utilizar exclusivamente los artículos recuperados de esta base de conocimiento para fundamentar sus recomendaciones.

# 2. Estructura de los artículos

Cada artículo utiliza los siguientes campos:

| Campo | Descripción |
|---|---|
| ID | Identificador único del artículo |
| Título | Nombre del problema técnico |
| Categoría | Área tecnológica relacionada |
| Problema | Descripción del incidente |
| Síntomas | Comportamientos observados |
| Causa | Posibles causas técnicas |
| Diagnóstico | Procedimiento para identificar el problema |
| Solución | Pasos para resolver el incidente |
| Validación | Cómo comprobar que se solucionó |
| Prevención | Recomendaciones para evitar recurrencia |
| Activo | Indica si el artículo está disponible |
| Verificado | Indica si el contenido fue revisado técnicamente |

---

# 3. Artículos de conocimiento

## ART-1001. Equipo conectado a Wi-Fi sin acceso a Internet

**ID:** 1001  
**Categoría:** Redes y conectividad  
**Activo:** true  
**Verificado:** true

### Problema

Un usuario informa que su computador está conectado correctamente a una red Wi-Fi, pero no puede acceder a páginas web ni utilizar servicios que requieren conexión a Internet.

### Síntomas

- El sistema operativo indica que está conectado a la red Wi-Fi.
- El navegador muestra errores al intentar abrir páginas.
- Las aplicaciones que requieren Internet no funcionan.
- Otros dispositivos pueden tener o no el mismo problema.

### Posibles causas

1. Problemas de conectividad con el router.
2. Configuración incorrecta de la puerta de enlace predeterminada.
3. Servidor DNS no disponible.
4. Problemas con el proveedor de Internet.
5. Configuración incorrecta del adaptador de red.
6. Reglas de firewall que bloquean las conexiones.

### Diagnóstico

**Paso 1. Verificar la configuración IP.**

En Windows ejecutar:

```bash
ipconfig /all
```

Comprobar que el equipo tenga una dirección IP válida, una puerta de enlace predeterminada y servidores DNS configurados.

**Paso 2. Probar conectividad con la puerta de enlace.**

```bash
ping 192.168.1.1
```

La dirección debe reemplazarse por la puerta de enlace real del equipo.

**Paso 3. Probar conectividad con una IP pública.**

```bash
ping 8.8.8.8
```

**Paso 4. Comprobar resolución DNS.**

```bash
nslookup google.com
```

### Solución

1. Desconectar y volver a conectar el equipo a la red Wi-Fi.
2. Reiniciar el adaptador de red.
3. Verificar que la configuración IP sea correcta.
4. Si la puerta de enlace no responde, revisar la conexión con el router.
5. Si la IP pública responde, pero los dominios no resuelven, revisar la configuración DNS.
6. Si ningún dispositivo tiene acceso a Internet, escalar el incidente al administrador de red o proveedor de Internet.

### Validación

- El equipo obtiene una configuración IP válida.
- La puerta de enlace responde.
- Existe conectividad externa.
- Los nombres de dominio se resuelven correctamente.
- El usuario puede acceder a los servicios requeridos.

### Prevención

- Mantener actualizado el firmware de los equipos de red.
- Supervisar la disponibilidad de Internet.
- Documentar las configuraciones de red.
- Implementar monitoreo de conectividad.

---

## ART-1002. No es posible resolver nombres de dominio DNS

**ID:** 1002  
**Categoría:** Redes y servicios DNS  
**Activo:** true  
**Verificado:** true

### Problema

Los usuarios pueden tener conectividad mediante direcciones IP, pero no pueden acceder a servicios utilizando nombres de dominio.

### Síntomas

- El navegador muestra errores relacionados con DNS.
- Las aplicaciones no pueden resolver nombres de servidores.
- Los comandos de ping a direcciones IP funcionan.
- Los comandos de ping a dominios fallan.
- Se presentan errores como `DNS_PROBE_FINISHED_NXDOMAIN`.

### Posibles causas

1. Servidor DNS no disponible.
2. Configuración DNS incorrecta en el equipo.
3. Registros DNS inexistentes o incorrectos.
4. Problemas de propagación o caché DNS.
5. Firewall bloqueando las consultas DNS.
6. Problemas en el servicio DNS corporativo.

### Diagnóstico

**Paso 1. Consultar la configuración DNS.**

Windows:

```bash
ipconfig /all
```

Linux:

```bash
resolvectl status
```

**Paso 2. Consultar un dominio.**

```bash
nslookup empresa.com
```

**Paso 3. Consultar utilizando un servidor DNS específico.**

```bash
nslookup empresa.com 8.8.8.8
```

**Paso 4. Verificar la resolución mediante DNS.**

```bash
dig empresa.com
```

### Solución

1. Confirmar que el equipo tenga configurado un servidor DNS válido.
2. Verificar la disponibilidad del servidor DNS corporativo.
3. Revisar los registros DNS del dominio afectado.
4. Limpiar la caché DNS local cuando corresponda.

Windows:

```bash
ipconfig /flushdns
```

Linux con systemd-resolved:

```bash
sudo resolvectl flush-caches
```

5. Si el problema afecta a varios usuarios, revisar el servidor DNS centralizado.
6. Escalar al administrador de infraestructura si el servicio DNS continúa sin responder.

### Validación

- Los dominios se resuelven correctamente.
- Los servidores responden a las consultas DNS.
- Las aplicaciones pueden conectarse utilizando nombres de dominio.

### Prevención

- Monitorear la disponibilidad de los servidores DNS.
- Mantener respaldos de las zonas DNS.
- Documentar los registros de infraestructura.
- Configurar servidores DNS redundantes cuando la arquitectura lo permita.

---

## ART-1003. No es posible conectarse a un servidor

**ID:** 1003  
**Categoría:** Infraestructura y servidores  
**Activo:** true  
**Verificado:** true

### Problema

Un usuario o aplicación intenta conectarse a un servidor, pero la conexión falla o termina agotando el tiempo de espera.

### Síntomas

- Error de conexión rechazada.
- Tiempo de espera agotado.
- No es posible acceder al servidor mediante SSH.
- Las aplicaciones no pueden consumir los servicios alojados.
- El servidor no responde a las solicitudes.

### Posibles causas

1. Servidor apagado o fuera de servicio.
2. Servicio de aplicación detenido.
3. Puerto de comunicación cerrado.
4. Firewall bloqueando las conexiones.
5. Problemas de enrutamiento.
6. Dirección IP incorrecta.
7. Saturación de recursos del servidor.

### Diagnóstico

**Paso 1. Verificar conectividad IP.**

```bash
ping 192.168.1.100
```

**Paso 2. Verificar disponibilidad del puerto.**

```bash
nc -zv 192.168.1.100 8080
```

**Paso 3. Revisar el servicio en Linux.**

```bash
sudo systemctl status nombre-servicio
```

**Paso 4. Revisar los puertos abiertos.**

```bash
sudo ss -tulnp
```

**Paso 5. Revisar los registros del servicio.**

```bash
sudo journalctl -u nombre-servicio -n 100
```

### Solución

1. Confirmar que el servidor esté encendido y accesible.
2. Verificar el estado del servicio afectado.
3. Si está detenido, identificar la causa antes de reiniciarlo.
4. Comprobar que la aplicación esté escuchando en el puerto esperado.
5. Revisar las reglas de firewall.
6. Verificar que las rutas de red permitan la comunicación.
7. Reiniciar el servicio únicamente cuando se haya evaluado el impacto.

### Validación

- El servidor responde.
- El puerto requerido está disponible.
- El servicio se encuentra activo.
- La aplicación cliente puede establecer comunicación.

### Prevención

- Implementar monitoreo de servidores.
- Configurar alertas de disponibilidad.
- Revisar periódicamente el uso de CPU y memoria.
- Mantener procedimientos de recuperación documentados.

---

## ART-1004. Error de autenticación en una aplicación empresarial

**ID:** 1004  
**Categoría:** Aplicaciones y seguridad  
**Activo:** true  
**Verificado:** true

### Problema

Un usuario no puede ingresar a una aplicación empresarial utilizando sus credenciales habituales.

### Síntomas

- La aplicación muestra usuario o contraseña incorrectos.
- El inicio de sesión devuelve HTTP 401.
- La sesión expira inesperadamente.
- El usuario es redirigido continuamente al formulario de inicio de sesión.
- La aplicación muestra errores relacionados con tokens de autenticación.

### Posibles causas

1. Usuario o contraseña incorrectos.
2. Cuenta bloqueada o deshabilitada.
3. Contraseña expirada.
4. Token JWT inválido o expirado.
5. Desincronización horaria entre servicios.
6. Problemas de comunicación con el servidor de autenticación.
7. Configuración incorrecta de seguridad.

### Diagnóstico

**Paso 1. Verificar las credenciales.**

Confirmar que el usuario esté utilizando las credenciales correctas.

**Paso 2. Revisar el estado de la cuenta.**

Consultar en el sistema de administración si la cuenta está activa o bloqueada.

**Paso 3. Analizar el código HTTP.**

- HTTP 401: falta de autenticación válida.
- HTTP 403: solicitud autenticada, pero sin autorización suficiente.

**Paso 4. Revisar los registros de autenticación.**

Consultar los logs del servicio para identificar errores de validación de credenciales o tokens.

**Paso 5. Revisar la vigencia del JWT.**

Verificar las fechas de emisión y expiración del token, así como la configuración del emisor y destinatario.

### Solución

1. Confirmar las credenciales del usuario.
2. Desbloquear la cuenta mediante el procedimiento autorizado, si corresponde.
3. Restablecer la contraseña cuando sea necesario.
4. Solicitar un nuevo token si el anterior expiró.
5. Verificar la sincronización horaria de los servidores.
6. Revisar la configuración del servicio de autenticación.
7. No deshabilitar los mecanismos de seguridad como solución temporal.

### Validación

- El usuario puede autenticarse.
- El sistema genera un token válido.
- Los servicios autorizados permiten el acceso.
- Los recursos restringidos continúan protegidos.

### Prevención

- Implementar políticas de contraseñas seguras.
- Mantener sincronizados los relojes de los servidores.
- Monitorear los errores de autenticación.
- Implementar mecanismos de renovación de tokens.
- Mantener registros de auditoría.

---

## ART-1005. Aplicación empresarial no inicia

**ID:** 1005  
**Categoría:** Aplicaciones empresariales  
**Activo:** true  
**Verificado:** true

### Problema

Una aplicación empresarial no inicia correctamente o se cierra inmediatamente después de ejecutarse.

### Síntomas

- La aplicación no abre.
- Aparece un mensaje de error al iniciar.
- La aplicación se cierra inesperadamente.
- El servicio asociado no inicia.
- Se presentan excepciones en los logs.

### Posibles causas

1. Archivos de configuración incorrectos.
2. Dependencias faltantes.
3. Problemas de permisos.
4. Puerto utilizado por otro proceso.
5. Falta de memoria.
6. Problemas de conexión con la base de datos.
7. Versión incompatible del entorno de ejecución.

### Diagnóstico

**Paso 1. Consultar los logs de la aplicación.**

Identificar la primera excepción relevante y el momento en que ocurre.

**Paso 2. Verificar el estado del servicio.**

```bash
sudo systemctl status aplicacion
```

**Paso 3. Verificar el puerto.**

```bash
sudo ss -tulnp
```

**Paso 4. Revisar los recursos del sistema.**

```bash
free -h
df -h
```

**Paso 5. Verificar las dependencias y configuraciones.**

Comprobar variables de entorno, archivos de configuración y versiones requeridas.

### Solución

1. Identificar el error principal en los registros.
2. Corregir las configuraciones incorrectas.
3. Liberar o reasignar el puerto cuando exista un conflicto.
4. Verificar los permisos de ejecución.
5. Confirmar que las dependencias estén instaladas.
6. Verificar la disponibilidad de los servicios externos.
7. Iniciar nuevamente la aplicación y comprobar sus logs.

### Validación

- La aplicación inicia correctamente.
- El servicio permanece activo.
- Los endpoints o funciones principales responden.
- No aparecen excepciones críticas durante el inicio.

### Prevención

- Validar configuraciones antes de desplegar.
- Mantener un proceso controlado de despliegue.
- Centralizar los registros de aplicación.
- Realizar pruebas de funcionamiento después de cada actualización.

---

## ART-1006. Problemas de conexión con una base de datos

**ID:** 1006  
**Categoría:** Bases de datos  
**Activo:** true  
**Verificado:** true

### Problema

Una aplicación no puede establecer conexión con la base de datos o presenta errores al ejecutar consultas.

### Síntomas

- Error de conexión rechazada.
- Tiempo de espera agotado.
- Error de autenticación.
- La aplicación presenta errores HTTP 500.
- Las consultas no se ejecutan.
- Se presentan errores de conexiones agotadas.

### Posibles causas

1. Servicio de base de datos detenido.
2. Host o puerto incorrectos.
3. Credenciales inválidas.
4. Firewall bloqueando la conexión.
5. Base de datos inexistente.
6. Límite de conexiones alcanzado.
7. Problemas de configuración del pool de conexiones.

### Diagnóstico

**Paso 1. Verificar el servicio.**

Para PostgreSQL:

```bash
sudo systemctl status postgresql
```

**Paso 2. Verificar conectividad al puerto.**

```bash
nc -zv 192.168.1.100 5432
```

**Paso 3. Probar conexión con PostgreSQL.**

```bash
psql -h 192.168.1.100 -p 5432 -U usuario -d nombre_bd
```

**Paso 4. Revisar los registros de la aplicación.**

Buscar excepciones relacionadas con conexión, autenticación y timeout.

**Paso 5. Revisar conexiones activas.**

En PostgreSQL:

```sql
SELECT count(*) FROM pg_stat_activity;
```

### Solución

1. Confirmar que el servicio de base de datos esté activo.
2. Verificar el host, puerto y nombre de la base de datos.
3. Comprobar las credenciales.
4. Revisar las reglas de acceso y firewall.
5. Verificar que el usuario tenga los permisos necesarios.
6. Revisar el límite de conexiones y el pool de la aplicación.
7. Si existe saturación, identificar las conexiones que consumen recursos antes de modificar los límites.

### Validación

- La aplicación establece conexión con la base de datos.
- Las consultas se ejecutan correctamente.
- No se presentan errores de autenticación o timeout.
- La aplicación recupera su funcionamiento normal.

### Prevención

- Monitorear conexiones activas.
- Configurar adecuadamente el pool de conexiones.
- Mantener respaldos de las bases de datos.
- Supervisar el consumo de recursos.
- No almacenar credenciales directamente en el código fuente.

---

## ART-1007. Equipo de cómputo presenta lentitud

**ID:** 1007  
**Categoría:** Sistemas operativos y rendimiento  
**Activo:** true  
**Verificado:** true

### Problema

Un usuario informa que su computador presenta un rendimiento inferior al habitual, dificultando la ejecución de aplicaciones y tareas cotidianas.

### Síntomas

- El sistema operativo tarda en iniciar.
- Las aplicaciones demoran en abrir.
- El equipo se congela temporalmente.
- El uso de CPU permanece elevado.
- La memoria RAM presenta alta utilización.
- El disco presenta actividad constante.

### Posibles causas

1. Consumo elevado de CPU.
2. Memoria RAM insuficiente.
3. Disco con poco espacio disponible.
4. Procesos en segundo plano.
5. Aplicaciones innecesarias al inicio.
6. Problemas de almacenamiento.
7. Malware o software no autorizado.

### Diagnóstico

**Paso 1. Revisar el uso de CPU y memoria.**

En Linux:

```bash
top
```

**Paso 2. Revisar el almacenamiento.**

```bash
df -h
```

**Paso 3. Revisar la memoria disponible.**

```bash
free -h
```

**Paso 4. Identificar procesos que consumen recursos.**

Ordenar los procesos por consumo de CPU y memoria.

**Paso 5. Revisar los registros del sistema.**

Buscar errores relacionados con memoria, almacenamiento y procesos.

### Solución

1. Identificar los procesos que consumen recursos excesivos.
2. Cerrar aplicaciones innecesarias.
3. Liberar espacio de almacenamiento de forma segura.
4. Revisar los programas que se ejecutan al iniciar el sistema.
5. Analizar el equipo con herramientas de seguridad autorizadas.
6. Si existe un problema físico de almacenamiento o memoria, solicitar revisión técnica.

### Validación

- El consumo de CPU y memoria se encuentra dentro de niveles normales para la carga de trabajo.
- Las aplicaciones responden adecuadamente.
- El sistema inicia correctamente.
- El usuario confirma la recuperación del rendimiento.

### Prevención

- Mantener actualizado el sistema operativo.
- Supervisar los recursos del equipo.
- Evitar instalar aplicaciones no autorizadas.
- Realizar mantenimiento preventivo.
- Mantener espacio libre suficiente en el almacenamiento.

---

## ART-1008. No es posible acceder a una carpeta compartida

**ID:** 1008  
**Categoría:** Redes y almacenamiento  
**Activo:** true  
**Verificado:** true

### Problema

Un usuario intenta ingresar a una carpeta compartida de la organización, pero recibe un mensaje de acceso denegado o no puede localizar el recurso.

### Síntomas

- El recurso compartido no aparece.
- Windows muestra un mensaje de acceso denegado.
- Se solicita autenticación repetidamente.
- La ruta de red no está disponible.
- Otros usuarios pueden o no acceder al recurso.

### Posibles causas

1. Permisos insuficientes.
2. Servidor de archivos no disponible.
3. Ruta de red incorrecta.
4. Problemas de autenticación.
5. Configuración incorrecta de SMB.
6. Firewall bloqueando la comunicación.
7. Problemas de conectividad.

### Diagnóstico

**Paso 1. Verificar la ruta de red.**

```text
\\servidor\carpeta
```

**Paso 2. Comprobar conectividad con el servidor.**

```bash
ping servidor
```

**Paso 3. Verificar la disponibilidad del puerto SMB.**

```bash
nc -zv servidor 445
```

**Paso 4. Revisar los permisos.**

Comprobar los permisos del recurso compartido y los permisos del sistema de archivos.

**Paso 5. Verificar la autenticación.**

Confirmar que el usuario utiliza una cuenta autorizada.

### Solución

1. Confirmar que la ruta de red sea correcta.
2. Verificar que el servidor esté disponible.
3. Solicitar al administrador la revisión de permisos.
4. Confirmar que el usuario pertenezca al grupo autorizado.
5. Revisar el servicio SMB y las reglas de firewall.
6. Volver a establecer la conexión con las credenciales correspondientes.

### Validación

- El usuario puede acceder a la carpeta.
- Los permisos de lectura y escritura corresponden a su perfil.
- Los demás recursos compartidos continúan funcionando.

### Prevención

- Administrar permisos mediante grupos.
- Revisar periódicamente los accesos.
- Mantener documentación de carpetas compartidas.
- Realizar respaldos de la información.

---

## ART-1009. Servicio web responde con error HTTP 500

**ID:** 1009  
**Categoría:** Aplicaciones web y backend  
**Activo:** true  
**Verificado:** true

### Problema

Un usuario intenta acceder a una aplicación web y recibe un error HTTP 500 (Internal Server Error).

### Síntomas

- La aplicación muestra un mensaje de error interno.
- Algunas operaciones funcionan y otras fallan.
- Las solicitudes HTTP devuelven código 500.
- Se presentan excepciones en el backend.
- Los usuarios no pueden completar determinadas operaciones.

### Posibles causas

1. Excepciones no controladas en el backend.
2. Errores de conexión con la base de datos.
3. Configuración incorrecta de variables de entorno.
4. Dependencias o servicios externos no disponibles.
5. Errores en consultas SQL.
6. Problemas de memoria.
7. Errores en el despliegue.

### Diagnóstico

**Paso 1. Reproducir el error.**

Identificar el endpoint, los parámetros y las condiciones que generan el problema.

**Paso 2. Revisar los logs del backend.**

Buscar el stack trace y la primera excepción relevante.

**Paso 3. Verificar las dependencias.**

Comprobar la conexión con bases de datos y otros servicios.

**Paso 4. Revisar la configuración.**

Comprobar variables de entorno, propiedades y perfiles de ejecución.

**Paso 5. Analizar la respuesta HTTP.**

Verificar el endpoint, método HTTP y momento en que ocurre el error.

### Solución

1. Identificar la excepción que provoca el error.
2. Revisar la lógica del endpoint afectado.
3. Corregir consultas o validaciones incorrectas.
4. Verificar las conexiones a servicios externos.
5. Corregir las configuraciones necesarias.
6. Implementar manejo adecuado de excepciones.
7. Ejecutar pruebas antes de desplegar la corrección.

### Validación

- El endpoint responde con el código HTTP esperado.
- Las operaciones se completan correctamente.
- No aparecen excepciones inesperadas.
- Los usuarios pueden utilizar la funcionalidad afectada.

### Prevención

- Implementar manejo centralizado de excepciones.
- Mantener pruebas automatizadas.
- Monitorear los errores HTTP.
- Centralizar los logs.
- Validar los despliegues en ambientes de prueba.

---

## ART-1010. Servicio Docker no inicia correctamente

**ID:** 1010  
**Categoría:** Contenedores e infraestructura  
**Activo:** true  
**Verificado:** true

### Problema

Un contenedor Docker no inicia, se reinicia continuamente o termina inmediatamente después de su ejecución.

### Síntomas

- El contenedor aparece con estado Exited.
- El contenedor presenta estado Restarting.
- La aplicación no responde.
- Docker Compose muestra errores al iniciar los servicios.
- Los logs presentan excepciones.

### Posibles causas

1. Variables de entorno faltantes.
2. Error en el comando de inicio.
3. Puerto ocupado.
4. Problemas de conexión con dependencias.
5. Volúmenes mal configurados.
6. Imagen incompatible.
7. Falta de memoria o almacenamiento.

### Diagnóstico

**Paso 1. Consultar los contenedores.**

```bash
docker ps -a
```

**Paso 2. Revisar los logs.**

```bash
docker logs nombre-contenedor
```

**Paso 3. Inspeccionar el contenedor.**

```bash
docker inspect nombre-contenedor
```

**Paso 4. Revisar los servicios de Compose.**

```bash
docker compose ps
```

**Paso 5. Revisar los logs de Compose.**

```bash
docker compose logs --tail=100
```

### Solución

1. Identificar la causa mediante los logs.
2. Verificar las variables de entorno.
3. Comprobar que los puertos requeridos estén disponibles.
4. Revisar las rutas de los volúmenes.
5. Confirmar que las dependencias estén disponibles.
6. Corregir el archivo Docker Compose o la configuración de la aplicación.
7. Recrear el contenedor cuando sea necesario.

```bash
docker compose up -d
```

### Validación

- El contenedor permanece en estado Up.
- Los servicios responden correctamente.
- La aplicación puede comunicarse con sus dependencias.
- Los logs no muestran errores críticos.

### Prevención

- Mantener archivos Compose versionados.
- Utilizar variables de entorno.
- Configurar health checks.
- Mantener imágenes actualizadas y controladas.
- Supervisar los recursos de los contenedores.

---

# 4. Reglas de utilización de la base de conocimiento

El asistente RAG debe respetar las siguientes reglas:

1. Utilizar únicamente artículos activos y verificados.
2. No inventar comandos, configuraciones o procedimientos.
3. No presentar una posible causa como un diagnóstico confirmado.
4. Solicitar información adicional cuando los síntomas sean insuficientes.
5. Explicar los procedimientos de forma ordenada.
6. Indicar cuándo un problema requiere intervención del administrador de infraestructura.
7. Identificar los artículos utilizados como fuentes de la respuesta.
8. Si no encuentra información suficientemente relacionada, indicar que no existen resultados suficientes en la base de conocimiento.

# 5. Ejemplo de consulta al asistente RAG

**Incidente reportado:**

> Mi computador está conectado al Wi-Fi, pero no puedo navegar por Internet. Puedo acceder a otros equipos de la red, pero no abrir páginas web.

**Artículos que podrían recuperarse:**

- ART-1001: Equipo conectado a Wi-Fi sin acceso a Internet.
- ART-1002: No es posible resolver nombres de dominio DNS.

**Respuesta esperada del asistente:**

El problema podría estar relacionado con la configuración DNS o con la conectividad hacia Internet.

Se recomienda realizar las siguientes verificaciones:

1. Ejecutar `ipconfig /all` para revisar la configuración de red.
2. Ejecutar `ping 8.8.8.8` para comprobar conectividad mediante IP.
3. Ejecutar `nslookup google.com` para comprobar la resolución DNS.

Si la conexión mediante IP funciona, pero la resolución de nombres falla, se debe revisar el servidor DNS configurado.

**Fuentes utilizadas:**
- ART-1001.
- ART-1002.

**Importante:** El asistente debe presentar estas acciones como verificaciones, no como una confirmación anticipada de la causa del incidente.

---

# 6. Preparación para la indexación en Qdrant

Cada artículo representa inicialmente un punto vectorial.

La información textual que se utilizará para generar el embedding será una combinación de:

- Título.
- Categoría.
- Problema.
- Síntomas.
- Causas.
- Diagnóstico.
- Solución.
- Validación.
- Prevención.

Los metadatos se almacenarán en el payload de Qdrant.

Ejemplo conceptual:

```json
{
  "id": 1001,
  "vector": [],
  "payload": {
    "articulo_id": 1001,
    "titulo": "Equipo conectado a Wi-Fi sin acceso a Internet",
    "categoria": "Redes y conectividad",
    "activo": true,
    "verificado": true
  }
}
```

El vector será generado mediante el modelo de embeddings configurado en OpenRouter. El ejemplo utiliza una dimensión de 1536, que deberá coincidir con la configuración de la colección Qdrant.

---

# 7. Objetivo de aprendizaje

Con esta base de conocimiento se desarrollarán los siguientes ejercicios:

1. Comprender cómo se estructura una fuente de conocimiento para RAG.
2. Procesar artículos mediante n8n.
3. Generar embeddings con OpenRouter.
4. Almacenar vectores y metadatos en Qdrant.
5. Realizar búsquedas semánticas.
6. Recuperar artículos relevantes.
7. Construir contexto para un modelo LLM.
8. Generar respuestas fundamentadas en fuentes.
9. Evaluar la calidad de las respuestas.
10. Integrar posteriormente el asistente con Spring Boot.

**Fin del documento.**