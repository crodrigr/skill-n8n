-- =============================================================================
-- import.sql - Datos de ejemplo (sinteticos y reproducibles)
--
--   * 24 articulos tecnicos de conocimiento (6 por categoria): 23 activos, 18 verificados,
--     17 activos y verificados (los unicos que podran usarse como fuente de IA)
--   * 1000 incidentes, TODOS en estado RESUELTO, con fechas coherentes
--
-- Uso (despues de que la aplicacion haya creado el esquema con Flyway):
--
--   docker exec -i soporte-postgres psql -U soporte -d soporte_ia -v ON_ERROR_STOP=1 \
--       < backend/db/import.sql
--
-- o con un psql local:  psql "postgresql://soporte@localhost:5453/soporte_ia" -f backend/db/import.sql
--
-- Caracteristicas
--   * Determinista: no usa random(); todo se calcula de forma aritmetica a partir
--     del numero de incidente (1..1000), asi que los calculos se pueden reproducir.
--     Las fechas son relativas al dia en que se ejecuta el script.
--   * Idempotente: si el articulo KB-IMP-001 ya existe, no inserta nada.
--   * Transaccional: o se carga todo o no se carga nada.
--   * No borra ni modifica datos existentes. Los articulos importados llevan el
--     prefijo de codigo KB-IMP-; para quitar todo lo importado, ver el final.
--
-- Distribucion (por construccion)
--   * Categorias: ~250 incidentes por categoria (246-252; 1000 no es multiplo de las 24 plantillas)
--   * Prioridad:  300 BAJA, 400 MEDIA, 220 ALTA, 80 CRITICA
--   * Creacion:   repartida en los ultimos ~12 meses (de 12 a 371 dias atras), 08:00-17:59;
--                 el volumen mensual no es uniforme (aprox. 24 a 93 incidentes por mes)
--   * Resolucion: creacion + (CRITICA 1-7 h, ALTA 4-47 h, MEDIA 1-4 dias, BAJA 2-9 dias)
--   * Estado:     RESUELTO (fecha_resolucion = fecha_actualizacion, fecha_cierre NULL)
-- =============================================================================

BEGIN;

DO $import$
BEGIN
    IF EXISTS (SELECT 1 FROM articulo_conocimiento WHERE codigo = 'KB-IMP-001') THEN
        RAISE NOTICE 'import.sql ya se aplico (existe KB-IMP-001): no se inserta nada.';
        RETURN;
    END IF;

    -- Categorias base (por si la migracion de semillas no se aplico)
    INSERT INTO categoria (nombre, descripcion) VALUES
        ('Software',      'Fallas de sistemas operativos y programas instalados'),
        ('Hardware',      'Fallas de equipos, perifericos y componentes fisicos'),
        ('Conectividad',  'Problemas de red, internet, VPN y Wi-Fi'),
        ('Aplicaciones',  'Errores en aplicaciones y servicios corporativos')
    ON CONFLICT (nombre) DO NOTHING;

    -- ------------------------------------------------------------------ Articulos
    INSERT INTO articulo_conocimiento
        (codigo, titulo, categoria_id, problema, sintomas, causas, diagnostico, solucion, validacion, prevencion,
         active, verified, fecha_creacion, fecha_actualizacion)
    SELECT v.codigo, v.titulo, c.id, v.problema, v.sintomas, v.causas, v.diagnostico, v.solucion, v.validacion,
           v.prevencion, v.active, v.verified,
           now() - make_interval(days => 400 - v.n * 5), now() - make_interval(days => 400 - v.n * 5)
    FROM (VALUES
    -- ===== Software =====
    (1, 'KB-IMP-001', 'Software', 'Aplicacion se cierra sola al abrirla tras una actualizacion de Windows',
     'Una aplicacion de escritorio se cierra de inmediato o muestra un error al iniciarse despues de actualizar el sistema operativo.',
     'La ventana se cierra sin mensaje; aparece "ha dejado de funcionar"; el visor de eventos registra un error de modulo.',
     'Componentes del programa incompatibles con la nueva version del sistema o bibliotecas de runtime danadas.',
     'Revisar el Visor de eventos (Aplicacion) y confirmar el modulo que falla; probar en modo compatibilidad.',
     '1) Reparar la aplicacion desde Configuracion > Aplicaciones. 2) Reinstalar el runtime requerido (.NET / Visual C++). 3) Si persiste, ejecutar en modo compatibilidad o revertir la actualizacion.',
     'La aplicacion abre y permanece estable durante 10 minutos de uso normal.',
     'Probar las actualizaciones en un equipo piloto antes de desplegarlas.', true, true),
    (2, 'KB-IMP-002', 'Software', 'Equipo lento por alto uso de disco y memoria',
     'El equipo tarda varios minutos en iniciar y las aplicaciones responden con retraso.',
     'Disco al 100 % en el Administrador de tareas; ventiladores constantes; congelamientos al abrir programas.',
     'Demasiados programas en el inicio, indexacion en curso, actualizaciones pendientes o poco espacio libre.',
     'Abrir el Administrador de tareas y ordenar por Disco y Memoria; revisar el espacio libre y la salud del disco.',
     '1) Deshabilitar programas innecesarios del inicio. 2) Liberar espacio con la limpieza de disco. 3) Completar las actualizaciones pendientes y reiniciar. 4) Si el disco es mecanico, valorar cambiarlo por SSD.',
     'El uso de disco baja del 30 % en reposo y el inicio tarda menos de 2 minutos.',
     'Mantener al menos 15 % de espacio libre y revisar los programas de inicio cada trimestre.', true, true),
    (3, 'KB-IMP-003', 'Software', 'Office muestra "producto sin licencia" o funciones deshabilitadas',
     'Word, Excel u Outlook se abren en modo de funcionalidad reducida con un aviso de licencia.',
     'Barra roja o amarilla con "Producto sin licencia"; no se puede editar documentos.',
     'La cuenta perdio la asignacion de licencia o el token de activacion expiro.',
     'Verificar en el portal de administracion que la cuenta tenga licencia asignada y comprobar la hora del equipo.',
     '1) Cerrar sesion en Office y volver a iniciar con la cuenta corporativa. 2) Si no se corrige, borrar las credenciales en el Administrador de credenciales. 3) Reasignar la licencia desde el portal si falta.',
     'El aviso desaparece y se pueden editar documentos.',
     'Auditar mensualmente las licencias asignadas a usuarios activos.', true, true),
    (4, 'KB-IMP-004', 'Software', 'Pantalla azul (BSOD) despues de instalar un controlador',
     'El equipo se reinicia con pantalla azul tras instalar o actualizar un controlador de dispositivo.',
     'Mensajes como DRIVER_IRQL_NOT_LESS_OR_EQUAL; reinicios en bucle.',
     'Controlador incompatible o corrupto.',
     'Iniciar en modo seguro y revisar el archivo de volcado para identificar el controlador implicado.',
     '1) Arrancar en modo seguro. 2) Desinstalar o revertir el controlador desde el Administrador de dispositivos. 3) Instalar la version certificada por el fabricante.',
     'El equipo inicia con normalidad y no se repite el error en 24 horas.',
     'Instalar solo controladores firmados y desde el sitio del fabricante.', true, true),
    (5, 'KB-IMP-005', 'Software', 'El antivirus bloquea una aplicacion legitima',
     'Una herramienta de trabajo no abre o es puesta en cuarentena por el antivirus.',
     'Alerta de amenaza sobre un ejecutable conocido; el archivo desaparece de su carpeta.',
     'Falso positivo por firma heuristica o por falta de firma digital del programa.',
     'Revisar el registro del antivirus y comprobar el hash del archivo en una fuente confiable.',
     '1) Restaurar el archivo desde la cuarentena. 2) Agregar una exclusion por ruta o hash aprobada por Seguridad. 3) Reportar el falso positivo al proveedor.',
     'La aplicacion abre sin alertas tras reiniciar el servicio del antivirus.',
     'Mantener un procedimiento de exclusiones aprobado y documentado.', true, true),
    (6, 'KB-IMP-006', 'Software', 'No se puede instalar un programa por permisos insuficientes',
     'El instalador pide credenciales de administrador o termina con error de acceso denegado.',
     'Aviso de UAC; error 1925 o "se requieren privilegios de administrador".',
     'El usuario no pertenece al grupo de administradores y la politica restringe instalaciones.',
     'Confirmar el grupo del usuario y si el software esta en el catalogo aprobado.',
     '1) Verificar que el software este aprobado. 2) Solicitar la instalacion remota por el equipo de TI o usar el portal de software. 3) Si es necesario, otorgar elevacion temporal con registro.',
     'El programa queda instalado y se abre correctamente.',
     'Publicar el catalogo de software aprobado en el portal de autoservicio.', true, false),
    -- ===== Hardware =====
    (7, 'KB-IMP-007', 'Hardware', 'La impresora no imprime o los trabajos quedan atascados en la cola',
     'Los documentos enviados a imprimir no salen y permanecen en la cola con estado de error.',
     'Cola con trabajos "en espera"; luz de error en la impresora; mensaje "sin conexion".',
     'Servicio de cola detenido, controlador danado o impresora desconectada de la red.',
     'Comprobar el estado de la impresora, hacer ping a su IP y revisar la cola de impresion.',
     '1) Cancelar los trabajos y reiniciar el servicio "Cola de impresion". 2) Reiniciar la impresora y verificar su IP. 3) Reinstalar el controlador si persiste.',
     'Una pagina de prueba se imprime correctamente.',
     'Asignar IP fija a las impresoras y mantener los controladores actualizados.', true, true),
    (8, 'KB-IMP-008', 'Hardware', 'Monitor sin senal o con parpadeo',
     'El monitor muestra "sin senal", pantalla negra o parpadea de forma intermitente.',
     'Pantalla negra con el equipo encendido; lineas o parpadeos; cambios de resolucion.',
     'Cable flojo o danado, entrada incorrecta o controlador de video defectuoso.',
     'Probar con otro cable, otro puerto y otro monitor para aislar la falla.',
     '1) Reconectar o cambiar el cable de video. 2) Seleccionar la entrada correcta. 3) Actualizar el controlador de video. 4) Sustituir el monitor si la falla sigue.',
     'La imagen es estable durante 30 minutos.',
     'Usar cables certificados y evitar tensiones en los conectores.', true, true),
    (9, 'KB-IMP-009', 'Hardware', 'El equipo no enciende',
     'Al pulsar el boton de encendido no hay luces ni sonido o el equipo se apaga enseguida.',
     'Sin luces; ventiladores que giran un instante; pitidos de la placa.',
     'Fuente de poder o cargador defectuoso, bateria agotada o falla en la memoria RAM.',
     'Probar otro cable o cargador, retirar perifericos y escuchar los codigos de pitidos.',
     '1) Verificar la toma y cambiar el cable o cargador. 2) Desconectar perifericos y mantener pulsado el boton 30 s. 3) Reasentar la RAM. 4) Escalar a reparacion si no enciende.',
     'El equipo enciende y llega al escritorio.',
     'Revisar cargadores y regletas en los mantenimientos preventivos.', true, true),
    (10, 'KB-IMP-010', 'Hardware', 'Teclado o mouse no responde',
     'El teclado o el mouse dejan de funcionar o responden de forma errática.',
     'El cursor no se mueve; teclas que no escriben; desconexiones intermitentes.',
     'Baterias agotadas, receptor USB suelto o controlador inactivo.',
     'Probar el dispositivo en otro puerto o equipo; revisar las baterias.',
     '1) Cambiar las baterias o cargar el dispositivo. 2) Reconectar el receptor en otro puerto USB. 3) Reinstalar el controlador HID. 4) Reemplazar el dispositivo si la falla continua.',
     'El dispositivo responde sin retrasos.',
     'Mantener baterias de repuesto y limpiar los dispositivos periodicamente.', true, true),
    (11, 'KB-IMP-011', 'Hardware', 'La bateria del portatil se descarga muy rapido',
     'La autonomia del portatil es mucho menor que la habitual.',
     'La bateria dura menos de una hora; el porcentaje cae de golpe; el equipo se apaga con carga.',
     'Desgaste de celdas, procesos en segundo plano o brillo y energia mal configurados.',
     'Generar el informe de bateria del sistema y revisar la capacidad actual frente a la de diseno.',
     '1) Ajustar el plan de energia y el brillo. 2) Cerrar procesos que consumen mucho. 3) Si la capacidad es inferior al 60 %, solicitar el cambio de bateria.',
     'La autonomia vuelve a ser de al menos 4 horas de uso normal.',
     'Evitar descargas totales y temperaturas altas.', true, false),
    (12, 'KB-IMP-012', 'Hardware', 'Disco duro con ruidos o errores de lectura',
     'El equipo emite chasquidos, archivos no se abren o aparecen errores de lectura.',
     'Ruidos del disco; archivos corruptos; avisos SMART.',
     'Desgaste mecanico o sectores danados.',
     'Revisar el estado SMART y ejecutar una verificacion del disco.',
     '1) Respaldar de inmediato la informacion. 2) Ejecutar la verificacion de errores. 3) Reemplazar el disco y restaurar el sistema desde la imagen corporativa.',
     'El nuevo disco no reporta errores SMART.',
     'Monitorear SMART y mantener respaldos automaticos.', true, false),
    -- ===== Conectividad =====
    (13, 'KB-IMP-013', 'Conectividad', 'Sin acceso a internet en la oficina',
     'Los equipos de una zona no pueden navegar ni acceder a servicios externos.',
     'Navegador sin carga; icono de red con advertencia; ping al exterior falla.',
     'Falla del enlace del proveedor, del router de borde o del switch de la zona.',
     'Verificar si el problema es general; hacer ping a la puerta de enlace y a 8.8.8.8; revisar luces del router.',
     '1) Reiniciar el router o switch afectado. 2) Comprobar cables y puertos. 3) Si el enlace del proveedor esta caido, abrir un reporte con el ISP y activar el enlace de respaldo.',
     'Se navega con normalidad y el ping al exterior responde.',
     'Contar con enlace de respaldo y monitoreo del enlace principal.', true, true),
    (14, 'KB-IMP-014', 'Conectividad', 'Wi-Fi lento o con desconexiones frecuentes',
     'La red inalambrica cae o va muy lenta en ciertas zonas.',
     'Senal baja; videollamadas cortadas; desconexiones al moverse.',
     'Interferencia, saturacion del punto de acceso o cobertura insuficiente.',
     'Medir la senal y el canal con una herramienta de analisis; revisar la cantidad de clientes por AP.',
     '1) Cambiar el canal del punto de acceso. 2) Preferir la banda de 5 GHz. 3) Reubicar o agregar puntos de acceso. 4) Actualizar el firmware.',
     'Velocidad estable y sin desconexiones durante una hora.',
     'Realizar estudio de cobertura al reorganizar espacios.', true, true),
    (15, 'KB-IMP-015', 'Conectividad', 'La VPN no conecta',
     'El cliente VPN no logra establecer el tunel o se desconecta pronto.',
     'Error de autenticacion; tiempo de espera agotado; conexion que cae a los minutos.',
     'Credenciales vencidas, bloqueo del puerto por la red local o cliente desactualizado.',
     'Probar desde otra red, revisar caducidad de la contrasena y los registros del concentrador.',
     '1) Restablecer la contrasena si esta vencida. 2) Actualizar el cliente VPN. 3) Probar otro protocolo o puerto permitido. 4) Verificar el segundo factor.',
     'El tunel se establece y se accede a los recursos internos.',
     'Avisar la caducidad de contrasenas con anticipacion.', true, true),
    (16, 'KB-IMP-016', 'Conectividad', 'No se resuelven nombres DNS; las paginas no cargan',
     'Se puede hacer ping por IP pero no por nombre y los sitios no abren.',
     'Mensaje "no se puede encontrar el servidor"; nslookup falla.',
     'Servidor DNS caido o configurado de forma incorrecta en el equipo.',
     'Ejecutar nslookup contra el DNS configurado y contra uno alternativo.',
     '1) Limpiar la cache DNS (ipconfig /flushdns). 2) Verificar los DNS asignados por DHCP. 3) Reiniciar el servicio DNS o apuntar al servidor secundario.',
     'Los nombres se resuelven y las paginas cargan.',
     'Mantener al menos dos servidores DNS y monitorearlos.', true, true),
    (17, 'KB-IMP-017', 'Conectividad', 'Sin acceso a la carpeta compartida de red',
     'Un usuario no puede abrir una unidad o carpeta compartida.',
     'Mensaje "acceso denegado" o "no se encuentra la ruta de red".',
     'Permisos insuficientes, unidad desconectada o servidor de archivos no disponible.',
     'Probar la ruta UNC, revisar los grupos del usuario y el estado del servidor.',
     '1) Reconectar la unidad con las credenciales correctas. 2) Revisar la pertenencia a grupos y ajustar permisos con aprobacion del responsable. 3) Verificar la disponibilidad del servidor.',
     'La carpeta abre y se pueden guardar archivos.',
     'Gestionar permisos por grupos y revisarlos cada semestre.', true, true),
    (18, 'KB-IMP-018', 'Conectividad', 'Telefonia IP sin tono o con eco',
     'Los telefonos IP no registran o las llamadas tienen eco y cortes.',
     'Telefono sin registro; audio entrecortado; llamadas que no se establecen.',
     'VLAN de voz mal configurada, falta de calidad de servicio o fallo del PoE.',
     'Revisar el registro en la central, la VLAN del puerto y los paquetes perdidos.',
     '1) Verificar la VLAN de voz y el PoE en el puerto. 2) Reiniciar el telefono. 3) Priorizar el trafico de voz con QoS.',
     'El telefono registra y la llamada de prueba es clara.',
     'Documentar la VLAN de voz y aplicar QoS de forma estandar.', true, false),
    -- ===== Aplicaciones =====
    (19, 'KB-IMP-019', 'Aplicaciones', 'Error 500 en el sistema de facturacion',
     'Al emitir una factura el sistema responde con error interno del servidor.',
     'Pantalla "Error 500"; la factura no se genera; procesos que quedan pendientes.',
     'Falla en el servicio de aplicacion, base de datos saturada o certificado vencido.',
     'Revisar los registros de la aplicacion, el uso de la base de datos y la vigencia del certificado.',
     '1) Reiniciar el servicio de la aplicacion. 2) Liberar conexiones bloqueadas en la base de datos. 3) Renovar el certificado si esta vencido. 4) Reintentar las facturas pendientes.',
     'Se emiten facturas sin errores y la cola queda vacia.',
     'Monitorear certificados y conexiones de base de datos.', true, true),
    (20, 'KB-IMP-020', 'Aplicaciones', 'El correo corporativo no envia ni recibe',
     'Outlook no sincroniza o los mensajes quedan en la bandeja de salida.',
     'Estado "desconectado"; mensajes en salida; errores de autenticacion.',
     'Perfil danado, contrasena cambiada o buzon lleno.',
     'Probar el acceso por web y revisar el tamano del buzon y el estado del servicio.',
     '1) Verificar el acceso por el webmail. 2) Actualizar las credenciales guardadas. 3) Crear un perfil nuevo de Outlook. 4) Liberar espacio o ampliar la cuota.',
     'Se envian y reciben mensajes de prueba.',
     'Alertar a los usuarios cuando el buzon supere el 90 %.', true, true),
    (21, 'KB-IMP-021', 'Aplicaciones', 'La sesion del portal interno expira constantemente',
     'El usuario debe volver a iniciar sesion cada pocos minutos en el portal.',
     'Redireccion repetida al login; perdida de datos no guardados.',
     'Cookies bloqueadas, hora desincronizada o balanceador sin afinidad de sesion.',
     'Probar en otro navegador, revisar la hora del equipo y la configuracion de sesion.',
     '1) Permitir las cookies del dominio del portal. 2) Sincronizar la hora. 3) Borrar la cache y cookies. 4) Escalar al equipo de plataforma si afecta a varios usuarios.',
     'La sesion se mantiene durante la jornada.',
     'Documentar la politica de duracion de sesion.', true, true),
    (22, 'KB-IMP-022', 'Aplicaciones', 'El reporte de ventas no carga o agota el tiempo de espera',
     'El reporte tarda demasiado y termina con un error de tiempo de espera.',
     'Indicador de carga infinito; mensaje de timeout; reporte vacio.',
     'Rango de fechas muy amplio o consulta sin indices sobre tablas grandes.',
     'Probar con un rango menor y revisar el tiempo de la consulta.',
     '1) Reducir el rango de fechas o usar filtros. 2) Programar el reporte fuera de horario. 3) Solicitar al equipo de datos la optimizacion de la consulta.',
     'El reporte carga en menos de 30 segundos.',
     'Programar reportes pesados y revisar indices periodicamente.', true, false),
    (23, 'KB-IMP-023', 'Aplicaciones', 'No se pueden adjuntar archivos grandes en el sistema documental',
     'La carga de archivos grandes falla o se queda a medias.',
     'Barra de progreso detenida; error de tamano maximo excedido.',
     'Limite de tamano de carga o tiempo de espera del proxy.',
     'Probar con un archivo pequeno y revisar el limite configurado.',
     '1) Comprimir el archivo o dividirlo. 2) Usar el enlace de carga para archivos grandes. 3) Solicitar la ampliacion del limite con la debida aprobacion.',
     'El archivo se carga y se puede descargar integro.',
     'Informar los limites de tamano a los usuarios.', false, true),
    (24, 'KB-IMP-024', 'Aplicaciones', 'Videollamada sin audio o sin camara',
     'En una reunion no se escucha o no se ve a un participante.',
     'Microfono en silencio; camara negra; "dispositivo no encontrado".',
     'Permisos del navegador, dispositivo mal seleccionado o controlador desactualizado.',
     'Revisar la configuracion de dispositivos de la aplicacion y los permisos del sistema.',
     '1) Permitir el acceso al microfono y la camara. 2) Seleccionar el dispositivo correcto en la aplicacion. 3) Cerrar otras aplicaciones que usen la camara. 4) Actualizar el controlador.',
     'El audio y el video funcionan en una llamada de prueba.',
     'Realizar una prueba de dispositivos antes de reuniones importantes.', true, false)
    ) AS v(n, codigo, categoria, titulo, problema, sintomas, causas, diagnostico, solucion, validacion, prevencion, active, verified)
    JOIN categoria c ON c.nombre = v.categoria;

    -- ---------------------------------------------------------------- Incidentes
    INSERT INTO incidente
        (titulo, descripcion, categoria_id, prioridad, estado, creado_por,
         fecha_creacion, fecha_actualizacion, fecha_resolucion, fecha_cierre)
    SELECT p.titulo || ' - ' || g.area,
           p.descripcion || ' Reportado por el area de ' || g.area || '.',
           c.id, g.prioridad, 'RESUELTO', 1,
           g.creado, g.resuelto, g.resuelto, NULL
    FROM (
        SELECT n,
               ((n - 1) % 24) + 1 AS idx,
               (ARRAY['Contabilidad','Ventas','Recursos Humanos','Soporte','Logistica','Direccion','Compras','Operaciones'])[(n * 7) % 8 + 1] AS area,
               prioridad,
               creado,
               creado + CASE prioridad
                            WHEN 'CRITICA' THEN make_interval(hours => 1  + (n * 13) % 7,  mins => (n * 23) % 60)
                            WHEN 'ALTA'    THEN make_interval(hours => 4  + (n * 29) % 44, mins => (n * 23) % 60)
                            WHEN 'MEDIA'   THEN make_interval(hours => 24 + (n * 41) % 96, mins => (n * 23) % 60)
                            ELSE                make_interval(hours => 48 + (n * 53) % 192, mins => (n * 23) % 60)
                        END AS resuelto
        FROM (
            SELECT n,
                   CASE WHEN (n * 37) % 100 < 30 THEN 'BAJA'
                        WHEN (n * 37) % 100 < 70 THEN 'MEDIA'
                        WHEN (n * 37) % 100 < 92 THEN 'ALTA'
                        ELSE 'CRITICA' END AS prioridad,
                   date_trunc('day', now()) - make_interval(days => 12 + (n * 7919) % 360)
                       + make_interval(hours => 8 + (n * 31) % 10, mins => (n * 17) % 60) AS creado
            FROM generate_series(1, 1000) AS n
        ) base
    ) g
    JOIN (VALUES
        (1,  'Software',     'Aplicacion se cierra al abrirla',          'Tras la ultima actualizacion de Windows la aplicacion se cierra de inmediato al abrirla.'),
        (2,  'Software',     'Equipo muy lento',                         'El equipo tarda mucho en iniciar y las aplicaciones responden con retraso; el disco esta al 100 %.'),
        (3,  'Software',     'Office sin licencia',                      'Word y Excel muestran "producto sin licencia" y no permiten editar documentos.'),
        (4,  'Software',     'Pantalla azul tras instalar controlador',  'El equipo se reinicia con pantalla azul despues de instalar un controlador.'),
        (5,  'Software',     'Antivirus bloquea aplicacion',             'El antivirus puso en cuarentena una herramienta de trabajo legitima.'),
        (6,  'Software',     'No se puede instalar programa',            'El instalador solicita permisos de administrador y termina con acceso denegado.'),
        (7,  'Hardware',     'Impresora no imprime',                     'Los trabajos de impresion quedan atascados en la cola con estado de error.'),
        (8,  'Hardware',     'Monitor sin senal',                        'El monitor muestra "sin senal" aunque el equipo esta encendido.'),
        (9,  'Hardware',     'Equipo no enciende',                       'Al pulsar el boton de encendido no hay luces ni sonido.'),
        (10, 'Hardware',     'Teclado o mouse sin respuesta',            'El teclado o el mouse dejaron de responder de forma repentina.'),
        (11, 'Hardware',     'Bateria se descarga rapido',               'La bateria del portatil dura menos de una hora con carga completa.'),
        (12, 'Hardware',     'Disco duro con ruidos',                    'El equipo emite chasquidos y algunos archivos no se pueden abrir.'),
        (13, 'Conectividad', 'Sin internet en la oficina',               'Varios equipos no pueden navegar ni acceder a servicios externos.'),
        (14, 'Conectividad', 'Wi-Fi lento o intermitente',               'La red inalambrica se desconecta con frecuencia y la velocidad es muy baja.'),
        (15, 'Conectividad', 'VPN no conecta',                           'El cliente VPN muestra error de autenticacion o tiempo de espera agotado.'),
        (16, 'Conectividad', 'Paginas no cargan (DNS)',                  'Se puede hacer ping por IP pero los sitios no abren por nombre.'),
        (17, 'Conectividad', 'Sin acceso a carpeta compartida',          'No se puede abrir la unidad de red compartida; aparece acceso denegado.'),
        (18, 'Conectividad', 'Telefono IP sin tono o con eco',           'El telefono IP no registra o las llamadas tienen eco y cortes.'),
        (19, 'Aplicaciones', 'Error 500 en facturacion',                 'Al emitir una factura el sistema responde con error interno del servidor.'),
        (20, 'Aplicaciones', 'Correo no envia ni recibe',                'Outlook aparece desconectado y los mensajes quedan en la bandeja de salida.'),
        (21, 'Aplicaciones', 'Sesion del portal expira',                 'El portal interno pide iniciar sesion cada pocos minutos.'),
        (22, 'Aplicaciones', 'Reporte de ventas no carga',               'El reporte de ventas agota el tiempo de espera y no muestra datos.'),
        (23, 'Aplicaciones', 'No se pueden adjuntar archivos grandes',   'La carga de archivos grandes al sistema documental falla o se detiene.'),
        (24, 'Aplicaciones', 'Videollamada sin audio ni camara',         'En la reunion no se escucha ni se ve al participante.')
    ) AS p(idx, categoria, titulo, descripcion) ON p.idx = g.idx
    JOIN categoria c ON c.nombre = p.categoria;

    RAISE NOTICE 'import.sql aplicado: % articulos y % incidentes importados.',
        (SELECT count(*) FROM articulo_conocimiento WHERE codigo LIKE 'KB-IMP-%'),
        (SELECT count(*) FROM incidente WHERE estado = 'RESUELTO' AND creado_por = 1);
END
$import$;

COMMIT;

-- =============================================================================
-- Verificaciones (ejecutar a mano si se desea)
--
--   SELECT count(*), min(fecha_creacion)::date, max(fecha_resolucion)::date FROM incidente;
--   SELECT estado, count(*) FROM incidente GROUP BY estado;                       -- todo RESUELTO
--   SELECT c.nombre, count(*) FROM incidente i JOIN categoria c ON c.id = i.categoria_id GROUP BY 1;
--   SELECT prioridad, count(*), round(avg(extract(epoch FROM fecha_resolucion - fecha_creacion)/3600)::numeric,1) AS horas_prom
--     FROM incidente GROUP BY 1 ORDER BY 1;
--   SELECT count(*) FROM incidente WHERE fecha_resolucion <= fecha_creacion;       -- debe ser 0
--
-- Para quitar solo lo importado (los incidentes importados son los RESUELTOS con creado_por = 1 y
-- los articulos con codigo KB-IMP-%):
--   DELETE FROM incidente WHERE estado = 'RESUELTO' AND creado_por = 1;
--   DELETE FROM articulo_conocimiento WHERE codigo LIKE 'KB-IMP-%';
-- =============================================================================
