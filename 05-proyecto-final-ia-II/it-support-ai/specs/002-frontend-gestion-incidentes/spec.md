# Especificación de Feature: Frontend de gestión de incidentes y artículos técnicos (MVP)

**Feature Branch**: `002-frontend-gestion-incidentes`

**Created**: 2026-11-24

**Status**: Draft

**Input**: User description: "Frontend de gestión de incidentes y artículos técnicos (MVP). Interfaz web en el directorio frontend/ que consume únicamente la API REST del backend existente para gestionar categorías, incidentes y artículos técnicos, con filtros, paginación, cambio de estado, manejo claro de errores, validación en formularios, diseño responsive y accesible."

## Escenarios de usuario y pruebas *(obligatorio)*

### Historia 1 - Gestionar incidentes (Prioridad: P1)

Un técnico de soporte necesita registrar, buscar y dar seguimiento a incidentes tecnológicos desde el navegador: ver el listado paginado, filtrarlo, abrir el detalle, crear y editar incidentes y avanzar su estado.

**Por qué esta prioridad**: es el flujo diario del equipo de soporte y el principal valor de la plataforma.

**Prueba independiente**: con el backend en ejecución y al menos una categoría, se puede crear un incidente, encontrarlo con filtros, editarlo y llevarlo de ABIERTO a CERRADO, sin necesidad de las otras pantallas.

**Escenarios de aceptación**:

1. **Dado** que existen incidentes, **cuando** el usuario abre el listado, **entonces** ve los incidentes por páginas con título, categoría, prioridad, estado y fecha de creación, y puede cambiar de página y el tamaño de página.
2. **Dado** el listado, **cuando** el usuario aplica filtros por estado, prioridad, categoría, texto del título y rango de fechas (solos o combinados), **entonces** solo se muestran los incidentes que cumplen todos los criterios y el total refleja el filtro; al limpiar los filtros vuelve el listado completo.
3. **Dado** el formulario de nuevo incidente, **cuando** el usuario completa título, descripción, categoría y prioridad y lo envía, **entonces** el incidente se crea en estado ABIERTO, se muestra su detalle y aparece una confirmación.
4. **Dado** el detalle de un incidente, **cuando** el usuario consulta las acciones de estado, **entonces** solo se le ofrecen las transiciones permitidas (ABIERTO→EN_PROCESO o CERRADO; EN_PROCESO→RESUELTO; RESUELTO→CERRADO o EN_PROCESO) y, al ejecutar una, el estado y las fechas de resolución/cierre se actualizan en pantalla.
5. **Dado** un incidente CERRADO, **cuando** el usuario abre su detalle, **entonces** no se ofrece edición ni cambio de estado y se indica que está cerrado.
6. **Dado** un incidente existente no cerrado, **cuando** el usuario edita título, descripción, categoría o prioridad y guarda, **entonces** el detalle muestra los datos actualizados.

---

### Historia 2 - Gestionar artículos técnicos (Prioridad: P2)

Un responsable de la base de conocimiento necesita mantener los artículos técnicos: consultarlos, filtrarlos, crearlos, editarlos, activarlos o desactivarlos y marcarlos como verificados.

**Por qué esta prioridad**: alimenta la base de conocimiento que usarán etapas posteriores y depende de que existan categorías, pero es independiente de los incidentes.

**Prueba independiente**: se puede crear un artículo, filtrarlo por estado activo/verificado, desactivarlo y reactivarlo sin usar las pantallas de incidentes.

**Escenarios de aceptación**:

1. **Dado** que existen artículos, **cuando** el usuario abre el listado, **entonces** ve código, título, categoría y los indicadores activo y verificado, con paginación.
2. **Dado** el listado, **cuando** filtra por categoría, activo, verificado y texto (título o código), **entonces** ve solo los artículos que cumplen los criterios combinados.
3. **Dado** el formulario de nuevo artículo, **cuando** completa código, título, categoría, problema y solución (y opcionalmente síntomas, causas, diagnóstico, validación y prevención), **entonces** el artículo se crea activo y no verificado.
4. **Dado** un código ya existente, **cuando** el usuario intenta crear el artículo, **entonces** ve un mensaje claro de que el código está duplicado y conserva lo escrito.
5. **Dado** el detalle de un artículo, **cuando** el usuario lo activa o desactiva, **entonces** el indicador cambia de inmediato y repetir la acción no produce error.
6. **Dado** un artículo existente, **cuando** el usuario lo edita (el código no es editable) y marca o desmarca "verificado", **entonces** los cambios se guardan y se reflejan en el detalle.

---

### Historia 3 - Gestionar categorías (Prioridad: P3)

Un administrador necesita mantener el catálogo de categorías que clasifica incidentes y artículos.

**Por qué esta prioridad**: es un catálogo de apoyo; el sistema incluye categorías iniciales, por lo que las otras historias ya pueden usarse sin ella.

**Prueba independiente**: se puede crear, renombrar y eliminar una categoría nueva sin uso desde esta pantalla.

**Escenarios de aceptación**:

1. **Dado** el listado de categorías, **cuando** el usuario lo abre, **entonces** ve nombre y descripción de cada una.
2. **Dado** el formulario, **cuando** crea o edita una categoría con nombre válido, **entonces** la lista refleja el cambio.
3. **Dado** un nombre ya existente, **cuando** el usuario intenta guardarlo, **entonces** ve un mensaje claro de duplicado.
4. **Dado** una categoría sin uso, **cuando** el usuario la elimina y confirma, **entonces** desaparece de la lista.
5. **Dado** una categoría usada por incidentes o artículos, **cuando** intenta eliminarla, **entonces** ve un mensaje que explica que está en uso y la categoría permanece.

---

### Historia 4 - Navegación y experiencia general (Prioridad: P2)

Cualquier usuario necesita moverse entre las secciones, entender qué ocurre (cargando, vacío, error) y usar la aplicación desde un computador o un celular, con teclado o ratón.

**Por qué esta prioridad**: sin una navegación y retroalimentación coherentes las demás historias no son usables.

**Prueba independiente**: se puede recorrer toda la navegación con solo el teclado y verificar los estados de carga, vacío y error en cualquier listado.

**Escenarios de aceptación**:

1. **Dado** cualquier pantalla, **cuando** el usuario usa el menú principal, **entonces** llega a Incidentes, Artículos y Categorías, y la sección actual queda indicada.
2. **Dado** una consulta en curso, **cuando** aún no hay respuesta, **entonces** se muestra un indicador de carga y las acciones que dependen de ella quedan deshabilitadas.
3. **Dado** un listado sin resultados, **cuando** se muestra, **entonces** aparece un mensaje de "sin resultados" distinto de un error.
4. **Dado** que el servidor no responde, **cuando** el usuario realiza una acción, **entonces** ve un mensaje de que no se pudo conectar y puede reintentar sin perder lo escrito.
5. **Dado** una pantalla de ancho reducido (celular), **cuando** el usuario la usa, **entonces** el contenido es legible y operable sin desplazamiento horizontal de la página.

---

### Casos límite

- La API responde un error de validación con detalle por campo: cada mensaje se muestra junto al campo correspondiente y se enfoca el primero.
- La API responde un conflicto (duplicado, transición inválida, categoría en uso, edición simultánea): se muestra el mensaje de la API y la vista se actualiza con el estado vigente si aplica.
- La API responde "no encontrado" al abrir un detalle (p. ej. recurso eliminado): se muestra un mensaje claro y un enlace para volver al listado.
- Error inesperado del servidor: se muestra un mensaje genérico sin datos técnicos internos.
- Doble envío de un formulario: el segundo envío se evita mientras el primero está en curso.
- Rango de fechas con "desde" posterior a "hasta": se informa antes de consultar.
- Texto de búsqueda con caracteres especiales (%, _, comillas, etiquetas HTML): se trata como texto literal y nunca se interpreta como contenido de la página.
- Páginas fuera de rango o filtros que dejan la página actual vacía: se vuelve a la primera página.
- Contenido largo (descripciones, soluciones): se muestra completo en el detalle y recortado en los listados.

## Requisitos *(obligatorio)*

### Requisitos funcionales

**Generales**

- **FR-001**: La aplicación MUST ofrecer navegación principal a las secciones Incidentes, Artículos y Categorías, indicando la sección activa.
- **FR-002**: La aplicación MUST obtener y modificar todos los datos exclusivamente a través de la API REST del backend de la plataforma, sin comunicarse directamente con n8n, Qdrant, OpenRouter ni ningún otro servicio.
- **FR-003**: La dirección base de la API MUST estar definida en un único lugar de configuración, modificable sin cambiar el resto del código.
- **FR-004**: La aplicación MUST mostrar estados de carga, de lista vacía y de error en todas las consultas.
- **FR-005**: La aplicación MUST mostrar los errores devueltos por la API con su mensaje; los errores por campo MUST aparecer junto al campo; los errores de conexión MUST distinguirse de los errores de negocio.
- **FR-006**: Los formularios MUST validar en el cliente los campos obligatorios y las longitudes máximas (antes de enviar) con mensajes comprensibles, sin sustituir la validación del servidor.
- **FR-007**: Toda acción destructiva (eliminar) MUST pedir confirmación explícita.
- **FR-008**: Toda acción que modifique datos MUST dar confirmación de éxito visible.
- **FR-009**: Todo texto proveniente de la API MUST mostrarse como texto, nunca como contenido interpretable de la página.

**Incidentes**

- **FR-010**: El usuario MUST poder listar incidentes con paginación (página y tamaño) y orden por fecha de creación (más recientes primero por defecto).
- **FR-011**: El usuario MUST poder filtrar incidentes por estado, prioridad, categoría, texto del título y rango de fechas de creación, de forma combinable, y limpiar los filtros.
- **FR-012**: El usuario MUST poder crear un incidente indicando título (máx. 200 caracteres), descripción, categoría y prioridad (BAJA, MEDIA, ALTA, CRITICA).
- **FR-013**: El usuario MUST poder ver el detalle de un incidente con todos sus datos: categoría, prioridad, estado, creador y fechas de creación, actualización, resolución y cierre.
- **FR-014**: El usuario MUST poder editar título, descripción, categoría y prioridad de un incidente que no esté CERRADO.
- **FR-015**: El usuario MUST poder cambiar el estado de un incidente; la interfaz MUST ofrecer solo las transiciones permitidas por las reglas del negocio y MUST NOT ofrecer ninguna para incidentes CERRADOS.

**Artículos técnicos**

- **FR-016**: El usuario MUST poder listar artículos con paginación y filtrarlos por categoría, activo, verificado y texto (título o código), de forma combinable.
- **FR-017**: El usuario MUST poder crear un artículo con código (máx. 50 caracteres), título (máx. 200), categoría, problema y solución obligatorios, y síntomas, causas, diagnóstico, validación y prevención opcionales.
- **FR-018**: El usuario MUST poder ver el detalle completo de un artículo, incluidos los indicadores activo y verificado.
- **FR-019**: El usuario MUST poder editar un artículo (excepto su código) y marcar o desmarcar su verificación.
- **FR-020**: El usuario MUST poder activar y desactivar un artículo, con el resultado visible de inmediato.

**Categorías**

- **FR-021**: El usuario MUST poder listar, crear (nombre obligatorio, máx. 100; descripción opcional, máx. 500), editar y eliminar categorías.
- **FR-022**: Al eliminar una categoría en uso, la aplicación MUST informar el motivo y conservar la categoría.

**Calidad de experiencia**

- **FR-023**: Todas las pantallas MUST ser operables solo con teclado, con foco visible y orden de tabulación lógico.
- **FR-024**: Todos los campos de formulario MUST tener etiqueta asociada, y los cambios de estado, errores y confirmaciones MUST comunicarse también a tecnologías de asistencia.
- **FR-025**: La interfaz MUST cumplir contraste suficiente de texto y no transmitir información únicamente por color (p. ej. estados y prioridades llevan texto).
- **FR-026**: La interfaz MUST adaptarse a anchos desde 360 px hasta pantallas de escritorio sin desplazamiento horizontal de la página.

### Entidades clave

- **Categoría**: clasificación de incidentes y artículos; nombre único y descripción opcional.
- **Incidente**: problema reportado; título, descripción, categoría, prioridad, estado, creador y fechas de seguimiento (creación, actualización, resolución, cierre).
- **Artículo técnico**: conocimiento documentado; código único, título, categoría, contenido (problema, síntomas, causas, diagnóstico, solución, validación, prevención) e indicadores activo y verificado.
- **Error de la API**: respuesta de error con estado, mensaje, ruta y, en validaciones, lista de errores por campo.

## Criterios de éxito *(obligatorio)*

### Resultados medibles

- **SC-001**: Un usuario nuevo registra un incidente completo en menos de 1 minuto sin ayuda.
- **SC-002**: Un usuario encuentra un incidente específico aplicando filtros en menos de 30 segundos.
- **SC-003**: El 100 % de las operaciones de las tres secciones descritas se realizan desde la interfaz sin herramientas externas.
- **SC-004**: El 100 % de los errores de validación y de negocio de la API se muestran con un mensaje comprensible; ninguna pantalla queda en blanco ni congelada ante un error.
- **SC-005**: Las acciones habituales muestran su resultado en menos de 2 segundos con el servicio en condiciones normales.
- **SC-006**: Todas las funciones se completan usando solo el teclado.
- **SC-007**: Las pantallas principales se usan sin desplazamiento horizontal desde 360 px de ancho, y una revisión automática de accesibilidad no reporta incumplimientos críticos.
- **SC-008**: Ningún dato ni acción de la interfaz depende de servicios distintos al backend de la plataforma.

## Supuestos

- La interfaz se entrega como archivos estáticos en el directorio `frontend/`, construida con HTML, CSS y JavaScript sin frameworks de aplicación de una sola página, conforme al principio I de la constitución del proyecto.
- El backend descrito en la especificación 001 está disponible y es el contrato de datos; no se modifican sus reglas. Solo se admite el ajuste mínimo para permitir las peticiones del frontend durante el desarrollo.
- No hay autenticación ni usuarios en esta etapa: la interfaz es de acceso abierto y no muestra gestión de usuarios (el creador del incidente se muestra como dato informativo).
- La interfaz está en español.
- Navegadores objetivo: versiones actuales de Chrome, Firefox, Edge y Safari.
- Los usuarios tienen conexión estable a la red donde corre el backend.
- Quedan fuera de esta etapa: dashboard analítico, asistente RAG, historial de consultas, calificaciones, internacionalización y modo sin conexión.
- Los datos se leen siempre del servidor; la interfaz no guarda copias persistentes de los datos.
