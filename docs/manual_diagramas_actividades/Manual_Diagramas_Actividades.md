# Manual de diagramas de actividades UML de Data for Good

<a id="sec-1"></a>

## 1. Portada

Revisión del 7 de diciembre de 2026. Commit `308b70144b0569dcfd97086938ae3f31cf0940e7`.

<a id="sec-2"></a>

## 2. Índice general

- [1. Portada](#sec-1)
- [2. Índice general](#sec-2)
- [3. Índice de figuras](#sec-3)
- [4. Introducción](#sec-4)
- [5. Justificación](#sec-5)
- [6. Objetivo general](#sec-6)
- [7. Objetivos específicos](#sec-7)
- [8. Alcance del documento](#sec-8)
- [9. Descripción general de Data for Good](#sec-9)
- [10. Fundamentos de los diagramas de actividades UML](#sec-10)
- [11. Simbología utilizada](#sec-11)
- [12. Arquitectura general del sistema](#sec-12)
- [13. Actores y responsabilidades](#sec-13)
- [14. Inventario de módulos](#sec-14)
- [15. Inventario de procesos](#sec-15)
- [16. Diagrama general de actividades](#sec-16)
- [17. Diagramas de actividades por módulo](#sec-17)
- [18. Diagramas de procesos secundarios](#sec-18)
- [19. Matriz de trazabilidad](#sec-19)
- [20. Validación de los diagramas](#sec-20)
- [21. Observaciones técnicas](#sec-21)
- [22. Conclusiones](#sec-22)
- [23. Referencias bibliográficas](#sec-23)
- [24. Anexos](#sec-24)

<a id="sec-3"></a>

## 3. Índice de figuras

| Figura | Identificador y proceso | Página impresa |
| --- | --- | --- |
| 1 | [DA-001 · Entrada y navegación por el sistema](#da-001) | 16 |
| 2 | [DA-002 · Registro con correo](#da-002) | 17 |
| 3 | [DA-003 · Verificación y reenvío de código](#da-003) | 18 |
| 4 | [DA-004 · Inicio de sesión por contraseña](#da-004) | 19 |
| 5 | [DA-005 · Acceso federado con Google](#da-005) | 20 |
| 6 | [DA-006 · Recuperación de contraseña](#da-006) | 21 |
| 7 | [DA-007 · Inicio y cierre de sesión raíz](#da-007) | 22 |
| 8 | [DA-008 · Bienvenida y edición del perfil](#da-008) | 23 |
| 9 | [DA-009 · Cambio de contraseña desde la cuenta](#da-009) | 24 |
| 10 | [DA-010 · Preferencias de comunicación y exposición](#da-010) | 25 |
| 11 | [DA-011 · Detección y olvido de zona](#da-011) | 26 |
| 12 | [DA-012 · Solicitud y ejecución de baja](#da-012) | 27 |
| 13 | [DA-013 · Cierre y consulta de la sesión personal](#da-013) | 28 |
| 14 | [DA-014 · Exploración de campañas y fichas públicas](#da-014) | 30 |
| 15 | [DA-015 · Aportes de la comunidad](#da-015) | 31 |
| 16 | [DA-016 · Marcadores personales de campaña](#da-016) | 74 |
| 17 | [DA-017 · Información pública y contacto](#da-017) | 75 |
| 18 | [DA-018 · Creación y envío a revisión](#da-018) | 32 |
| 19 | [DA-019 · Edición y transiciones del creador](#da-019) | 33 |
| 20 | [DA-020 · Eliminación de campaña](#da-020) | 34 |
| 21 | [DA-021 · Compartir campaña y controlar enlaces](#da-021) | 35 |
| 22 | [DA-022 · Periodo especial y multiplicador](#da-022) | 76 |
| 23 | [DA-023 · Inscripción y acuerdos de participación](#da-023) | 36 |
| 24 | [DA-024 · Equipo revisor e invitaciones](#da-024) | 37 |
| 25 | [DA-025 · Baneos locales de cuenta o dispositivo](#da-025) | 38 |
| 26 | [DA-026 · Activación programada y cierre por fecha](#da-026) | 39 |
| 27 | [DA-027 · Captura de aporte con cuenta](#da-027) | 40 |
| 28 | [DA-028 · Captura sin cuenta](#da-028) | 41 |
| 29 | [DA-029 · Saneamiento y almacenamiento de archivos](#da-029) | 42 |
| 30 | [DA-030 · Consulta de bandejas y detalle de aportes](#da-030) | 43 |
| 31 | [DA-031 · Edición y reenvío de aporte](#da-031) | 44 |
| 32 | [DA-032 · Decisión sobre un aporte](#da-032) | 45 |
| 33 | [DA-033 · Eliminación del aporte propio](#da-033) | 46 |
| 34 | [DA-034 · Consulta y retirada de adjuntos](#da-034) | 47 |
| 35 | [DA-035 · Marca de contenido anónimo inapropiado](#da-035) | 48 |
| 36 | [DA-036 · Asignación y alcance de supervisión](#da-036) | 50 |
| 37 | [DA-037 · Dictamen de campaña](#da-037) | 51 |
| 38 | [DA-038 · Intervención sobre campaña en curso](#da-038) | 52 |
| 39 | [DA-039 · Reporte de campaña o aporte](#da-039) | 53 |
| 40 | [DA-040 · Resolución de reportes y sanciones](#da-040) | 54 |
| 41 | [DA-041 · Restauración de acceso y desbloqueo](#da-041) | 55 |
| 42 | [DA-042 · Apertura y resolución de tickets](#da-042) | 56 |
| 43 | [DA-043 · Apelación de una decisión](#da-043) | 57 |
| 44 | [DA-044 · Reversión de actuación supervisora](#da-044) | 58 |
| 45 | [DA-045 · Decisión de publicación](#da-045) | 60 |
| 46 | [DA-046 · Catálogo y descarga de conjuntos](#da-046) | 61 |
| 47 | [DA-047 · Directorio y gestión de roles](#da-047) | 62 |
| 48 | [DA-048 · Administración de temáticas y etiquetas](#da-048) | 63 |
| 49 | [DA-049 · Organizaciones y especialidades](#da-049) | 64 |
| 50 | [DA-050 · Panel del creador y métricas de recolección](#da-050) | 65 |
| 51 | [DA-051 · Tableros administrativos y de revisión](#da-051) | 66 |
| 52 | [DA-052 · Inicio y bandeja de pendientes](#da-052) | 67 |
| 53 | [DA-053 · EXP por aceptación y ajustes posteriores](#da-053) | 68 |
| 54 | [DA-054 · Misiones periódicas y sorpresa semanal](#da-054) | 69 |
| 55 | [DA-055 · Racha y protección de días](#da-055) | 70 |
| 56 | [DA-056 · Reto del día y elección de recompensa](#da-056) | 71 |
| 57 | [DA-057 · Trayectoria, medallas e historial de EXP](#da-057) | 72 |
| 58 | [DA-058 · Clasificación y perfiles de participantes](#da-058) | 73 |
| 59 | [DA-059 · Personalización y composición de avatar](#da-059) | 77 |
| 60 | [DA-060 · Celebraciones e inventario de objetos](#da-060) | 78 |
| 61 | [DA-061 · Disponibilidad de la elección de enfoque](#da-061) | 79 |
| 62 | [DA-062 · Bandeja y entrega de notificaciones](#da-062) | 80 |
| 63 | [DA-063 · Suscripción y entrega Web Push](#da-063) | 81 |
| 64 | [DA-064 · Actualización de vistas en vivo](#da-064) | 82 |
| 65 | [DA-065 · Integración de correo transaccional](#da-065) | 83 |
| 66 | [DA-066 · Arranque y tareas periódicas](#da-066) | 84 |
| 67 | [DA-067 · Avisos periódicos de participación](#da-067) | 85 |
| 68 | [DA-068 · Consulta del contrato de la API](#da-068) | 86 |
| 69 | [DA-069 · Herramientas de prueba de progreso](#da-069) | 87 |
| 70 | [DA-070 · Control de peticiones y diagnóstico CSP](#da-070) | 88 |
| 71 | [DA-071 · Control de acceso de una cuenta bloqueada](#da-071) | 29 |
| 72 | [DA-072 · Historial de amonestaciones del revisor](#da-072) | 49 |
| 73 | [DA-073 · Seguimiento del trabajo de supervisores](#da-073) | 59 |

<a id="sec-4"></a>

## 4. Introducción

El recorrido comienza con una campaña que todavía no recibe datos. Su creador define las condiciones y la presenta a supervisión. Una aceptación habilita el ciclo de activación. Cada aporte tiene otro dictamen, y el conjunto final requiere una decisión distinta para hacerse público. Los diagramas localizan estas tres decisiones y muestran qué persona o componente puede tomarlas.

<a id="sec-5"></a>

## 5. Justificación

Las reglas atraviesan formularios, handlers, acciones de servidor y consultas SQL. Por ejemplo, editar un aporte depende de sus estados, de la versión que se revisó y de los reportes existentes. Un esquema de tablas describe esas relaciones, pero el manual de actividades permite seguir en qué orden se comprueban y qué sucede cuando dejan de cumplirse.

<a id="sec-6"></a>

## 6. Objetivo general

Representar los procesos alcanzables de Data for Good a partir de su implementación y permitir que cada representación pueda contrastarse con el código de la versión analizada.

<a id="sec-7"></a>

## 7. Objetivos específicos

Identificar los responsables y los puntos de entrada. Reconstruir decisiones, caminos alternativos, concurrencia y cambios de estado. Documentar el paso de datos entre módulos. Vincular las fichas con ubicaciones verificables de código y distinguir las condiciones que dependen del entorno.

<a id="sec-8"></a>

## 8. Alcance del documento

La unidad de análisis es un resultado funcional reconocible. Los métodos que cooperan en una misma decisión comparten ficha. Las funciones auxiliares aparecen como evidencia. Se revisaron las páginas de las cuatro zonas, los métodos HTTP, las acciones de servidor, los servicios de dominio, los temporizadores y los adaptadores externos. Se preservaron las restricciones de trabajo sin cambios en la aplicación o su base.

<a id="sec-9"></a>

## 9. Descripción general de Data for Good

Data for Good organiza recolecciones en campañas. Una persona creadora define el propósito, los tipos de aportes y las condiciones de participación. La supervisión examina la campaña y quienes participan envían material. El dictamen de cada aporte afecta las métricas y, cuando hay cuenta, puede afectar su progreso. La publicación de un conjunto requiere una decisión adicional después del cierre.

<a id="sec-10"></a>

## 10. Fundamentos de los diagramas de actividades UML

El modelo sigue la semántica de actividades de UML 2.x. La lectura parte del nodo inicial y sigue las flechas. Cada decisión se interpreta en el contexto del estado y la identidad descritos en la ficha. Una misma solicitud puede activar trabajos posteriores, como una notificación o una recompensa. La ficha especifica cuándo se confirman los datos y dónde continúa el trabajo.

<a id="sec-11"></a>

## 11. Simbología utilizada

| Elemento | Interpretación |
| --- | --- |
| Inicio y fin | El círculo lleno inicia la actividad. El círculo con anillo finaliza la ejecución de la actividad representada. |
| Acción y control | Un rectángulo redondeado expresa trabajo de un responsable. Una flecha dirigida establece hacia qué nodo puede continuar la ejecución. |
| Decisión y fusión | La condición y las guardas entre corchetes separan recorridos excluyentes. La fusión reúne las alternativas sin esperar a las demás. |
| Partición | Los carriles verticales atribuyen cada acción a un participante o componente. Cruzar de carril conserva el orden de las acciones. |
| Paralelismo | Una barra de fork habilita ramas concurrentes. La barra de join espera las ramas requeridas. DA-050 corresponde al Promise.all de recolección diaria. |
| Objeto y subactividad | En DA-029 el nodo rectangular representa el archivo preparado que consume MinIO. En DA-001 las acciones con referencias DA remiten a otros procesos. |
| Ciclo | La guarda de continuidad da paso a otra iteración y la guarda de salida abandona el ciclo. DA-064 representa la consulta repetida mientras la vista sigue montada. |
| Terminación de una rama | Un final de flujo termina solo una trayectoria concurrente. Las salidas anticipadas aquí representadas finalizan la actividad invocada. |

<a id="sec-12"></a>

## 12. Arquitectura general del sistema

## Interfaz y puntos de entrada

La versión analizada declara Next.js 16.4.6 y React 19.2.8. App Router organiza páginas públicas y grupos (auth), (dashboard) y (panel). Los formularios y componentes de components/ llaman a handlers HTTP o acciones de servidor, mientras las páginas de servidor también consultan lib/ directamente. Las gráficas y los mapas consumen datos preparados por los servicios de dominio.

## Controladores y servicios

Los archivos app/api/**/route.ts exportan métodos HTTP. Los módulos con use server implementan acciones invocables desde el panel y verifican la sesión. El proxy filtra solicitudes y facilita redirecciones. Los layouts resuelven el tipo de sesión y cada operación comprueba su alcance sobre el recurso. La implementación usa funciones TypeScript y consultas SQL parametrizadas mediante pg.

## Persistencia y archivos

PostgreSQL reúne las entidades de usuarios, roles, sesiones, campañas, inscripciones, revisores, aportes, adjuntos, reportes, tickets y progreso. Los objetos binarios residen en MinIO. La fila archivos conserva la ruta y la posible marca de borrado. Las operaciones que cruzan SQL y almacenamiento tienen reglas propias de confirmación y limpieza.

## Eventos e integraciones

El registro de Next activa el arranque específico de Node. Los temporizadores coordinan sus instancias mediante candados de PostgreSQL. Un listener recibe las señales de los triggers y actualiza el estado que consulta el navegador por long polling. Google OAuth, SMTP y Web Push resuelven identidad, correo y entrega al dispositivo. La detección de municipio usa cartografía local.

## Estructura revisada

app/ contiene rutas, layouts y páginas. components/ reúne formularios y vistas. lib/ contiene reglas, servicios, acceso a datos y catálogos JSON. types/ define contratos compartidos. public/ contiene recursos y el service worker. sql/, esquema.sql y database-schema.mmd aportan referencias estructurales. tests/ contiene pruebas de reglas; scripts/ reúne utilidades operativas y de mantenimiento. La composición de servicios se declara en Docker Compose.

## Criterio de evidencia

Se cotejaron docs/rutas.md, docs/permisos.md, docs/datos.md, docs/lib.md, la guía de pruebas y el modelo entidad-relación con los puntos de entrada y las funciones alcanzables del commit. La verificación fue estática salvo las pruebas locales sin infraestructura. Se excluyeron secretos, datos de usuarios, dependencias compiladas, cachés y artefactos de despliegue del inventario funcional.

<a id="sec-13"></a>

## 13. Actores y responsabilidades

| Actor | Responsabilidad | Evidencia |
| --- | --- | --- |
| Visitante | Consulta información pública, descarga conjuntos publicados y puede aportar sin cuenta bajo las reglas de la campaña. | app/c/[token]/page.tsx |
| Usuario | Identidad personal con sesión. Mantiene su cuenta, preferencias, bandeja y progreso. Una cuenta bloqueada conserva una vía limitada de apelación. | lib/session.ts |
| Creador | El permiso habilita crear y enviar a revisión. La propiedad de una campaña delimita su administración y el acceso al equipo, las cuotas y las métricas. | lib/campanas/estado-del-creador.ts |
| Aportador | Puede inscribirse y enviar contenido a campañas ajenas. Editar, reenviar o retirar requiere ser titular y satisfacer reglas de estado. | app/api/aportes/route.ts |
| Revisor | Su aceptación de una invitación lo vincula a una campaña. Puede decidir sobre aportes ajenos y reportar desde ese ámbito. | lib/campanas/revisores.ts |
| Supervisor | Toma o recibe campañas elegibles, emite dictámenes y modera dentro de su alcance. Determinadas medidas se elevan a la raíz. | lib/supervision/decision.ts |
| SuperUsuario | Identidad raíz independiente. Administra permisos, catálogos, tickets, apelaciones y actuaciones supervisoras. | lib/rootSession.ts |
| Google | Proveedor externo de identidad OAuth. Entrega al servidor el perfil validado mediante el intercambio autorizado. | lib/google.ts |
| Servicio SMTP | Transporte de correo utilizado para verificación y recuperación. La entrega efectiva requiere un servicio operativo. | lib/correo.ts |
| Servicio push | Proveedor del navegador que procesa las entregas Web Push y puede informar que una suscripción caducó. | lib/notificaciones/push.ts |
| Planificador | Disparador interno del runtime Node para tareas periódicas. Usa candados de PostgreSQL cuando intervienen varias instancias. | instrumentation-node.ts |

<a id="sec-14"></a>

## 14. Inventario de módulos

| Módulo | Figuras | Identificadores | Revisión |
| --- | --- | --- | --- |
| Acceso y cuenta | 13 | DA-002, DA-003, DA-004, DA-005, DA-006, DA-007, DA-008, DA-009, DA-010, DA-011, DA-012, DA-013, DA-071 | Analizado |
| Exploración y comunidad | 4 | DA-014, DA-015, DA-016, DA-017 | Analizado |
| Campañas | 9 | DA-018, DA-019, DA-020, DA-021, DA-022, DA-023, DA-024, DA-025, DA-026 | Analizado |
| Aportes y revisión | 10 | DA-027, DA-028, DA-029, DA-030, DA-031, DA-032, DA-033, DA-034, DA-035, DA-072 | Analizado |
| Supervisión y moderación | 10 | DA-036, DA-037, DA-038, DA-039, DA-040, DA-041, DA-042, DA-043, DA-044, DA-073 | Analizado |
| Datos abiertos | 2 | DA-045, DA-046 | Analizado |
| Administración y catálogos | 3 | DA-047, DA-048, DA-049 | Analizado |
| Estadísticas y seguimiento | 3 | DA-050, DA-051, DA-052 | Analizado |
| Gamificación | 9 | DA-053, DA-054, DA-055, DA-056, DA-057, DA-058, DA-059, DA-060, DA-061 | Analizado |
| Comunicación | 4 | DA-062, DA-063, DA-064, DA-065 | Analizado |
| Operación técnica | 5 | DA-066, DA-067, DA-068, DA-069, DA-070 | Analizado |

<a id="sec-15"></a>

## 15. Inventario de procesos

| Proceso | Nombre | Módulo | Importancia | Estado |
| --- | --- | --- | --- | --- |
| DA-002 | Registro con correo | Acceso y cuenta | Principal | Implementado |
| DA-003 | Verificación y reenvío de código | Acceso y cuenta | Principal | Implementado |
| DA-004 | Inicio de sesión por contraseña | Acceso y cuenta | Principal | Implementado |
| DA-005 | Acceso federado con Google | Acceso y cuenta | Principal | Implementado |
| DA-006 | Recuperación de contraseña | Acceso y cuenta | Principal | Implementado |
| DA-007 | Inicio y cierre de sesión raíz | Acceso y cuenta | Principal | Implementado |
| DA-008 | Bienvenida y edición del perfil | Acceso y cuenta | Principal | Implementado |
| DA-009 | Cambio de contraseña desde la cuenta | Acceso y cuenta | Principal | Implementado |
| DA-010 | Preferencias de comunicación y exposición | Acceso y cuenta | Principal | Implementado |
| DA-011 | Detección y olvido de zona | Acceso y cuenta | Principal | Implementado |
| DA-012 | Solicitud y ejecución de baja | Acceso y cuenta | Principal | Implementado |
| DA-013 | Cierre y consulta de la sesión personal | Acceso y cuenta | Principal | Implementado |
| DA-014 | Exploración de campañas y fichas públicas | Exploración y comunidad | Principal | Implementado |
| DA-015 | Aportes de la comunidad | Exploración y comunidad | Principal | Implementado |
| DA-016 | Marcadores personales de campaña | Exploración y comunidad | Secundaria | Implementado |
| DA-017 | Información pública y contacto | Exploración y comunidad | Secundaria | Parcial · canal pendiente |
| DA-018 | Creación y envío a revisión | Campañas | Principal | Implementado |
| DA-019 | Edición y transiciones del creador | Campañas | Principal | Implementado |
| DA-020 | Eliminación de campaña | Campañas | Principal | Implementado |
| DA-021 | Compartir campaña y controlar enlaces | Campañas | Principal | Implementado |
| DA-022 | Periodo especial y multiplicador | Campañas | Secundaria | Implementado |
| DA-023 | Inscripción y acuerdos de participación | Campañas | Principal | Implementado |
| DA-024 | Equipo revisor e invitaciones | Campañas | Principal | Implementado |
| DA-025 | Baneos locales de cuenta o dispositivo | Campañas | Principal | Implementado |
| DA-026 | Activación programada y cierre por fecha | Campañas | Principal | Implementado |
| DA-027 | Captura de aporte con cuenta | Aportes y revisión | Principal | Implementado |
| DA-028 | Captura sin cuenta | Aportes y revisión | Principal | Implementado |
| DA-029 | Saneamiento y almacenamiento de archivos | Aportes y revisión | Principal | Implementado |
| DA-030 | Consulta de bandejas y detalle de aportes | Aportes y revisión | Principal | Implementado |
| DA-031 | Edición y reenvío de aporte | Aportes y revisión | Principal | Implementado |
| DA-032 | Decisión sobre un aporte | Aportes y revisión | Principal | Implementado |
| DA-033 | Eliminación del aporte propio | Aportes y revisión | Principal | Implementado |
| DA-034 | Consulta y retirada de adjuntos | Aportes y revisión | Principal | Implementado |
| DA-035 | Marca de contenido anónimo inapropiado | Aportes y revisión | Principal | Implementado |
| DA-036 | Asignación y alcance de supervisión | Supervisión y moderación | Principal | Implementado |
| DA-037 | Dictamen de campaña | Supervisión y moderación | Principal | Implementado |
| DA-038 | Intervención sobre campaña en curso | Supervisión y moderación | Principal | Implementado |
| DA-039 | Reporte de campaña o aporte | Supervisión y moderación | Principal | Implementado |
| DA-040 | Resolución de reportes y sanciones | Supervisión y moderación | Principal | Implementado |
| DA-041 | Restauración de acceso y desbloqueo | Supervisión y moderación | Principal | Implementado |
| DA-042 | Apertura y resolución de tickets | Supervisión y moderación | Principal | Implementado |
| DA-043 | Apelación de una decisión | Supervisión y moderación | Principal | Implementado |
| DA-044 | Reversión de actuación supervisora | Supervisión y moderación | Principal | Implementado |
| DA-045 | Decisión de publicación | Datos abiertos | Principal | Implementado |
| DA-046 | Catálogo y descarga de conjuntos | Datos abiertos | Principal | Implementado |
| DA-047 | Directorio y gestión de roles | Administración y catálogos | Principal | Implementado |
| DA-048 | Administración de temáticas y etiquetas | Administración y catálogos | Principal | Implementado |
| DA-049 | Organizaciones y especialidades | Administración y catálogos | Principal | Implementado |
| DA-050 | Panel del creador y métricas de recolección | Estadísticas y seguimiento | Principal | Implementado |
| DA-051 | Tableros administrativos y de revisión | Estadísticas y seguimiento | Principal | Implementado |
| DA-052 | Inicio y bandeja de pendientes | Estadísticas y seguimiento | Principal | Implementado |
| DA-053 | EXP por aceptación y ajustes posteriores | Gamificación | Principal | Implementado |
| DA-054 | Misiones periódicas y sorpresa semanal | Gamificación | Principal | Implementado |
| DA-055 | Racha y protección de días | Gamificación | Principal | Implementado |
| DA-056 | Reto del día y elección de recompensa | Gamificación | Principal | Implementado |
| DA-057 | Trayectoria, medallas e historial de EXP | Gamificación | Principal | Implementado |
| DA-058 | Clasificación y perfiles de participantes | Gamificación | Principal | Implementado |
| DA-059 | Personalización y composición de avatar | Gamificación | Secundaria | Implementado |
| DA-060 | Celebraciones e inventario de objetos | Gamificación | Secundaria | Implementado |
| DA-061 | Disponibilidad de la elección de enfoque | Gamificación | Secundaria | Desactivado en esta versión |
| DA-062 | Bandeja y entrega de notificaciones | Comunicación | Secundaria | Implementado |
| DA-063 | Suscripción y entrega Web Push | Comunicación | Secundaria | Implementado |
| DA-064 | Actualización de vistas en vivo | Comunicación | Secundaria | Implementado |
| DA-065 | Integración de correo transaccional | Comunicación | Secundaria | Implementado |
| DA-066 | Arranque y tareas periódicas | Operación técnica | Secundaria | Implementado |
| DA-067 | Avisos periódicos de participación | Operación técnica | Secundaria | Implementado |
| DA-068 | Consulta del contrato de la API | Operación técnica | Secundaria | Implementado |
| DA-069 | Herramientas de prueba de progreso | Operación técnica | Secundaria | Implementado · condicionado |
| DA-070 | Control de peticiones y diagnóstico CSP | Operación técnica | Secundaria | Implementado |
| DA-071 | Control de acceso de una cuenta bloqueada | Acceso y cuenta | Principal | Implementado |
| DA-072 | Historial de amonestaciones del revisor | Aportes y revisión | Principal | Implementado |
| DA-073 | Seguimiento del trabajo de supervisores | Supervisión y moderación | Principal | Implementado |

<a id="sec-16"></a>

## 16. Diagrama general de actividades



<a id="da-001"></a>

### DA-001 · Entrada y navegación por el sistema

**Objetivo.** Situar las decisiones que llevan desde una página pública hasta una operación personal o administrativa.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Mapa general · Principal |
| Actores | Visitante, Usuario, Creador, Aportador, Revisor, Supervisor, SuperUsuario |
| Precondición | Solicitud de una página |
| Entradas | Ruta solicitada y contexto de sesión |
| Salidas y postcondición | Página pública, espacio personal, panel o redirección |
| Dependencias y carriles | Persona · Servidor · Interfaz · PostgreSQL |
| Estado | Implementado |

**Flujo principal.** Abrir página o enlace de campaña → Identificar zona y recurso → Explorar campañas y datos (DA-014, DA-046) → Presentar resultado y opciones de navegación.

**Flujos alternativos.** Si no se cumple «Acceso público» → validar sesión personal o raíz (DA-004, DA-007); aplicar rol y relación con el recurso; gestionar campaña o aporte (DA-018, DA-027). Si no se cumple «Operación de participación» → atender cuenta, revisión o panel (DA-032, DA-037, DA-047). Si no se cumple «Identidad habilitada» → redirigir al acceso o mostrar bloqueo.

**Excepciones.** Una sesión personal caducada conduce a /entrar en la zona privada. La raíz vuelve a /root y una cuenta bloqueada tiene una pantalla específica.

![Figura 1. Entrada y navegación por el sistema](03_diagramas_svg/DA-001_entrada_y_navegacion_por_el_sistema.svg)

Figura 1. DA-001 · Entrada y navegación por el sistema. [Fuente editable](02_diagramas_fuente/general/DA-001_entrada_y_navegacion_por_el_sistema.puml) · [Imagen PNG](04_diagramas_png/DA-001_entrada_y_navegacion_por_el_sistema.png)

**Explicación y reglas.** Las operaciones de campaña y aporte comprueban el permiso sobre el recurso en su propio punto de entrada. La ficha numérica de campaña admite lectura pública incluso con sesión caducada.

**Responsabilidades.** Visitante — Abrir página o enlace de campaña / Servidor — Identificar zona y recurso, Validar sesión personal o raíz (DA-004, DA-007), Aplicar rol y relación con el recurso, Gestionar campaña o aporte (DA-018, DA-027), Atender cuenta, revisión o panel (DA-032, DA-037, DA-047) / Interfaz — Explorar campañas y datos (DA-014, DA-046), Redirigir al acceso o mostrar bloqueo, Presentar resultado y opciones de navegación / PostgreSQL — Leer o persistir el resultado de la operación

**Implementación.** `proxy.ts:70 (proxy)` · `app/(dashboard)/layout.tsx:15 (DashboardLayout)` · `app/(panel)/layout.tsx:25 (PanelLayout)` · `lib/session.ts:186 (exigirUsuario)` · `lib/supervision/decision.ts:192 (registrarDecisionDeCampana)` · `app/api/aportes/route.ts:164 (POST)` · `lib/open-data.ts:176 (buscarConjuntosAbiertos)` · `app/page.tsx:223 (LandingPage)`

<a id="sec-17"></a>

## 17. Diagramas de actividades por módulo



<a id="da-002"></a>

### DA-002 · Registro con correo

**Objetivo.** Dar de alta una identidad local con verificación de correo pendiente.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Acceso y cuenta · Principal |
| Actores | Visitante |
| Precondición | Formulario de registro disponible |
| Entradas | Nombre, apellidos, correo, contraseña y perfil opcional |
| Salidas y postcondición | Cuenta pendiente de verificación o respuesta equivalente para un correo existente |
| Dependencias y carriles | Visitante · Servidor · PostgreSQL · Interfaz |
| Estado | Implementado |

**Flujo principal.** Completar el registro → Aplicar límite y validar datos y correo → Calcular hash y buscar correo → Iniciar verificación señuelo → Solicitar código.

**Flujos alternativos.** Si no se cumple «Correo existente» → insertar usuario; iniciar verificación por correo. Si no se cumple «Datos admisibles» → indicar impedimento para el alta.

**Excepciones.** La preparación del correo puede fallar tras insertar la cuenta. El handler limpia la ficha pendiente en ese caso.

![Figura 2. Registro con correo](03_diagramas_svg/DA-002_registro_con_correo.svg)

Figura 2. DA-002 · Registro con correo. [Fuente editable](02_diagramas_fuente/modulos/acceso_y_cuenta/DA-002_registro_con_correo.puml) · [Imagen PNG](04_diagramas_png/DA-002_registro_con_correo.png)

**Explicación y reglas.** La validación incluye los catálogos, las reglas de contraseña y la lista negra. La colisión de unicidad durante la inserción también conduce al flujo señuelo.

**Responsabilidades.** Visitante — Completar el registro / Servidor — Aplicar límite y validar datos y correo, Calcular hash y buscar correo, Iniciar verificación señuelo, Iniciar verificación por correo / PostgreSQL — Insertar usuario / Interfaz — Solicitar código, Indicar impedimento para el alta

**Implementación.** `app/api/usuarios/route.ts:25 (POST)` · `lib/verification.ts:164 (startVerification)` · `lib/verification.ts:205 (startVerificacionSenuelo)` · `app/(auth)/registro/page.tsx:40 (RegistroPage)`

<a id="da-003"></a>

### DA-003 · Verificación y reenvío de código

**Objetivo.** Acreditar el control del buzón antes de emitir una sesión personal.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Acceso y cuenta · Principal |
| Actores | Visitante |
| Precondición | Registro o acceso pendiente de verificación |
| Entradas | Ficha pendiente, código o petición de reenvío |
| Salidas y postcondición | Sesión personal tras verificar o resultado del reenvío |
| Dependencias y carriles | Visitante · Servidor · PostgreSQL · Interfaz |
| Estado | Implementado |

**Flujo principal.** Abrir verificación → Recuperar la ficha pendiente → Comprobar espera y cuota de envío → Informar si se envió el código.

**Flujos alternativos.** Si no se cumple «Solicita reenvío» → contrastar código y vigencia; confirmar correo; limpiar ficha y crear sesión. Si no se cumple «Código válido y cuenta real» → mostrar error de verificación. Si no se cumple «Hay ficha» → indicar que falta la verificación pendiente.

**Excepciones.** La ficha ausente impide verificar. Un código inválido o un reenvío demasiado próximo conserva la cuenta sin verificar.

![Figura 3. Verificación y reenvío de código](03_diagramas_svg/DA-003_verificacion_y_reenvio_de_codigo.svg)

Figura 3. DA-003 · Verificación y reenvío de código. [Fuente editable](02_diagramas_fuente/modulos/acceso_y_cuenta/DA-003_verificacion_y_reenvio_de_codigo.puml) · [Imagen PNG](04_diagramas_png/DA-003_verificacion_y_reenvio_de_codigo.png)

**Explicación y reglas.** La ficha pendiente identifica la operación. La espera entre envíos es de 30 segundos y el máximo es de cinco códigos por hora.

**Responsabilidades.** Visitante — Abrir verificación / Servidor — Recuperar la ficha pendiente, Comprobar espera y cuota de envío, Informar si se envió el código, Contrastar código y vigencia, Limpiar ficha y crear sesión / PostgreSQL — Confirmar correo / Interfaz — Mostrar error de verificación, Indicar que falta la verificación pendiente

**Implementación.** `app/api/auth/verificar/route.ts:11 (GET)` · `app/api/auth/verificar/route.ts:35 (POST)` · `app/api/auth/verificar/reenviar/route.ts:11 (POST)` · `lib/verification.ts:336 (verifyCode)` · `app/(auth)/verificar/page.tsx:27 (VerificarPage)`

<a id="da-004"></a>

### DA-004 · Inicio de sesión por contraseña

**Objetivo.** Autenticar a una persona con su credencial local.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Acceso y cuenta · Principal |
| Actores | Visitante |
| Precondición | Cuenta registrada |
| Entradas | Correo, contraseña y destino interno opcional |
| Salidas y postcondición | Sesión creada o solicitud de verificación |
| Dependencias y carriles | Visitante · Servidor · PostgreSQL |
| Estado | Implementado |

**Flujo principal.** Enviar credenciales → Validar campos y límites de intentos → Buscar cuenta → Comparar contraseña → Limpiar fallos y actualizar hash si es antiguo → Cancelar baja pendiente y crear sesión.

**Flujos alternativos.** Si no se cumple «Correo verificado» → iniciar verificación y responder 403. Si no se cumple «Coincide» → contabilizar fallo y denegar acceso.

**Excepciones.** Se aplican límites por IP y por correo. Un correo pendiente de verificación recibe 403 y abre el circuito de verificación.

![Figura 4. Inicio de sesión por contraseña](03_diagramas_svg/DA-004_inicio_de_sesion_por_contrasena.svg)

Figura 4. DA-004 · Inicio de sesión por contraseña. [Fuente editable](02_diagramas_fuente/modulos/acceso_y_cuenta/DA-004_inicio_de_sesion_por_contrasena.puml) · [Imagen PNG](04_diagramas_png/DA-004_inicio_de_sesion_por_contrasena.png)

**Explicación y reglas.** El acceso correcto migra hashes antiguos y cancela una baja dentro de plazo. Una cuenta sancionada puede autenticarse y recibir después la pantalla de bloqueo.

**Responsabilidades.** Visitante — Enviar credenciales / Servidor — Validar campos y límites de intentos, Comparar contraseña, Limpiar fallos y actualizar hash si es antiguo, Cancelar baja pendiente y crear sesión, Iniciar verificación y responder 403, Contabilizar fallo y denegar acceso / PostgreSQL — Buscar cuenta

**Implementación.** `app/api/auth/login/route.ts:40 (POST)` · `lib/session.ts:59 (createSession)` · `app/(auth)/entrar/page.tsx:26 (EntrarPage)`

<a id="da-005"></a>

### DA-005 · Acceso federado con Google

**Objetivo.** Vincular la identidad acreditada por Google con una cuenta de la plataforma.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Acceso y cuenta · Principal |
| Actores | Visitante |
| Precondición | Proveedor OAuth configurado |
| Entradas | Destino interno, estado de autorización y código |
| Salidas y postcondición | Sesión local asociada al correo del perfil |
| Dependencias y carriles | Visitante · Servidor · Google · PostgreSQL · Interfaz |
| Estado | Implementado |

**Flujo principal.** Elegir Google → Guardar estado y preparar redirección → Autorizar y devolver código → Comparar estado recibido con el guardado → Intercambiar código por perfil → Buscar cuenta y vincular o crear si procede → Cancelar baja pendiente y crear sesión → Redirigir al destino.

**Flujos alternativos.** Si no se cumple «Estado y código válidos» → volver al acceso con error.

**Excepciones.** Un state ausente o discordante interrumpe el callback. El alta de un correo vetado se deniega.

![Figura 5. Acceso federado con Google](03_diagramas_svg/DA-005_acceso_federado_con_google.svg)

Figura 5. DA-005 · Acceso federado con Google. [Fuente editable](02_diagramas_fuente/modulos/acceso_y_cuenta/DA-005_acceso_federado_con_google.puml) · [Imagen PNG](04_diagramas_png/DA-005_acceso_federado_con_google.png)

**Explicación y reglas.** El proveedor acredita el perfil. El callback decide si reutiliza una cuenta o crea una y comprueba la lista negra en el alta.

**Responsabilidades.** Visitante — Elegir Google / Servidor — Guardar estado y preparar redirección, Comparar estado recibido con el guardado, Intercambiar código por perfil, Cancelar baja pendiente y crear sesión / Google — Autorizar y devolver código / PostgreSQL — Buscar cuenta y vincular o crear si procede / Interfaz — Redirigir al destino, Volver al acceso con error

**Implementación.** `app/api/auth/google/route.ts:11 (GET)` · `app/api/auth/google/callback/route.ts:17 (GET)` · `lib/google.ts:36 (exchangeCodeForProfile)`

<a id="da-006"></a>

### DA-006 · Recuperación de contraseña

**Objetivo.** Restablecer el acceso mediante una prueba temporal de control del correo.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Acceso y cuenta · Principal |
| Actores | Visitante |
| Precondición | Acceso al buzón de la cuenta para completar el cambio |
| Entradas | Correo, código de seis dígitos y contraseña nueva |
| Salidas y postcondición | Contraseña sustituida y sesiones previas invalidadas |
| Dependencias y carriles | Visitante · Servidor · PostgreSQL |
| Estado | Implementado |

**Flujo principal.** Solicitar recuperación → Validar correo y límite de solicitudes → Tramitar código si corresponde y dar respuesta uniforme → Introducir código y nueva contraseña → Validar formato y política → Bloquear fila y comprobar vigencia e intentos → Actualizar hash e invalidar accesos anteriores.

**Flujos alternativos.** Si no se cumple «Código correcto» → registrar intento fallido cuando proceda y devolver error.

**Excepciones.** Un formato de código incorrecto, una clave débil o un código vencido interrumpen el cambio.

![Figura 6. Recuperación de contraseña](03_diagramas_svg/DA-006_recuperacion_de_contrasena.svg)

Figura 6. DA-006 · Recuperación de contraseña. [Fuente editable](02_diagramas_fuente/modulos/acceso_y_cuenta/DA-006_recuperacion_de_contrasena.puml) · [Imagen PNG](04_diagramas_png/DA-006_recuperacion_de_contrasena.png)

**Explicación y reglas.** La solicitud inicial evita revelar si existe el correo. Al restablecer, la transacción elimina los códigos, las sesiones y las suscripciones push de la cuenta.

**Responsabilidades.** Visitante — Solicitar recuperación, Introducir código y nueva contraseña / Servidor — Validar correo y límite de solicitudes, Tramitar código si corresponde y dar respuesta uniforme, Validar formato y política, Registrar intento fallido cuando proceda y devolver error / PostgreSQL — Bloquear fila y comprobar vigencia e intentos, Actualizar hash e invalidar accesos anteriores

**Implementación.** `app/api/auth/recuperar/route.ts:13 (POST)` · `app/api/auth/recuperar/restablecer/route.ts:14 (POST)` · `lib/usuarios/recuperacion.ts:191 (restablecerContrasena)` · `app/(auth)/recuperar/page.tsx:21 (RecuperarPage)`

<a id="da-007"></a>

### DA-007 · Inicio y cierre de sesión raíz

**Objetivo.** Abrir o terminar una sesión administrativa independiente de las cuentas personales.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Acceso y cuenta · Principal |
| Actores | SuperUsuario |
| Precondición | Interacción con el acceso administrativo |
| Entradas | Credencial raíz, tipo de emisión o solicitud de salida |
| Salidas y postcondición | Cookie, token raíz o cierre auditado |
| Dependencias y carriles | SuperUsuario · Servidor · PostgreSQL |
| Estado | Implementado |

**Flujo principal.** Solicitar acceso o cierre → Comprobar y destruir sesión raíz → Auditar si estaba abierta.

**Flujos alternativos.** Si no se cumple «Cerrar sesión» → validar credencial y límite de intentos; crear sesión raíz y registrar acceso; devolver cookie o token según endpoint. Si no se cumple «Autorizado» → denegar acceso.

**Excepciones.** Los fallos de credencial están sujetos a límites de intentos. Cerrar la sesión solo genera el evento de salida si había una sesión raíz.

![Figura 7. Inicio y cierre de sesión raíz](03_diagramas_svg/DA-007_inicio_y_cierre_de_sesion_raiz.svg)

Figura 7. DA-007 · Inicio y cierre de sesión raíz. [Fuente editable](02_diagramas_fuente/modulos/acceso_y_cuenta/DA-007_inicio_y_cierre_de_sesion_raiz.puml) · [Imagen PNG](04_diagramas_png/DA-007_inicio_y_cierre_de_sesion_raiz.png)

**Explicación y reglas.** La identidad raíz es independiente del directorio de usuarios. La entrada interactiva emite una cookie y la entrada para clientes API puede emitir un token. Al cerrar se registra la salida si había una sesión.

**Responsabilidades.** SuperUsuario — Solicitar acceso o cierre / Servidor — Comprobar y destruir sesión raíz, Auditar si estaba abierta, Validar credencial y límite de intentos, Devolver cookie o token según endpoint, Denegar acceso / PostgreSQL — Crear sesión raíz y registrar acceso

**Implementación.** `app/api/auth/root/route.ts:11 (POST)` · `app/api/auth/root/route.ts:27 (DELETE)` · `app/api/auth/root/token/route.ts:11 (POST)` · `lib/rootSession.ts:57 (hasRootSession)` · `lib/root-acceso.ts:57 (verificarCredencialRoot)` · `app/(auth)/root/page.tsx:34 (AccesoRaizPage)`

<a id="da-008"></a>

### DA-008 · Bienvenida y edición del perfil

**Objetivo.** Completar o mantener los datos que identifican, ubican y caracterizan el perfil.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Acceso y cuenta · Principal |
| Actores | Usuario |
| Precondición | Sesión personal para modificar la cuenta |
| Entradas | Localidad, especialidad, organización, intereses, etiquetas o imagen |
| Salidas y postcondición | Perfil actualizado y alta guiada completada |
| Dependencias y carriles | Usuario · Servidor · Interfaz · PostgreSQL |
| Estado | Implementado |

**Flujo principal.** Abrir bienvenida o cuenta → Recuperar sesión y perfil → Capturar campos o imagen → Verificar titularidad y validar la entrada elegida → Guardar campos y asociaciones del perfil → Finalizar y abrir el destino interno.

**Flujos alternativos.** Si no se cumple «Proceso de bienvenida» → presentar perfil actualizado. Si no se cumple «Entrada admitida» → mostrar campo o archivo rechazado.

**Excepciones.** La edición de otra cuenta se deniega. Un valor de catálogo o archivo no admisible devuelve un error de validación.

![Figura 8. Bienvenida y edición del perfil](03_diagramas_svg/DA-008_bienvenida_y_edicion_del_perfil.svg)

Figura 8. DA-008 · Bienvenida y edición del perfil. [Fuente editable](02_diagramas_fuente/modulos/acceso_y_cuenta/DA-008_bienvenida_y_edicion_del_perfil.puml) · [Imagen PNG](04_diagramas_png/DA-008_bienvenida_y_edicion_del_perfil.png)

**Explicación y reglas.** La bienvenida permite omitir los datos de localidad y perfil. El interruptor ENFOQUE_ACTIVO vale false y el recorrido termina en el cuarto paso. La edición posterior usa los mismos catálogos. La foto del perfil y el avatar de progreso tienen mecanismos distintos.

**Responsabilidades.** Usuario — Abrir bienvenida o cuenta / Servidor — Recuperar sesión y perfil, Verificar titularidad y validar la entrada elegida / Interfaz — Capturar campos o imagen, Finalizar y abrir el destino interno, Presentar perfil actualizado, Mostrar campo o archivo rechazado / PostgreSQL — Guardar campos y asociaciones del perfil

**Implementación.** `app/(auth)/bienvenida/page.tsx:49 (BienvenidaPage)` · `app/api/usuarios/[id]/route.ts:21 (GET)` · `app/api/usuarios/[id]/route.ts:91 (PATCH)` · `app/api/usuarios/[id]/avatar/route.ts:28 (GET)` · `app/api/usuarios/[id]/avatar/route.ts:58 (PUT)` · `lib/usuarios/perfil.ts:6 (LARGO_MAXIMO)` · `app/(dashboard)/cuenta/page.tsx:48 (CuentaPage)`

<a id="da-009"></a>

### DA-009 · Cambio de contraseña desde la cuenta

**Objetivo.** Crear o sustituir la contraseña sin perder la comprobación de titularidad.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Acceso y cuenta · Principal |
| Actores | Usuario |
| Precondición | Sesión sobre la cuenta propia |
| Entradas | Contraseña nueva y prueba de control de la cuenta |
| Salidas y postcondición | Credencial local creada o sustituida |
| Dependencias y carriles | Usuario · Servidor · PostgreSQL · Interfaz |
| Estado | Implementado |

**Flujo principal.** Solicitar cambio → Exigir cuenta propia y política de contraseña → Comprobar contraseña actual y bloqueo temporal → Guardar nueva credencial.

**Flujos alternativos.** Si no se cumple «Cuenta con contraseña local» → enviar código y comprobarlo al confirmar. Si no se cumple «Prueba válida» → comunicar error o espera.

**Excepciones.** Un fallo en la clave actual puede desencadenar bloqueo temporal. El código de establecimiento debe estar vigente.

![Figura 9. Cambio de contraseña desde la cuenta](03_diagramas_svg/DA-009_cambio_de_contrasena_desde_la_cuenta.svg)

Figura 9. DA-009 · Cambio de contraseña desde la cuenta. [Fuente editable](02_diagramas_fuente/modulos/acceso_y_cuenta/DA-009_cambio_de_contrasena_desde_la_cuenta.puml) · [Imagen PNG](04_diagramas_png/DA-009_cambio_de_contrasena_desde_la_cuenta.png)

**Explicación y reglas.** La cuenta sin contraseña puede establecerla mediante código. La ruta de cambio con contraseña actual contabiliza los fallos de la comprobación.

**Responsabilidades.** Usuario — Solicitar cambio / Servidor — Exigir cuenta propia y política de contraseña, Comprobar contraseña actual y bloqueo temporal, Enviar código y comprobarlo al confirmar / PostgreSQL — Guardar nueva credencial / Interfaz — Comunicar error o espera

**Implementación.** `app/api/usuarios/[id]/contrasena/route.ts:18 (POST)` · `app/api/usuarios/[id]/contrasena/route.ts:65 (PATCH)` · `app/api/usuarios/[id]/contrasena/codigo/route.ts:11 (POST)` · `lib/usuarios/contrasena-actual.ts:12 (comprobarContrasenaActual)`

<a id="da-010"></a>

### DA-010 · Preferencias de comunicación y exposición

**Objetivo.** Aplicar las decisiones de la persona sobre las comunicaciones y la visibilidad de sus logros.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Acceso y cuenta · Principal |
| Actores | Usuario |
| Precondición | Titular con sesión |
| Entradas | Opciones de avisos, aparición en líderes y destacados |
| Salidas y postcondición | Preferencias personales persistidas |
| Dependencias y carriles | Usuario · Interfaz · Servidor · PostgreSQL |
| Estado | Implementado |

**Flujo principal.** Elegir una preferencia → Enviar el campo al endpoint correspondiente → Resolver cuenta y validar valor → Actualizar la preferencia de la cuenta → Reflejar ajuste guardado.

**Flujos alternativos.** Si no se cumple «Valor admitido» → mostrar error de actualización.

**Excepciones.** El servidor rechaza cambios de otra cuenta y las preferencias que no pertenezcan al dominio admitido.

![Figura 10. Preferencias de comunicación y exposición](03_diagramas_svg/DA-010_preferencias_de_comunicacion_y_exposicion.svg)

Figura 10. DA-010 · Preferencias de comunicación y exposición. [Fuente editable](02_diagramas_fuente/modulos/acceso_y_cuenta/DA-010_preferencias_de_comunicacion_y_exposicion.puml) · [Imagen PNG](04_diagramas_png/DA-010_preferencias_de_comunicacion_y_exposicion.png)

**Explicación y reglas.** Los interruptores de visibilidad de progreso usan rutas distintas de las periodicidades de comunicación.

**Responsabilidades.** Usuario — Elegir una preferencia / Interfaz — Enviar el campo al endpoint correspondiente, Reflejar ajuste guardado, Mostrar error de actualización / Servidor — Resolver cuenta y validar valor / PostgreSQL — Actualizar la preferencia de la cuenta

**Implementación.** `app/api/usuarios/[id]/preferencias/route.ts:12 (PATCH)` · `app/api/progreso/destacados/route.ts:9 (PATCH)` · `app/api/progreso/lideres/route.ts:8 (PATCH)`

<a id="da-011"></a>

### DA-011 · Detección y olvido de zona

**Objetivo.** Usar una zona municipal para personalización y permitir retirar esa asociación.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Acceso y cuenta · Principal |
| Actores | Usuario |
| Precondición | Preferencia de detección y permiso del navegador para capturar GPS |
| Entradas | Coordenadas, consulta de zona o petición de olvido |
| Salidas y postcondición | Estado y municipio, zona vacía o preferencia eliminada |
| Dependencias y carriles | Usuario · PostgreSQL · Interfaz · Servidor |
| Estado | Implementado |

**Flujo principal.** Activar detección o solicitar olvido → Retirar zona guardada.

**Flujos alternativos.** Si no se cumple «Olvidar zona» → obtener coordenadas con permiso; validar rango y localizar municipio; registrar zona y cambio. Si no se cumple «Punto reconocido» → devolver zona vacía.

**Excepciones.** Un punto válido fuera de la cartografía devuelve zona nula. Las coordenadas no finitas o fuera de rango se rechazan.

![Figura 11. Detección y olvido de zona](03_diagramas_svg/DA-011_deteccion_y_olvido_de_zona.svg)

Figura 11. DA-011 · Detección y olvido de zona. [Fuente editable](02_diagramas_fuente/modulos/acceso_y_cuenta/DA-011_deteccion_y_olvido_de_zona.puml) · [Imagen PNG](04_diagramas_png/DA-011_deteccion_y_olvido_de_zona.png)

**Explicación y reglas.** El servidor ubica el punto mediante límites municipales locales. Guarda la zona administrativa y limita los avisos que produce un cambio.

**Responsabilidades.** Usuario — Activar detección o solicitar olvido / PostgreSQL — Retirar zona guardada, Registrar zona y cambio / Interfaz — Obtener coordenadas con permiso / Servidor — Validar rango y localizar municipio, Devolver zona vacía

**Implementación.** `app/api/ubicacion/route.ts:15 (GET)` · `app/api/ubicacion/route.ts:26 (POST)` · `app/api/ubicacion/route.ts:48 (DELETE)` · `lib/ubicacion/zona-por-coordenadas.ts:36 (zonaPorCoordenadas)`

<a id="da-012"></a>

### DA-012 · Solicitud y ejecución de baja

**Objetivo.** Ejecutar la baja respetando el plazo de cancelación y el destino elegido para los aportes.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Acceso y cuenta · Principal |
| Actores | Usuario |
| Precondición | Titular autenticado para la solicitud |
| Entradas | Confirmación ELIMINAR, prueba requerida y destino de aportes |
| Salidas y postcondición | Baja programada, cancelada o ejecutada |
| Dependencias y carriles | Usuario · Servidor · PostgreSQL · Planificador |
| Estado | Implementado |

**Flujo principal.** Confirmar baja y destino de aportes → Validar titularidad y confirmación → Programar baja y tratar campañas propias → Cerrar sesión → Cancelar baja pendiente.

**Flujos alternativos.** Si no se cumple «Vuelve a entrar dentro del plazo» → detectar cuenta vencida; aplicar destino de aportes y baja definitiva.

**Excepciones.** Sin la palabra ELIMINAR o sin destino admisible se devuelve 400. Si la cuenta tiene contraseña se exige confirmarla.

![Figura 12. Solicitud y ejecución de baja](03_diagramas_svg/DA-012_solicitud_y_ejecucion_de_baja.svg)

Figura 12. DA-012 · Solicitud y ejecución de baja. [Fuente editable](02_diagramas_fuente/modulos/acceso_y_cuenta/DA-012_solicitud_y_ejecucion_de_baja.puml) · [Imagen PNG](04_diagramas_png/DA-012_solicitud_y_ejecucion_de_baja.png)

**Explicación y reglas.** Al solicitar la baja se cierran sesiones y se trata el estado de las campañas propias. El plazo es de 30 días. Al vencer se vacía la fila personal y se conserva su clave. Un aporte aceptado ya publicado se anonimiza incluso si se solicitó eliminarlo.

**Responsabilidades.** Usuario — Confirmar baja y destino de aportes / Servidor — Validar titularidad y confirmación, Cerrar sesión / PostgreSQL — Programar baja y tratar campañas propias, Cancelar baja pendiente, Aplicar destino de aportes y baja definitiva / Planificador — Detectar cuenta vencida

**Implementación.** `app/api/usuarios/[id]/route.ts:286 (DELETE)` · `lib/usuarios/baja.ts:108 (solicitarBaja)` · `lib/usuarios/baja.ts:187 (ejecutarBajasVencidas)` · `lib/usuarios/baja.ts:168 (cancelarBajaSiPendiente)` · `lib/usuarios/baja-opciones.ts:9 (MINUTOS_DE_GRACIA)` · `app/baja-solicitada/page.tsx:36 (BajaSolicitadaPage)` · `app/(dashboard)/cuenta/eliminar/page.tsx:21 (EliminarCuentaPage)`

<a id="da-013"></a>

### DA-013 · Cierre y consulta de la sesión personal

**Objetivo.** Resolver la identidad personal actual o terminar su acceso desde el navegador.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Acceso y cuenta · Principal |
| Actores | Usuario |
| Precondición | Consulta de identidad o solicitud de salida de la zona personal |
| Entradas | Cookie de sesión personal y operación solicitada |
| Salidas y postcondición | Identidad recuperada, ausencia de usuario o sesión cerrada |
| Dependencias y carriles | Usuario · Servidor · Interfaz |
| Estado | Implementado |

**Flujo principal.** Consultar sesión o salir → Destruir sesión personal y retirar cookie → Volver al acceso desde la interfaz.

**Flujos alternativos.** Si no se cumple «Cerrar sesión» → resolver identidad vigente; entregar datos de sesión. Si no se cumple «Usuario disponible» → informar ausencia de usuario.

**Excepciones.** Sin identidad vigente, la consulta de sesión comunica que la persona debe entrar. Una salida con error del servidor no confirma el cierre.

![Figura 13. Cierre y consulta de la sesión personal](03_diagramas_svg/DA-013_cierre_y_consulta_de_la_sesion_personal.svg)

Figura 13. DA-013 · Cierre y consulta de la sesión personal. [Fuente editable](02_diagramas_fuente/modulos/acceso_y_cuenta/DA-013_cierre_y_consulta_de_la_sesion_personal.puml) · [Imagen PNG](04_diagramas_png/DA-013_cierre_y_consulta_de_la_sesion_personal.png)

**Explicación y reglas.** La identidad se resuelve en el servidor y considera caducidad y sanciones. La salida destruye la sesión personal y retira la cookie.

**Responsabilidades.** Usuario — Consultar sesión o salir / Servidor — Destruir sesión personal y retirar cookie, Resolver identidad vigente, Entregar datos de sesión, Informar ausencia de usuario / Interfaz — Volver al acceso desde la interfaz

**Implementación.** `app/api/auth/logout/route.ts:6 (POST)` · `app/api/auth/sesion/route.ts:7 (GET)` · `lib/session.ts:86 (getSessionUser)` · `lib/session.ts:193 (destroySession)`

<a id="da-071"></a>

### DA-071 · Control de acceso de una cuenta bloqueada

**Objetivo.** Encauzar a una persona con sanción vigente hacia la consulta de su situación.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Acceso y cuenta · Principal |
| Actores | Usuario |
| Precondición | Solicitud a la zona personal con o sin sesión vigente |
| Entradas | Sesión, sanciones activas y decisión apelable |
| Salidas y postcondición | Acceso personal, redirección a entrar o pantalla de bloqueo |
| Dependencias y carriles | Usuario · Servidor · Interfaz |
| Estado | Implementado |

**Flujo principal.** Solicitar zona personal → Recuperar usuario habilitado → Abrir zona personal.

**Flujos alternativos.** Si no se cumple «Identidad disponible» → consultar bloqueo de la sesión; mostrar causa y decisiones apelables. Si no se cumple «Sanción bloqueante» → redirigir al inicio de sesión.

**Excepciones.** Sin sesión o sanción identificable, la pantalla de bloqueo redirige a inicio o acceso según la identidad disponible.

![Figura 71. Control de acceso de una cuenta bloqueada](03_diagramas_svg/DA-071_control_de_acceso_de_una_cuenta_bloqueada.svg)

Figura 71. DA-071 · Control de acceso de una cuenta bloqueada. [Fuente editable](02_diagramas_fuente/modulos/acceso_y_cuenta/DA-071_control_de_acceso_de_una_cuenta_bloqueada.puml) · [Imagen PNG](04_diagramas_png/DA-071_control_de_acceso_de_una_cuenta_bloqueada.png)

**Explicación y reglas.** Una cuenta bloqueada puede conocer el motivo y tramitar una apelación dentro de sus reglas. Al restaurarse su acceso, el destino se vuelve a resolver.

**Responsabilidades.** Usuario — Solicitar zona personal / Servidor — Recuperar usuario habilitado, Consultar bloqueo de la sesión / Interfaz — Abrir zona personal, Mostrar causa y decisiones apelables, Redirigir al inicio de sesión

**Implementación.** `lib/session.ts:186 (exigirUsuario)` · `lib/session.ts:168 (obtenerBloqueoDeLaSesion)` · `app/cuenta-bloqueada/page.tsx:20 (CuentaBloqueadaPage)` · `lib/apelaciones/acciones.ts:22 (apelar)`

<a id="da-014"></a>

### DA-014 · Exploración de campañas y fichas públicas

**Objetivo.** Encontrar campañas accesibles y consultar su ficha a partir de los criterios de búsqueda.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Exploración y comunidad · Principal |
| Actores | Visitante, Usuario |
| Precondición | Campañas disponibles para el alcance solicitado |
| Entradas | Texto, temas, filtros, orden, página o identificador |
| Salidas y postcondición | Listado filtrado, ficha o sugerencias de campañas |
| Dependencias y carriles | Visitante · Interfaz · Servidor · PostgreSQL |
| Estado | Implementado |

**Flujo principal.** Elegir búsqueda o ficha → Enviar filtros o identificador → Resolver ámbito y criterios de visibilidad → Seleccionar campañas y atributos relacionados → Mostrar lista o detalle y similares cuando proceda.

**Flujos alternativos.** Si no se cumple «Coincidencias visibles» → presentar lista vacía o recurso ausente.

**Excepciones.** Un detalle fuera de la condición de visibilidad se trata como recurso ausente. Una búsqueda sin coincidencias produce una colección vacía.

![Figura 14. Exploración de campañas y fichas públicas](03_diagramas_svg/DA-014_exploracion_de_campanas_y_fichas_publicas.svg)

Figura 14. DA-014 · Exploración de campañas y fichas públicas. [Fuente editable](02_diagramas_fuente/modulos/exploracion_y_comunidad/DA-014_exploracion_de_campanas_y_fichas_publicas.puml) · [Imagen PNG](04_diagramas_png/DA-014_exploracion_de_campanas_y_fichas_publicas.png)

**Explicación y reglas.** Las condiciones de visibilidad dependen del estado y de la relación con la campaña. La zona personal incorpora campañas propias, guardadas y sugeridas según la consulta.

**Responsabilidades.** Visitante — Elegir búsqueda o ficha / Interfaz — Enviar filtros o identificador, Mostrar lista o detalle y similares cuando proceda, Presentar lista vacía o recurso ausente / Servidor — Resolver ámbito y criterios de visibilidad / PostgreSQL — Seleccionar campañas y atributos relacionados

**Implementación.** `app/api/explorar/campanas/route.ts:6 (GET)` · `app/api/campanas/route.ts:189 (GET)` · `app/api/campanas/[id]/route.ts:164 (GET)` · `app/api/campanas/[id]/similares/route.ts:13 (GET)` · `app/explorar/page.tsx:48 (ExplorarCampanasPage)` · `lib/campanas/publicas.ts:116 (buscarCampanasParaExplorar)` · `app/(dashboard)/campanas/page.tsx:147 (CampanasPage)` · `app/(dashboard)/campanas/[id]/page.tsx:48 (CampaignDetailPage)` · `app/explorar/tematica/[slug]/page.tsx:75 (CampanasDeTematicaPage)`

<a id="da-015"></a>

### DA-015 · Aportes de la comunidad

**Objetivo.** Hacer visibles aportes aceptados conforme al criterio público de la galería.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Exploración y comunidad · Principal |
| Actores | Visitante |
| Precondición | Portada o galería pública |
| Entradas | Límite de la vista y estado de campaña y aporte |
| Salidas y postcondición | Galería de aportes aceptados con acceso al contenido visible |
| Dependencias y carriles | Visitante · PostgreSQL · Interfaz |
| Estado | Implementado |

**Flujo principal.** Abrir portada o comunidad → Filtrar aceptados de campañas activas, pausadas o finalizadas → Excluir archivos retirados y ordenar por fecha → Mostrar contenido y abrir adjunto si existe.

**Flujos alternativos.** Si no se cumple «Hay aportes visibles» → presentar la vista sin resultados.

**Excepciones.** Un archivo retirado y un aporte pendiente o rechazado quedan fuera de la selección pública.

![Figura 15. Aportes de la comunidad](03_diagramas_svg/DA-015_aportes_de_la_comunidad.svg)

Figura 15. DA-015 · Aportes de la comunidad. [Fuente editable](02_diagramas_fuente/modulos/exploracion_y_comunidad/DA-015_aportes_de_la_comunidad.puml) · [Imagen PNG](04_diagramas_png/DA-015_aportes_de_la_comunidad.png)

**Explicación y reglas.** La consulta excluye archivos borrados. La galería no requiere una decisión de publicación de datos abiertos.

**Responsabilidades.** Visitante — Abrir portada o comunidad / PostgreSQL — Filtrar aceptados de campañas activas, pausadas o finalizadas, Excluir archivos retirados y ordenar por fecha / Interfaz — Mostrar contenido y abrir adjunto si existe, Presentar la vista sin resultados

**Implementación.** `app/page.tsx:223 (LandingPage)` · `app/comunidad/page.tsx:26 (AportesDeLaComunidadPage)` · `lib/aportes/comunidad.ts:38 (aportesDeLaComunidad)` · `lib/aportes/comunidad.ts:67 (esAporteDeLaComunidad)`

<a id="da-018"></a>

### DA-018 · Creación y envío a revisión

**Objetivo.** Registrar las condiciones de una campaña y decidir cuándo someterla a revisión.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Campañas · Principal |
| Actores | Creador |
| Precondición | Sesión con permiso de creador |
| Entradas | Ficha, propósito, fechas, ámbito, cuota, meta, tipos, acuerdos y banner opcional |
| Salidas y postcondición | Borrador persistido o campaña en revisión |
| Dependencias y carriles | Creador · Servidor · PostgreSQL · Interfaz |
| Estado | Implementado |

**Flujo principal.** Completar pasos de campaña → Interpretar formulario o JSON y validar rol → Comprobar cola, propósito, vigencia, metas y cobertura → Resolver temática, organización y listas → Insertar campaña y relaciones en transacción → Confirmar alta y comunicar resultado.

**Flujos alternativos.** Si no se cumple «Enviar a revisión» → aplicar requisitos de borrador. Si no se cumple «Validación satisfactoria» → mostrar validación pendiente.

**Excepciones.** La cola admite cinco campañas en revisión por creador. Un banner inválido o una meta incompatible impiden el envío.

![Figura 18. Creación y envío a revisión](03_diagramas_svg/DA-018_creacion_y_envio_a_revision.svg)

Figura 18. DA-018 · Creación y envío a revisión. [Fuente editable](02_diagramas_fuente/modulos/campanas/DA-018_creacion_y_envio_a_revision.puml) · [Imagen PNG](04_diagramas_png/DA-018_creacion_y_envio_a_revision.png)

**Explicación y reglas.** El estado solicitado determina qué campos son obligatorios. Los tipos, las cuotas y las secciones de checklist se guardan junto con la campaña. Un banner nuevo requiere saneamiento.

**Responsabilidades.** Creador — Completar pasos de campaña / Servidor — Interpretar formulario o JSON y validar rol, Comprobar cola, propósito, vigencia, metas y cobertura, Aplicar requisitos de borrador, Resolver temática, organización y listas, Confirmar alta y comunicar resultado / PostgreSQL — Insertar campaña y relaciones en transacción / Interfaz — Mostrar validación pendiente

**Implementación.** `app/api/campanas/route.ts:408 (POST)` · `lib/campanas/cola-de-revision.ts:6 (MAX_CAMPANAS_EN_REVISION)` · `lib/campanas/checklist.ts:21 (tipoDeSeccion)` · `app/(dashboard)/mis-campanas/nueva/NuevaCampanaForm.tsx:292 (NuevaCampanaForm)` · `app/(dashboard)/mis-campanas/nueva/page.tsx:11 (NuevaCampanaPage)`

<a id="da-019"></a>

### DA-019 · Edición y transiciones del creador

**Objetivo.** Permitir ajustes compatibles con el ciclo de vida de una campaña propia.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Campañas · Principal |
| Actores | Creador |
| Precondición | Propiedad de la campaña |
| Entradas | Cambios parciales o ficha completa, estado solicitado y banner opcional |
| Salidas y postcondición | Datos modificados, reenvío a supervisión o transición válida |
| Dependencias y carriles | Creador · Servidor · PostgreSQL · Interfaz |
| Estado | Implementado |

**Flujo principal.** Abrir campaña propia y proponer ajustes → Leer estado, autoría y origen de pausa → Validar campos permitidos, fechas y cuotas → Actualizar ficha y relaciones afectadas → Renovar enlace o avisar según transición.

**Flujos alternativos.** Si no se cumple «Operación admitida para ese estado» → mostrar conflicto o restricción del estado.

**Excepciones.** Una transición no permitida o una fecha vencida bloquean el cambio. La edición completa tiene estados admitidos propios.

![Figura 19. Edición y transiciones del creador](03_diagramas_svg/DA-019_edicion_y_transiciones_del_creador.svg)

Figura 19. DA-019 · Edición y transiciones del creador. [Fuente editable](02_diagramas_fuente/modulos/campanas/DA-019_edicion_y_transiciones_del_creador.puml) · [Imagen PNG](04_diagramas_png/DA-019_edicion_y_transiciones_del_creador.png)

**Explicación y reglas.** Una pausa impuesta por supervisión restringe las acciones del creador. La reactivación de una campaña terminada tiene campos y fechas permitidos específicos.

**Responsabilidades.** Creador — Abrir campaña propia y proponer ajustes / Servidor — Leer estado, autoría y origen de pausa, Validar campos permitidos, fechas y cuotas, Renovar enlace o avisar según transición / PostgreSQL — Actualizar ficha y relaciones afectadas / Interfaz — Mostrar conflicto o restricción del estado

**Implementación.** `app/api/campanas/[id]/route.ts:215 (PATCH)` · `app/api/campanas/[id]/route.ts:992 (PUT)` · `lib/campanas/estado-del-creador.ts:113 (colaDeRevisionLlena)` · `lib/campanas/pausa.ts:17 (MAXIMO_MOTIVO_DE_SUPERVISION)` · `app/(dashboard)/mis-campanas/page.tsx:211 (MisCampanasPage)` · `app/(dashboard)/mis-campanas/[id]/page.tsx:73 (DetalleDeMisCampanasPage)`

<a id="da-020"></a>

### DA-020 · Eliminación de campaña

**Objetivo.** Retirar una campaña elegible sin dejar sus relaciones funcionales activas.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Campañas · Principal |
| Actores | Creador |
| Precondición | Campaña propia existente |
| Entradas | Identificador y nombre escrito como confirmación |
| Salidas y postcondición | Campaña retirada y dependencias eliminadas |
| Dependencias y carriles | Creador · PostgreSQL · MinIO · Servidor |
| Estado | Implementado |

**Flujo principal.** Escribir el nombre y confirmar → Bloquear y comprobar campaña propia → Reunir rutas y participantes y borrar en cascada → Confirmar transacción → Borrar objetos disponibles → Registrar resultado y avisar a participantes.

**Flujos alternativos.** Si no se cumple «Nombre y regla de borrado válidos» → revertir y responder con causa.

**Excepciones.** Escribir un nombre diferente impide el borrado. Un fallo al limpiar un objeto posterior al COMMIT puede dejarlo huérfano.

![Figura 20. Eliminación de campaña](03_diagramas_svg/DA-020_eliminacion_de_campana.svg)

Figura 20. DA-020 · Eliminación de campaña. [Fuente editable](02_diagramas_fuente/modulos/campanas/DA-020_eliminacion_de_campana.puml) · [Imagen PNG](04_diagramas_png/DA-020_eliminacion_de_campana.png)

**Explicación y reglas.** Se admite una campaña no finalizada que sea borrador o carezca de aportes aceptados y rechazados. La limpieza de objetos ocurre después de confirmar la transacción.

**Responsabilidades.** Creador — Escribir el nombre y confirmar / PostgreSQL — Bloquear y comprobar campaña propia, Reunir rutas y participantes y borrar en cascada, Confirmar transacción / MinIO — Borrar objetos disponibles / Servidor — Registrar resultado y avisar a participantes, Revertir y responder con causa

**Implementación.** `app/api/campanas/[id]/route.ts:194 (DELETE)` · `lib/campanas/eliminar.ts:33 (eliminarCampana)` · `lib/campanas/eliminar.ts:26 (sqlPuedeEliminar)`

<a id="da-021"></a>

### DA-021 · Compartir campaña y controlar enlaces

**Objetivo.** Distribuir una campaña mediante enlace, imagen o QR y gobernar la participación sin cuenta.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Campañas · Principal |
| Actores | Usuario, Creador |
| Precondición | Campaña accesible para la operación solicitada |
| Entradas | Campaña, formato QR, cambio de permiso o porcentaje anónimo |
| Salidas y postcondición | Enlace, QR, banner de vista previa o configuración actualizada |
| Dependencias y carriles | Interfaz · Servidor · PostgreSQL |
| Estado | Implementado |

**Flujo principal.** Abrir opciones para compartir → Verificar autoría y requisitos de la acción → Rotar enlace o guardar permiso y porcentaje.

**Flujos alternativos.** Si no se cumple «Cambiar configuración o regenerar» → buscar campaña y recurso visible; entregar enlace, QR o imagen solicitada. Si no se cumple «Recurso disponible» → mostrar indisponibilidad del recurso.

**Excepciones.** Un QR de enlace vencido devuelve 410. Regenerar exige campaña activa propia.

![Figura 21. Compartir campaña y controlar enlaces](03_diagramas_svg/DA-021_compartir_campana_y_controlar_enlaces.svg)

Figura 21. DA-021 · Compartir campaña y controlar enlaces. [Fuente editable](02_diagramas_fuente/modulos/campanas/DA-021_compartir_campana_y_controlar_enlaces.puml) · [Imagen PNG](04_diagramas_png/DA-021_compartir_campana_y_controlar_enlaces.png)

**Explicación y reglas.** El creador puede regenerar el enlace de una campaña activa. Se distingue entre un enlace inexistente y uno caducado. El porcentaje configurable va de 1 a 100, con 10 por defecto.

**Responsabilidades.** Interfaz — Abrir opciones para compartir, Mostrar indisponibilidad del recurso / Servidor — Verificar autoría y requisitos de la acción, Buscar campaña y recurso visible, Entregar enlace, QR o imagen solicitada / PostgreSQL — Rotar enlace o guardar permiso y porcentaje

**Implementación.** `app/api/campanas/[id]/enlace/route.ts:24 (GET)` · `app/api/campanas/[id]/enlace/route.ts:67 (POST)` · `app/api/campanas/[id]/enlace/route.ts:104 (PATCH)` · `app/api/campanas/[id]/qr/route.ts:17 (GET)` · `app/api/campanas/[id]/banner/route.ts:17 (GET)` · `app/api/campanas/[id]/banner/vista-previa/route.ts:16 (GET)` · `lib/campanas/enlaces.ts:86 (obtenerCampanaParaCompartir)`

<a id="da-023"></a>

### DA-023 · Inscripción y acuerdos de participación

**Objetivo.** Registrar la aceptación de los acuerdos antes de participar en una campaña.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Campañas · Principal |
| Actores | Aportador |
| Precondición | Sesión con permiso de aportar |
| Entradas | Campaña, aceptación de acuerdos y temática opcional |
| Salidas y postcondición | Inscripción y posible incorporación del interés |
| Dependencias y carriles | Aportador · Servidor · PostgreSQL · Interfaz |
| Estado | Implementado |

**Flujo principal.** Aceptar acuerdos → Validar rol, acuerdos, estado y baneo → Registrar inscripción → Evaluar sugerencia de interés → Verificar temática vigente y añadir interés.

**Flujos alternativos.** Si no se cumple «Acepta una sugerencia disponible» → continuar con inscripción. Si no se cumple «Puede inscribirse» → mostrar impedimento para participar.

**Excepciones.** La autoría propia o el baneo impiden inscribirse. Una sugerencia ya desactualizada puede producir conflicto al guardar el interés.

![Figura 23. Inscripción y acuerdos de participación](03_diagramas_svg/DA-023_inscripcion_y_acuerdos_de_participacion.svg)

Figura 23. DA-023 · Inscripción y acuerdos de participación. [Fuente editable](02_diagramas_fuente/modulos/campanas/DA-023_inscripcion_y_acuerdos_de_participacion.puml) · [Imagen PNG](04_diagramas_png/DA-023_inscripcion_y_acuerdos_de_participacion.png)

**Explicación y reglas.** Se permite inscribir en estado activo o pausado. Se comprueban la autoría ajena y el baneo local. La sugerencia de interés exige otra decisión del usuario.

**Responsabilidades.** Aportador — Aceptar acuerdos / Servidor — Validar rol, acuerdos, estado y baneo, Evaluar sugerencia de interés / PostgreSQL — Registrar inscripción, Verificar temática vigente y añadir interés / Interfaz — Continuar con inscripción, Mostrar impedimento para participar

**Implementación.** `app/api/campanas/[id]/inscripcion/route.ts:12 (POST)` · `app/api/campanas/[id]/inscripcion/route.ts:43 (PATCH)` · `lib/campanas/inscripciones.ts:76 (inscribir)` · `lib/campanas/inscripciones.ts:35 (agregarInteresDeLaInscripcion)`

<a id="da-024"></a>

### DA-024 · Equipo revisor e invitaciones

**Objetivo.** Delegar revisión a personas invitadas y gestionar la vigencia de su asignación.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Campañas · Principal |
| Actores | Creador, Usuario, Revisor |
| Precondición | Campaña propia para gestionar el equipo o invitación propia pendiente para responder |
| Entradas | Persona candidata, campaña, respuesta o revocación |
| Salidas y postcondición | Invitación pendiente, aceptada, rechazada o retirada |
| Dependencias y carriles | Creador · Servidor · PostgreSQL · Interfaz |
| Estado | Implementado |

**Flujo principal.** Consultar equipo y seleccionar persona → Verificar autoría y elegibilidad → Quitar asignación y registrar acción.

**Flujos alternativos.** Si no se cumple «Retirar integrante» → guardar invitación pendiente; notificar invitación; recibir decisión del destinatario. Si no se cumple «Acepta» → marcar rechazo y retirar notificación.

**Excepciones.** Un invitado no puede resolver invitaciones ajenas. La eliminación de un revisor exige facultad sobre esa campaña.

![Figura 24. Equipo revisor e invitaciones](03_diagramas_svg/DA-024_equipo_revisor_e_invitaciones.svg)

Figura 24. DA-024 · Equipo revisor e invitaciones. [Fuente editable](02_diagramas_fuente/modulos/campanas/DA-024_equipo_revisor_e_invitaciones.puml) · [Imagen PNG](04_diagramas_png/DA-024_equipo_revisor_e_invitaciones.png)

**Explicación y reglas.** El creador busca candidatos y controla la asignación por campaña. La respuesta se procesa sobre la notificación de su destinatario y se comunica al creador.

**Responsabilidades.** Creador — Consultar equipo y seleccionar persona / Servidor — Verificar autoría y elegibilidad, Notificar invitación, Avisar al creador / PostgreSQL — Quitar asignación y registrar acción, Guardar invitación pendiente, Confirmar asignación y agregar rol, Marcar rechazo y retirar notificación / Interfaz — Recibir decisión del destinatario

**Implementación.** `app/api/usuarios/route.ts:200 (GET)` · `app/api/campanas/[id]/revisores/route.ts:18 (GET)` · `app/api/campanas/[id]/revisores/route.ts:68 (POST)` · `app/api/campanas/[id]/revisores/route.ts:136 (DELETE)` · `app/api/notificaciones/[id]/aceptar/route.ts:11 (POST)` · `app/api/notificaciones/[id]/rechazar/route.ts:13 (POST)` · `lib/campanas/revisores.ts:18 (quitarRevisor)` · `app/(dashboard)/mis-campanas/[id]/aportes/agregar-revisor/page.tsx:38 (AgregarRevisorPage)` · `app/(dashboard)/mis-campanas/[id]/aportes/revisores/page.tsx:39 (RevisoresDeCampanaPage)`

<a id="da-025"></a>

### DA-025 · Baneos locales de cuenta o dispositivo

**Objetivo.** Restringir o restablecer la participación de una cuenta o dispositivo en una campaña concreta.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Campañas · Principal |
| Actores | Creador |
| Precondición | Creador de la campaña |
| Entradas | Aporte y motivo, o identificador del bloqueo a retirar |
| Salidas y postcondición | Restricción local establecida o retirada |
| Dependencias y carriles | Creador · Servidor · PostgreSQL |
| Estado | Implementado |

**Flujo principal.** Consultar bloqueos o seleccionar aporte → Verificar propiedad de campaña → Retirar baneo de cuenta o dispositivo → Auditar la modificación.

**Flujos alternativos.** Si no se cumple «Levantar bloqueo» → verificar aporte asociado y motivo; registrar bloqueo para su dispositivo identificable. Si no se cumple «Aporte sin cuenta» → registrar baneo del participante.

**Excepciones.** Un aporte anónimo sin dispositivo identificable impide imponerle el bloqueo local. La retirada exige identificar la restricción correcta.

![Figura 25. Baneos locales de cuenta o dispositivo](03_diagramas_svg/DA-025_baneos_locales_de_cuenta_o_dispositivo.svg)

Figura 25. DA-025 · Baneos locales de cuenta o dispositivo. [Fuente editable](02_diagramas_fuente/modulos/campanas/DA-025_baneos_locales_de_cuenta_o_dispositivo.puml) · [Imagen PNG](04_diagramas_png/DA-025_baneos_locales_de_cuenta_o_dispositivo.png)

**Explicación y reglas.** La lista distingue cuentas y dispositivos. El bloqueo local afecta la participación en esa campaña.

**Responsabilidades.** Creador — Consultar bloqueos o seleccionar aporte / Servidor — Verificar propiedad de campaña, Verificar aporte asociado y motivo, Auditar la modificación / PostgreSQL — Retirar baneo de cuenta o dispositivo, Registrar bloqueo para su dispositivo identificable, Registrar baneo del participante

**Implementación.** `app/api/campanas/[id]/baneos/route.ts:31 (GET)` · `app/api/campanas/[id]/baneos/route.ts:51 (POST)` · `app/api/campanas/[id]/baneos/route.ts:120 (DELETE)` · `lib/campanas/baneos.ts:17 (estaBaneadoDeCampana)` · `lib/aportes/sanciones-anonimas.ts:31 (bloqueoDelDispositivo)`

<a id="da-026"></a>

### DA-026 · Activación programada y cierre por fecha

**Objetivo.** Hacer efectivas las fechas programadas y abrir el circuito posterior al cierre.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Campañas · Principal |
| Actores | Planificador |
| Precondición | Campañas aceptadas o activas con fechas evaluables |
| Entradas | Hora de inicio y de cierre, estado actual y reloj |
| Salidas y postcondición | Campañas activadas o finalizadas y datos por decidir |
| Dependencias y carriles | Planificador · PostgreSQL · Servidor |
| Estado | Implementado |

**Flujo principal.** Disparar ciclo de campañas → Activar aceptadas que cumplen fecha y condiciones → Tramitar enlaces y avisos de activación → Finalizar activas con plazo vencido → Tramitar avisos de cierre → Identificar campañas terminadas con datos por decidir.

**Flujos alternativos.** El tramo representado tiene una sola salida normal.

**Excepciones.** Sin candado, el ciclo omite la ejecución. Un error del grupo se registra para que pueda ejecutarse en el siguiente intervalo.

![Figura 26. Activación programada y cierre por fecha](03_diagramas_svg/DA-026_activacion_programada_y_cierre_por_fecha.svg)

Figura 26. DA-026 · Activación programada y cierre por fecha. [Fuente editable](02_diagramas_fuente/modulos/campanas/DA-026_activacion_programada_y_cierre_por_fecha.puml) · [Imagen PNG](04_diagramas_png/DA-026_activacion_programada_y_cierre_por_fecha.png)

**Explicación y reglas.** Las lecturas de campañas también actualizan los estados temporales. Finalizar no publica datos. El ciclo de instrumentación comprueba después qué decisiones de datos están pendientes.

**Responsabilidades.** Planificador — Disparar ciclo de campañas / PostgreSQL — Activar aceptadas que cumplen fecha y condiciones, Finalizar activas con plazo vencido, Identificar campañas terminadas con datos por decidir / Servidor — Tramitar enlaces y avisos de activación, Tramitar avisos de cierre

**Implementación.** `lib/campaign-date.ts:158 (activateScheduledCampaigns)` · `lib/campaign-date.ts:225 (finalizeExpiredCampaigns)` · `instrumentation-node.ts:47 (programarEstadosDeCampanas)` · `lib/supervision/datos-abiertos.ts:32 (marcarDatosPorDecidir)`

<a id="da-027"></a>

### DA-027 · Captura de aporte con cuenta

**Objetivo.** Incorporar una observación de campo de una persona inscrita y asociarla con su progreso.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Aportes y revisión · Principal |
| Actores | Aportador |
| Precondición | Sesión con permiso de aportar y acuerdos de participación exigidos |
| Entradas | Campaña, descripción, contenido, características y enlace opcional |
| Salidas y postcondición | Aporte pendiente y resumen de envío cuando está disponible |
| Dependencias y carriles | Aportador · Servidor · PostgreSQL · Interfaz |
| Estado | Implementado |

**Flujo principal.** Preparar texto o archivo y respuestas → Validar formulario, campaña, acuerdos y cuotas → Preparar contenido y guardar adjunto si existe → Insertar con control de cuota y asociar respuestas → Actualizar racha, misiones y reto → Mostrar confirmación y resumen disponible.

**Flujos alternativos.** Si no se cumple «Admisible» → mostrar causa de rechazo del envío.

**Excepciones.** Un cuerpo excesivo devuelve 413. La inserción puede quedarse sin cupo aunque la comprobación inicial lo haya permitido.

![Figura 27. Captura de aporte con cuenta](03_diagramas_svg/DA-027_captura_de_aporte_con_cuenta.svg)

Figura 27. DA-027 · Captura de aporte con cuenta. [Fuente editable](02_diagramas_fuente/modulos/aportes_y_revision/DA-027_captura_de_aporte_con_cuenta.puml) · [Imagen PNG](04_diagramas_png/DA-027_captura_de_aporte_con_cuenta.png)

**Explicación y reglas.** Se comprueban el estado activo, la autoría ajena, los bloqueos y las cuotas globales y por tipo. La inserción vuelve a controlar los límites para envíos simultáneos.

**Responsabilidades.** Aportador — Preparar texto o archivo y respuestas / Servidor — Validar formulario, campaña, acuerdos y cuotas, Preparar contenido y guardar adjunto si existe, Actualizar racha, misiones y reto / PostgreSQL — Insertar con control de cuota y asociar respuestas / Interfaz — Mostrar confirmación y resumen disponible, Mostrar causa de rechazo del envío

**Implementación.** `app/api/aportes/route.ts:164 (POST)` · `lib/aportes/archivo.ts:13 (MIME_DOCX)` · `lib/aportes/acuerdos-previos.ts:4 (guardarAcuerdosPrevios)` · `lib/gamificacion/resumen-del-envio.ts:63 (armarResumenDelEnvio)` · `app/(dashboard)/campanas/[id]/aportar/page.tsx:51 (AportarPage)`

<a id="da-028"></a>

### DA-028 · Captura sin cuenta

**Objetivo.** Recibir información sin cuenta bajo límites de participación y consentimiento.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Aportes y revisión · Principal |
| Actores | Visitante |
| Precondición | Acceso sin sesión a una campaña que admite colaboración anónima |
| Entradas | Enlace vigente o id público, consentimiento, texto o archivo y referencia de dispositivo |
| Salidas y postcondición | Aporte sin usuario asociado y, cuando procede, cookie de dispositivo |
| Dependencias y carriles | Visitante · Servidor · PostgreSQL · Interfaz |
| Estado | Implementado |

**Flujo principal.** Abrir invitación o ficha de participación → Validar ausencia de sesión y consentimiento → Resolver origen, estado, permiso y cupo → Validar contenido y guardar adjunto cuando procede → Revalidar límites al insertar aporte sin cuenta → Devolver resultado y asociar dispositivo nuevo.

**Flujos alternativos.** Si no se cumple «Dispositivo, frecuencia y tipo permitidos» → indicar espera, bloqueo o cuota agotada.

**Excepciones.** Una sesión activa produce conflicto al intentar la vía anónima. Un dispositivo bloqueado recibe denegación y los límites temporales pueden devolver 429.

![Figura 28. Captura sin cuenta](03_diagramas_svg/DA-028_captura_sin_cuenta.svg)

Figura 28. DA-028 · Captura sin cuenta. [Fuente editable](02_diagramas_fuente/modulos/aportes_y_revision/DA-028_captura_sin_cuenta.puml) · [Imagen PNG](04_diagramas_png/DA-028_captura_sin_cuenta.png)

**Explicación y reglas.** Ambas puertas de entrada comparten servicio. Se consideran pendientes y aceptados para el cupo anónimo. La espera y los límites por red y por dispositivo son independientes.

**Responsabilidades.** Visitante — Abrir invitación o ficha de participación / Servidor — Validar ausencia de sesión y consentimiento, Resolver origen, estado, permiso y cupo, Validar contenido y guardar adjunto cuando procede, Devolver resultado y asociar dispositivo nuevo / PostgreSQL — Revalidar límites al insertar aporte sin cuenta / Interfaz — Indicar espera, bloqueo o cuota agotada

**Implementación.** `app/api/c/[token]/aportes/route.ts:11 (POST)` · `app/api/campanas/[id]/aporte-sin-cuenta/route.ts:10 (POST)` · `lib/campanas/aporte-anonimo-http.ts:22 (responderAporteAnonimo)` · `lib/campanas/aportes-anonimos.ts:227 (enviarAporteAnonimo)` · `lib/campanas/tope-anonimos.ts:13 (PORCENTAJE_ANONIMOS_POR_DEFECTO)` · `app/c/[token]/page.tsx:62 (EnlacePublicoPage)` · `app/participa/[id]/page.tsx:23 (ParticipaSinCuentaPage)`

<a id="da-029"></a>

### DA-029 · Saneamiento y almacenamiento de archivos

**Objetivo.** Transformar un archivo admisible en un objeto utilizable por el servicio de aportes.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Aportes y revisión · Principal |
| Actores | Aportador, Visitante |
| Precondición | Contenido recibido por una ruta de captura o reemplazo |
| Entradas | Archivo y tipos autorizados |
| Salidas y postcondición | Contenido validado con ruta de objeto o error de formato |
| Dependencias y carriles | Servidor · MinIO |
| Estado | Implementado |

**Flujo principal.** Determinar tipo permitido y límite → Leer contenido y verificar firma o texto → Procesar imagen, documento, audio o vídeo según tipo → Guardar bytes preparados y devolver ruta.

**Flujos alternativos.** Si no se cumple «Formato reconocido» → rechazar contenido incompatible. Si no se cumple «Tipo y tamaño admisibles» → rechazar antes del almacenamiento.

**Excepciones.** Un tipo declarado incompatible con el contenido o con la campaña se rechaza antes de guardar. Audio, vídeo y XLS antiguo tienen tratamiento distinto de imagen y Office moderno.

![Figura 29. Saneamiento y almacenamiento de archivos](03_diagramas_svg/DA-029_saneamiento_y_almacenamiento_de_archivos.svg)

Figura 29. DA-029 · Saneamiento y almacenamiento de archivos. [Fuente editable](02_diagramas_fuente/modulos/aportes_y_revision/DA-029_saneamiento_y_almacenamiento_de_archivos.puml) · [Imagen PNG](04_diagramas_png/DA-029_saneamiento_y_almacenamiento_de_archivos.png)

**Explicación y reglas.** La validación contrasta tipo declarado, límite de tamaño y contenido. La limpieza depende del formato. Un TXT cargado como documento tiene una ruta distinta del texto redactado en el formulario.

**Responsabilidades.** Servidor — Determinar tipo permitido y límite, Leer contenido y verificar firma o texto, Procesar imagen, documento, audio o vídeo según tipo, Rechazar contenido incompatible, Rechazar antes del almacenamiento / MinIO — Guardar bytes preparados y devolver ruta

**Implementación.** `lib/aportes/limpiar-archivo.ts:61 (limpiarArchivo)` · `lib/aportes/comun.ts:148 (guardarArchivoDelAporte)` · `lib/minio.ts:68 (guardarArchivo)`

<a id="da-030"></a>

### DA-030 · Consulta de bandejas y detalle de aportes

**Objetivo.** Mostrar a cada persona el conjunto de aportes que le corresponde consultar.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Aportes y revisión · Principal |
| Actores | Aportador, Creador, Revisor |
| Precondición | Identidad y relación con el aporte o la campaña |
| Entradas | Campaña, ámbito propio o de revisión, filtros y estado |
| Salidas y postcondición | Bandeja, detalle con permisos o mapa de aportes propios |
| Dependencias y carriles | Interfaz · Servidor · PostgreSQL |
| Estado | Implementado |

**Flujo principal.** Elegir bandeja personal, de creador o de revisión → Resolver identidad y alcance → Filtrar por titularidad o asignación y estado → Presentar lista, mapa o detalle con acciones disponibles.

**Flujos alternativos.** Si no se cumple «Relación autorizada» → denegar la consulta del recurso.

**Excepciones.** El acceso a una campaña ajena sin relación de revisión se deniega. Un detalle inexistente devuelve 404.

![Figura 30. Consulta de bandejas y detalle de aportes](03_diagramas_svg/DA-030_consulta_de_bandejas_y_detalle_de_aportes.svg)

Figura 30. DA-030 · Consulta de bandejas y detalle de aportes. [Fuente editable](02_diagramas_fuente/modulos/aportes_y_revision/DA-030_consulta_de_bandejas_y_detalle_de_aportes.puml) · [Imagen PNG](04_diagramas_png/DA-030_consulta_de_bandejas_y_detalle_de_aportes.png)

**Explicación y reglas.** El listado del revisor exige asignación aceptada y excluye sus propios envíos. El detalle separa la lectura de las facultades de decidir, editar o eliminar.

**Responsabilidades.** Interfaz — Elegir bandeja personal, de creador o de revisión, Presentar lista, mapa o detalle con acciones disponibles / Servidor — Resolver identidad y alcance, Denegar la consulta del recurso / PostgreSQL — Filtrar por titularidad o asignación y estado

**Implementación.** `app/api/aportes/route.ts:68 (GET)` · `app/api/aportes/[id]/route.ts:97 (GET)` · `app/api/revisiones/route.ts:10 (GET)` · `lib/revisiones/bandejas.ts:3 (RUTA_DE_AMONESTACIONES)` · `lib/aportes/bandeja.ts:219 (buscarAportesPorParticipante)` · `lib/gamificacion/mapa-de-aportes.ts:60 (obtenerMapaDeAportes)` · `app/(dashboard)/mis-aportes/page.tsx:5 (MisAportesPage)` · `app/(dashboard)/mis-aportes/calificaciones/page.tsx:12 (CalificacionesPage)` · `app/(dashboard)/mis-aportes/[campanaId]/page.tsx:23 (CampaignContributionsPage)` · `app/(dashboard)/mis-aportes/[campanaId]/[aporteId]/page.tsx:1 (módulo)` · `app/(dashboard)/mis-campanas/[id]/aportes/page.tsx:32 (BandejaAportesPage)` · `app/(dashboard)/revisiones/campanas/page.tsx:13 (CampanasDelRevisorPage)` · `app/(dashboard)/revisiones/finalizadas/page.tsx:9 (RevisionesFinalizadasPage)` · `app/(dashboard)/revisiones/aportes/[estado]/page.tsx:17 (AportesDelRevisorPage)` · `app/(dashboard)/revisiones/campanas/[campaignId]/page.tsx:51 (ReviewerCampaignPage)` · `app/(dashboard)/revisiones/campanas/[campaignId]/usuarios/page.tsx:16 (ReviewerUsersPage)` · `app/(dashboard)/revisiones/campanas/[campaignId]/usuarios/[userId]/aportes/[aporteId]/page.tsx:20 (ReviewerContributionDetailPage)`

<a id="da-031"></a>

### DA-031 · Edición y reenvío de aporte

**Objetivo.** Permitir corregir contenido propio sin sobrescribir una versión posterior.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Aportes y revisión · Principal |
| Actores | Aportador |
| Precondición | Titular del aporte en campaña no finalizada |
| Entradas | Versión del contenido, descripción, respuestas, reemplazo opcional e indicador de reenvío |
| Salidas y postcondición | Contenido actualizado y, al reenviar, aporte devuelto a revisión |
| Dependencias y carriles | Aportador · Servidor · PostgreSQL |
| Estado | Implementado |

**Flujo principal.** Editar o reenviar un rechazo → Comprobar titularidad, estado, reporte y versión → Validar y preparar el eventual archivo nuevo → Bloquear filas y volver a verificar estado y versión → Actualizar contenido, respuestas y estado al reenviar → Confirmar y limpiar objeto sustituido.

**Flujos alternativos.** Si no se cumple «Todavía coincide» → revertir e intentar limpiar la subida descartada.

**Excepciones.** La operación se revierte si cambian versión, estado o reporte. Un archivo de reemplazo preparado pero descartado se intenta eliminar.

![Figura 31. Edición y reenvío de aporte](03_diagramas_svg/DA-031_edicion_y_reenvio_de_aporte.svg)

Figura 31. DA-031 · Edición y reenvío de aporte. [Fuente editable](02_diagramas_fuente/modulos/aportes_y_revision/DA-031_edicion_y_reenvio_de_aporte.puml) · [Imagen PNG](04_diagramas_png/DA-031_edicion_y_reenvio_de_aporte.png)

**Explicación y reglas.** Se admiten pendiente, espera_final y rechazado, con restricciones por reporte. El reemplazo debe conservar el tipo. Un conflicto de versión evita sobrescribir una edición concurrente.

**Responsabilidades.** Aportador — Editar o reenviar un rechazo / Servidor — Comprobar titularidad, estado, reporte y versión, Validar y preparar el eventual archivo nuevo, Confirmar y limpiar objeto sustituido, Revertir e intentar limpiar la subida descartada / PostgreSQL — Bloquear filas y volver a verificar estado y versión, Actualizar contenido, respuestas y estado al reenviar

**Implementación.** `app/api/aportes/[id]/route.ts:330 (PUT)` · `app/(dashboard)/mis-aportes/[campanaId]/[aporteId]/editar/page.tsx:16 (EditarAportePage)`

<a id="da-032"></a>

### DA-032 · Decisión sobre un aporte

**Objetivo.** Emitir un dictamen sobre la versión de un aporte que el decisor revisó.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Aportes y revisión · Principal |
| Actores | Creador, Revisor |
| Precondición | Aporte ajeno al decisor y pendiente de decisión, sin reporte pendiente |
| Entradas | Estado solicitado, versión, estrellas al aceptar o motivo al rechazar |
| Salidas y postcondición | Dictamen, contadores y avisos asociados |
| Dependencias y carriles | Creador · Servidor · PostgreSQL |
| Estado | Implementado |

**Flujo principal.** Abrir aporte y elegir dictamen → Verificar asignación, autoría, reporte y versión → Exigir calificación entera de 1 a 5 → Actualizar solo si versión y estado siguen vigentes → Recalcular contadores y tramitar EXP cuando corresponde → Confirmar y procesar misiones, reto y avisos aplicables.

**Flujos alternativos.** Si no se cumple «Aceptación» → exigir motivo y validar marca anónima opcional. Si no se cumple «Fila modificada» → revertir y devolver conflicto.

**Excepciones.** No se admite decidir el aporte propio. Un reporte pendiente bloquea el dictamen y un cambio de versión produce conflicto.

![Figura 32. Decisión sobre un aporte](03_diagramas_svg/DA-032_decision_sobre_un_aporte.svg)

Figura 32. DA-032 · Decisión sobre un aporte. [Fuente editable](02_diagramas_fuente/modulos/aportes_y_revision/DA-032_decision_sobre_un_aporte.puml) · [Imagen PNG](04_diagramas_png/DA-032_decision_sobre_un_aporte.png)

**Explicación y reglas.** Una decisión concurrente o una versión ya sustituida impiden confirmar. La recompensa del aporte aceptado con cuenta usa un punto de recuperación dentro de la transacción.

**Responsabilidades.** Creador — Abrir aporte y elegir dictamen / Servidor — Verificar asignación, autoría, reporte y versión, Exigir calificación entera de 1 a 5, Exigir motivo y validar marca anónima opcional, Confirmar y procesar misiones, reto y avisos aplicables, Revertir y devolver conflicto / PostgreSQL — Actualizar solo si versión y estado siguen vigentes, Recalcular contadores y tramitar EXP cuando corresponde

**Implementación.** `app/api/aportes/[id]/route.ts:166 (PATCH)` · `lib/aportes/decision.ts:13 (tieneDecision)` · `lib/gamificacion/recompensas.ts:288 (recompensarAporteAceptado)` · `app/(dashboard)/mis-campanas/[id]/aportes/[aporteId]/page.tsx:45 (RevisionAportePage)` · `app/(dashboard)/revisiones/[aporteId]/page.tsx:49 (RevisionAportePage)`

<a id="da-033"></a>

### DA-033 · Eliminación del aporte propio

**Objetivo.** Retirar un envío propio y conservar evidencia administrativa del borrado.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Aportes y revisión · Principal |
| Actores | Aportador |
| Precondición | Titular identificable y campaña no finalizada |
| Entradas | Identificador del aporte |
| Salidas y postcondición | Registro eliminado y resumen conservado para el panel |
| Dependencias y carriles | Aportador · Servidor · PostgreSQL · MinIO |
| Estado | Implementado |

**Flujo principal.** Confirmar borrado → Verificar identidad y titularidad → Bloquear campaña y releer aporte → Guardar resumen, eliminar y recalcular contadores → Confirmar transacción → Retirar archivo si aún existe.

**Flujos alternativos.** Si no se cumple «Vigente y campaña abierta al borrado» → revertir e informar conflicto o ausencia.

**Excepciones.** Si al bloquear la campaña ya está finalizada, la transacción se revierte. La eliminación física posterior puede fallar independientemente.

![Figura 33. Eliminación del aporte propio](03_diagramas_svg/DA-033_eliminacion_del_aporte_propio.svg)

Figura 33. DA-033 · Eliminación del aporte propio. [Fuente editable](02_diagramas_fuente/modulos/aportes_y_revision/DA-033_eliminacion_del_aporte_propio.puml) · [Imagen PNG](04_diagramas_png/DA-033_eliminacion_del_aporte_propio.png)

**Explicación y reglas.** Borrar un aporte aceptado deja bitácora y conserva la EXP ya otorgada. La limpieza física del objeto se intenta después de confirmar.

**Responsabilidades.** Aportador — Confirmar borrado / Servidor — Verificar identidad y titularidad, Revertir e informar conflicto o ausencia / PostgreSQL — Bloquear campaña y releer aporte, Guardar resumen, eliminar y recalcular contadores, Confirmar transacción / MinIO — Retirar archivo si aún existe

**Implementación.** `app/api/aportes/[id]/route.ts:466 (DELETE)` · `lib/aportes/comun.ts:124 (aportesDeLaPersonaPorTipo)` · `app/(panel)/aportes/eliminados.tsx:23 (AportesEliminados)`

<a id="da-034"></a>

### DA-034 · Consulta y retirada de adjuntos

**Objetivo.** Entregar un archivo a quien puede consultarlo o retirar material anónimo aún sin decisión.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Aportes y revisión · Principal |
| Actores | Usuario, Visitante, Creador, Revisor, Supervisor, SuperUsuario |
| Precondición | Referencia de aporte y visibilidad válida para lectura o autoría de campaña para retirada |
| Entradas | Id, rango de bytes opcional o solicitud de borrado |
| Salidas y postcondición | Flujo completo o parcial, error de disponibilidad o marca de archivo retirado |
| Dependencias y carriles | Interfaz · Servidor · MinIO · PostgreSQL |
| Estado | Implementado |

**Flujo principal.** Solicitar archivo o retirarlo → Comprobar alcance, existencia y rango → Abrir objeto completo o intervalo → Responder con tipo y cabeceras apropiadas.

**Flujos alternativos.** Si no se cumple «Disponible y autorizado» → responder con la causa de indisponibilidad. Si no se cumple «Solicitud de lectura» → exigir creador, aporte anónimo y estado sin decidir; borrar objeto existente; marcar archivo retirado conservando el aporte.

**Excepciones.** Un rango inválido recibe 416. Una referencia retirada devuelve 410 y el borrado de un archivo ya decidido devuelve conflicto.

![Figura 34. Consulta y retirada de adjuntos](03_diagramas_svg/DA-034_consulta_y_retirada_de_adjuntos.svg)

Figura 34. DA-034 · Consulta y retirada de adjuntos. [Fuente editable](02_diagramas_fuente/modulos/aportes_y_revision/DA-034_consulta_y_retirada_de_adjuntos.puml) · [Imagen PNG](04_diagramas_png/DA-034_consulta_y_retirada_de_adjuntos.png)

**Explicación y reglas.** La lectura verifica reglas distintas para comunidad, titular, revisores y moderación. Un archivo retirado responde 410. La retirada independiente se limita a aportes anónimos sin decisión.

**Responsabilidades.** Interfaz — Solicitar archivo o retirarlo / Servidor — Comprobar alcance, existencia y rango, Responder con tipo y cabeceras apropiadas, Responder con la causa de indisponibilidad, Exigir creador, aporte anónimo y estado sin decidir / MinIO — Abrir objeto completo o intervalo, Borrar objeto existente / PostgreSQL — Marcar archivo retirado conservando el aporte

**Implementación.** `app/api/aportes/[id]/archivo/route.ts:62 (GET)` · `app/api/aportes/[id]/archivo/route.ts:178 (DELETE)` · `lib/aportes/comunidad.ts:67 (esAporteDeLaComunidad)` · `lib/aportes/sanciones-anonimas.ts:234 (borrarArchivoDeAporteAnonimo)`

<a id="da-035"></a>

### DA-035 · Marca de contenido anónimo inapropiado

**Objetivo.** Registrar una marca de contenido inapropiado y evaluar reincidencia de un dispositivo.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Aportes y revisión · Principal |
| Actores | Creador, Revisor |
| Precondición | Aporte anónimo accesible para revisión |
| Entradas | Aporte, decisor y referencia del dispositivo |
| Salidas y postcondición | Marca registrada y posible bloqueo global |
| Dependencias y carriles | Creador · Servidor · PostgreSQL |
| Estado | Implementado |

**Flujo principal.** Señalar contenido → Comprobar campaña, permiso y anonimato → Registrar marca y evaluar antecedentes del dispositivo → Auditar y confirmar la transacción.

**Flujos alternativos.** Si no se cumple «Sigue sin decisión» → responder con conflicto o denegación.

**Excepciones.** Un aporte con cuenta sigue el circuito de reportes. Para una marca independiente se exige aporte anónimo sin decisión.

![Figura 35. Marca de contenido anónimo inapropiado](03_diagramas_svg/DA-035_marca_de_contenido_anonimo_inapropiado.svg)

Figura 35. DA-035 · Marca de contenido anónimo inapropiado. [Fuente editable](02_diagramas_fuente/modulos/aportes_y_revision/DA-035_marca_de_contenido_anonimo_inapropiado.puml) · [Imagen PNG](04_diagramas_png/DA-035_marca_de_contenido_anonimo_inapropiado.png)

**Explicación y reglas.** La marca independiente conserva el estado de revisión. Tres aportes marcados del mismo dispositivo en 30 días pueden activar un bloqueo global de 30 días. Los datos de la marca y la auditoría participan en la misma transacción.

**Responsabilidades.** Creador — Señalar contenido / Servidor — Comprobar campaña, permiso y anonimato, Responder con conflicto o denegación / PostgreSQL — Registrar marca y evaluar antecedentes del dispositivo, Auditar y confirmar la transacción

**Implementación.** `app/api/aportes/[id]/inapropiado/route.ts:13 (POST)` · `lib/aportes/sanciones-anonimas.ts:55 (marcarInapropiado)`

<a id="da-072"></a>

### DA-072 · Historial de amonestaciones del revisor

**Objetivo.** Consultar el historial de reportes y marcas generados por quien revisa aportes.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Aportes y revisión · Principal |
| Actores | Revisor |
| Precondición | Usuario autenticado en la zona de revisión |
| Entradas | Identidad de quien revisa |
| Salidas y postcondición | Historial propio de reportes y marcas con enlaces autorizados |
| Dependencias y carriles | Revisor · Servidor · PostgreSQL · Interfaz |
| Estado | Implementado |

**Flujo principal.** Abrir amonestaciones → Verificar sesión y rol revisor → Reunir reportes y marcas de esa persona → Presentar historial y acceso al detalle disponible.

**Flujos alternativos.** Si no se cumple «Tiene rol» → redirigir a revisiones.

**Excepciones.** La falta de rol revisor redirige a revisiones. Un fallo al recuperar el historial se trata en la página.

![Figura 72. Historial de amonestaciones del revisor](03_diagramas_svg/DA-072_historial_de_amonestaciones_del_revisor.svg)

Figura 72. DA-072 · Historial de amonestaciones del revisor. [Fuente editable](02_diagramas_fuente/modulos/aportes_y_revision/DA-072_historial_de_amonestaciones_del_revisor.puml) · [Imagen PNG](04_diagramas_png/DA-072_historial_de_amonestaciones_del_revisor.png)

**Explicación y reglas.** La consulta reúne los reportes de aportes enviados a supervisión y las marcas de contenido inapropiado registradas en bitácora. La vista distingue los registros cuyo detalle todavía se puede abrir.

**Responsabilidades.** Revisor — Abrir amonestaciones / Servidor — Verificar sesión y rol revisor / PostgreSQL — Reunir reportes y marcas de esa persona / Interfaz — Presentar historial y acceso al detalle disponible, Redirigir a revisiones

**Implementación.** `app/(dashboard)/revisiones/amonestaciones/page.tsx:20 (AmonestacionesPage)` · `lib/revisiones/amonestaciones.ts:16 (listarAmonestacionesDelRevisor)`

<a id="da-036"></a>

### DA-036 · Asignación y alcance de supervisión

**Objetivo.** Vincular una campaña pendiente con una persona supervisora elegible.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Supervisión y moderación · Principal |
| Actores | Supervisor, SuperUsuario |
| Precondición | Campaña libre en revisión |
| Entradas | Campaña, identidad supervisora y temática cubierta |
| Salidas y postcondición | Campaña vinculada a quien revisa |
| Dependencias y carriles | Interfaz · Servidor · PostgreSQL |
| Estado | Implementado |

**Flujo principal.** Consultar campañas por supervisar → Aplicar alcance temático y excluir autoría propia → Recoger toma personal o asignación desde el panel → Intentar asignar mientras siga libre → Comunicar asignación.

**Flujos alternativos.** Si no se cumple «Asignación obtenida» → informar que cambió la disponibilidad o el alcance.

**Excepciones.** Una campaña que otra persona tomó entre la lectura y la escritura deja de ser asignable.

![Figura 36. Asignación y alcance de supervisión](03_diagramas_svg/DA-036_asignacion_y_alcance_de_supervision.svg)

Figura 36. DA-036 · Asignación y alcance de supervisión. [Fuente editable](02_diagramas_fuente/modulos/supervision_y_moderacion/DA-036_asignacion_y_alcance_de_supervision.puml) · [Imagen PNG](04_diagramas_png/DA-036_asignacion_y_alcance_de_supervision.png)

**Explicación y reglas.** El supervisor puede tomar una campaña elegible. La raíz también asigna una persona con alcance adecuado. La actualización condicional resuelve la competencia entre asignaciones.

**Responsabilidades.** Interfaz — Consultar campañas por supervisar, Recoger toma personal o asignación desde el panel, Informar que cambió la disponibilidad o el alcance / Servidor — Aplicar alcance temático y excluir autoría propia, Comunicar asignación / PostgreSQL — Intentar asignar mientras siga libre

**Implementación.** `app/api/supervision/alcance/route.ts:10 (GET)` · `app/api/campanas/[id]/route.ts:215 (PATCH)` · `lib/supervision/asignacion.ts:81 (asignarCampanaASupervisor)` · `lib/supervision/decision.ts:61 (tomarCampanaParaSupervisar)` · `lib/supervision/acciones-root.ts:56 (asignarSupervisorComoSuperUsuario)` · `app/(dashboard)/supervision/page.tsx:20 (SupervisionPage)` · `app/(dashboard)/supervision/campanas/page.tsx:12 (CampanasDeSupervisionPage)` · `app/(dashboard)/supervision/[campaignId]/creador/page.tsx:28 (PerfilDelCreadorPage)` · `app/(dashboard)/supervision/[campaignId]/usuarios/page.tsx:29 (CampaignUsersPage)` · `app/(dashboard)/supervision/[campaignId]/usuarios/[userId]/aportes/page.tsx:17 (UserContributionsPage)` · `app/(dashboard)/supervision/[campaignId]/usuarios/[userId]/aportes/[aporteId]/page.tsx:16 (SupervisedContributionPage)` · `app/(panel)/supervisar/page.tsx:17 (SupervisarPage)` · `app/(panel)/supervisar/campanas/page.tsx:3 (CampanasSupervisadasPage)` · `app/(panel)/supervisar/[campaignId]/usuarios/page.tsx:17 (CampaignUsersPage)` · `app/(panel)/supervisar/[campaignId]/usuarios/[userId]/aportes/page.tsx:27 (UserContributionsPage)` · `app/(panel)/supervisar/[campaignId]/usuarios/[userId]/aportes/[aporteId]/page.tsx:17 (SupervisedContributionPage)`

<a id="da-037"></a>

### DA-037 · Dictamen de campaña

**Objetivo.** Resolver la revisión inicial de una campaña y comunicar el dictamen al creador.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Supervisión y moderación · Principal |
| Actores | Supervisor, SuperUsuario |
| Precondición | Campaña en revisión y ámbito autorizado |
| Entradas | Dictamen, explicación, campaña relacionada o sanción opcional |
| Salidas y postcondición | Campaña aceptada o rechazada y notificación al creador |
| Dependencias y carriles | Supervisor · Servidor · PostgreSQL |
| Estado | Implementado |

**Flujo principal.** Revisar expediente y similares → Comprobar quién supervisa y estado → Validar nota y relación opcional → Registrar estado aceptada → Auditar y comunicar dictamen.

**Flujos alternativos.** Si no se cumple «Aceptar» → validar causal, explicación y similitudes; registrar rechazo y tramitar sanción si se pidió.

**Excepciones.** El rechazo sin causal ni explicación válida se rechaza. Una campaña similar elegida debe seguir entre las opciones disponibles.

![Figura 37. Dictamen de campaña](03_diagramas_svg/DA-037_dictamen_de_campana.svg)

Figura 37. DA-037 · Dictamen de campaña. [Fuente editable](02_diagramas_fuente/modulos/supervision_y_moderacion/DA-037_dictamen_de_campana.puml) · [Imagen PNG](04_diagramas_png/DA-037_dictamen_de_campana.png)

**Explicación y reglas.** La raíz puede tomar una campaña libre al decidir. El rechazo por similitud valida las campañas elegidas. Una sanción solicitada puede requerir un ticket aunque el rechazo ya esté confirmado.

**Responsabilidades.** Supervisor — Revisar expediente y similares / Servidor — Comprobar quién supervisa y estado, Validar nota y relación opcional, Validar causal, explicación y similitudes, Auditar y comunicar dictamen / PostgreSQL — Registrar estado aceptada, Registrar rechazo y tramitar sanción si se pidió

**Implementación.** `app/api/campanas/[id]/route.ts:215 (PATCH)` · `lib/supervision/decision.ts:192 (registrarDecisionDeCampana)` · `lib/supervision/aceptacion.ts:2 (validarDatosDeAceptacion)` · `lib/supervision/acciones-root.ts:34 (decidirComoSuperUsuario)` · `app/(dashboard)/supervision/[campaignId]/page.tsx:77 (CampaignDetailPage)` · `app/(panel)/supervisar/[campaignId]/page.tsx:46 (SupervisarCampanaPage)`

<a id="da-038"></a>

### DA-038 · Intervención sobre campaña en curso

**Objetivo.** Pausar, reanudar o finalizar una campaña desde su ámbito de supervisión.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Supervisión y moderación · Principal |
| Actores | Supervisor, SuperUsuario |
| Precondición | Autoridad sobre la campaña y transición disponible |
| Entradas | Solicitud de pausa, reanudación o finalización y motivo según operación |
| Salidas y postcondición | Nuevo estado y comunicación al creador |
| Dependencias y carriles | Supervisor · Servidor · PostgreSQL · Interfaz |
| Estado | Implementado |

**Flujo principal.** Elegir transición → Verificar asignación, autoría y estado previo → Comprobar ajustes y vigencia → Intentar transición con estado esperado → Registrar y notificar cambio.

**Flujos alternativos.** Si no se cumple «Reanudar» → validar motivo de pausa o finalización. Si no se cumple «Actualizada» → mostrar conflicto de estado.

**Excepciones.** Una reanudación después del cierre o sin ajustes registrados se rechaza. La pausa debe proceder de supervisión.

![Figura 38. Intervención sobre campaña en curso](03_diagramas_svg/DA-038_intervencion_sobre_campana_en_curso.svg)

Figura 38. DA-038 · Intervención sobre campaña en curso. [Fuente editable](02_diagramas_fuente/modulos/supervision_y_moderacion/DA-038_intervencion_sobre_campana_en_curso.puml) · [Imagen PNG](04_diagramas_png/DA-038_intervencion_sobre_campana_en_curso.png)

**Explicación y reglas.** Para reanudar se exige pausa de supervisión, ajustes del creador y fechas compatibles. La actualización condicionada detecta cambios simultáneos.

**Responsabilidades.** Supervisor — Elegir transición / Servidor — Verificar asignación, autoría y estado previo, Comprobar ajustes y vigencia, Validar motivo de pausa o finalización, Registrar y notificar cambio / PostgreSQL — Intentar transición con estado esperado / Interfaz — Mostrar conflicto de estado

**Implementación.** `app/api/campanas/[id]/route.ts:215 (PATCH)` · `lib/supervision/estado-por-supervision.ts:33 (cambiarEstadoPorSupervision)` · `lib/supervision/acciones-root.ts:95 (cambiarEstadoComoSuperUsuario)`

<a id="da-039"></a>

### DA-039 · Reporte de campaña o aporte

**Objetivo.** Elevar un incidente al circuito de moderación y preservar el estado relevante para resolverlo.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Supervisión y moderación · Principal |
| Actores | Usuario, Creador, Revisor |
| Precondición | Sesión y legitimación para el recurso seleccionado |
| Entradas | Motivo, descripción y recurso reportado |
| Salidas y postcondición | Reporte pendiente y efectos sobre el aporte cuando corresponde |
| Dependencias y carriles | Interfaz · Servidor · PostgreSQL |
| Estado | Implementado |

**Flujo principal.** Seleccionar recurso y explicar motivo → Exigir creador o revisor y aporte ajeno con cuenta → Comprobar duplicado y guardar estado anterior → Aplicar rechazo o conservar estado según campaña → Limpiar calificación y confirmar → Avisar a supervisores según alcance.

**Flujos alternativos.** Si no se cumple «Es un aporte» → validar reporte de campaña y registrar caso.

**Excepciones.** El creador no puede reportar su campaña y el revisor no puede reportar su aporte. Los duplicados se tratan como conflicto.

![Figura 39. Reporte de campaña o aporte](03_diagramas_svg/DA-039_reporte_de_campana_o_aporte.svg)

Figura 39. DA-039 · Reporte de campaña o aporte. [Fuente editable](02_diagramas_fuente/modulos/supervision_y_moderacion/DA-039_reporte_de_campana_o_aporte.puml) · [Imagen PNG](04_diagramas_png/DA-039_reporte_de_campana_o_aporte.png)

**Explicación y reglas.** Para aportes con cuenta se conserva el estado anterior. Si la campaña finalizó, el reporte conserva el estado y limpia la calificación. Un reporte duplicado sobre el mismo aporte se rechaza.

**Responsabilidades.** Interfaz — Seleccionar recurso y explicar motivo / Servidor — Exigir creador o revisor y aporte ajeno con cuenta, Aplicar rechazo o conservar estado según campaña, Validar reporte de campaña y registrar caso, Avisar a supervisores según alcance / PostgreSQL — Comprobar duplicado y guardar estado anterior, Limpiar calificación y confirmar

**Implementación.** `app/api/campanas/[id]/reportar/route.ts:11 (POST)` · `app/api/aportes/[id]/reportar/route.ts:13 (POST)` · `lib/reportes/reportes.ts:46 (reportarCampana)` · `lib/aportes/reporte.ts:116 (reportarASupervision)` · `lib/aportes/reporte.ts:30 (rechazarPorReporte)` · `app/(dashboard)/supervision/reportes/page.tsx:13 (ReportesPage)` · `app/(dashboard)/supervision/reportes/aportes/[aporteId]/page.tsx:7 (Page)` · `app/(panel)/supervisar/reportes/page.tsx:13 (ReportesPage)` · `app/(panel)/supervisar/reportes/aportes/[aporteId]/page.tsx:7 (Page)`

<a id="da-040"></a>

### DA-040 · Resolución de reportes y sanciones

**Objetivo.** Cerrar reportes y graduar la medida aplicable con la autorización correspondiente.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Supervisión y moderación · Principal |
| Actores | Supervisor, SuperUsuario |
| Precondición | Moderador autorizado para la zona y el caso |
| Entradas | Reporte o cuenta, motivo, tipo y duración aplicable |
| Salidas y postcondición | Descarte, sanción aplicada o ticket pendiente |
| Dependencias y carriles | Supervisor · Servidor · PostgreSQL |
| Estado | Implementado |

**Flujo principal.** Examinar caso → Verificar zona y alcance → Cerrar reportes y restituir aporte cuando corresponde → Comunicar resultado según resolución.

**Flujos alternativos.** Si no se cumple «Descartar» → validar sanción y calcular consecuencia; crear ticket y reservar caso. Si no se cumple «Supervisor solicita medida que restringe acceso» → aplicar sanción y confirmar reportes vinculados.

**Excepciones.** Un intento fuera del alcance del moderador se rechaza. Sanciones directas de suspensión admiten dos o siete días.

![Figura 40. Resolución de reportes y sanciones](03_diagramas_svg/DA-040_resolucion_de_reportes_y_sanciones.svg)

Figura 40. DA-040 · Resolución de reportes y sanciones. [Fuente editable](02_diagramas_fuente/modulos/supervision_y_moderacion/DA-040_resolucion_de_reportes_y_sanciones.puml) · [Imagen PNG](04_diagramas_png/DA-040_resolucion_de_reportes_y_sanciones.png)

**Explicación y reglas.** El primer aviso comunica la infracción. Los siguientes pueden suspender por dos o siete días o causar baneo. Al descartar un reporte de aporte con estado anterior recuperable se tramita la restitución.

**Responsabilidades.** Supervisor — Examinar caso / Servidor — Verificar zona y alcance, Validar sanción y calcular consecuencia, Comunicar resultado según resolución / PostgreSQL — Cerrar reportes y restituir aporte cuando corresponde, Crear ticket y reservar caso, Aplicar sanción y confirmar reportes vinculados

**Implementación.** `lib/moderacion/acciones.ts:60 (aplicarSancion)` · `lib/moderacion/acciones.ts:262 (descartarReportes)` · `lib/moderacion/sancionar.ts:61 (sancionarEnTransaccion)` · `lib/tickets/reglas.ts:50 (sancionVaComoTicket)` · `app/(dashboard)/supervision/sanciones/page.tsx:13 (SancionesPage)` · `app/(dashboard)/supervision/sanciones/[usuarioId]/page.tsx:17 (SancionarPage)` · `app/(panel)/sanciones/page.tsx:15 (SancionesDelPanelPage)` · `app/(panel)/sanciones/[usuarioId]/page.tsx:20 (SancionarPage)` · `app/(panel)/supervisar/sanciones/page.tsx:7 (SancionesDelModoSupervisorRedirige)` · `app/(panel)/supervisar/sanciones/[usuarioId]/page.tsx:7 (SancionarDelModoSupervisorRedirige)` · `app/(panel)/usuarios/sanciones/page.tsx:7 (SancionesDeUsuariosRedirige)`

<a id="da-041"></a>

### DA-041 · Restauración de acceso y desbloqueo

**Objetivo.** Retirar el bloqueo de una cuenta o de un dispositivo cuando procede su restauración.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Supervisión y moderación · Principal |
| Actores | Supervisor, SuperUsuario |
| Precondición | Moderador habilitado para el caso |
| Entradas | Sanción o bloqueo de dispositivo |
| Salidas y postcondición | Acceso restaurado conforme al ámbito autorizado |
| Dependencias y carriles | Supervisor · Servidor · PostgreSQL |
| Estado | Implementado |

**Flujo principal.** Seleccionar restricción vigente → Resolver identidad moderadora y permiso → Restablecer dispositivo y auditar.

**Flujos alternativos.** Si no se cumple «Bloqueo de dispositivo» → verificar que la sanción sea restaurable; levantar restricción y actualizar lista negra si aplica; registrar y avisar a la cuenta.

**Excepciones.** Un aviso no es restaurable como bloqueo. La cuenta o dispositivo deben pertenecer al caso que el moderador puede tratar.

![Figura 41. Restauración de acceso y desbloqueo](03_diagramas_svg/DA-041_restauracion_de_acceso_y_desbloqueo.svg)

Figura 41. DA-041 · Restauración de acceso y desbloqueo. [Fuente editable](02_diagramas_fuente/modulos/supervision_y_moderacion/DA-041_restauracion_de_acceso_y_desbloqueo.puml) · [Imagen PNG](04_diagramas_png/DA-041_restauracion_de_acceso_y_desbloqueo.png)

**Explicación y reglas.** Un aviso informativo carece de acceso que restaurar. La restauración de un baneo de cuenta también trata la lista negra.

**Responsabilidades.** Supervisor — Seleccionar restricción vigente / Servidor — Resolver identidad moderadora y permiso, Verificar que la sanción sea restaurable, Registrar y avisar a la cuenta / PostgreSQL — Restablecer dispositivo y auditar, Levantar restricción y actualizar lista negra si aplica

**Implementación.** `lib/moderacion/acciones.ts:202 (restaurarAcceso)` · `lib/moderacion/acciones.ts:365 (quitarBloqueoDeDispositivo)` · `lib/aportes/sanciones-anonimas.ts:305 (restaurarBloqueoGlobal)`

<a id="da-042"></a>

### DA-042 · Apertura y resolución de tickets

**Objetivo.** Someter una medida delegada a resolución final de la raíz antes de que surta efecto.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Supervisión y moderación · Principal |
| Actores | Supervisor, SuperUsuario |
| Precondición | Solicitud supervisora que exige decisión raíz |
| Entradas | Propuesta de sanción o de publicación y respuesta de la raíz |
| Salidas y postcondición | Ticket aprobado con efecto aplicado o rechazado con respuesta |
| Dependencias y carriles | Supervisor · PostgreSQL · SuperUsuario · Servidor |
| Estado | Implementado |

**Flujo principal.** Elevar propuesta de decisión → Registrar ticket pendiente → Examinar propuesta y elegir resolución → Comprobar sesión raíz y vigencia del ticket → Ejecutar medida propuesta si aún es aplicable → Registrar resultado del ticket → Informar al supervisor.

**Flujos alternativos.** Si no se cumple «Aprobar» → validar explicación del rechazo.

**Excepciones.** Un rechazo sin respuesta suficiente se devuelve al formulario. Una propuesta que perdió vigencia no autoriza una segunda aplicación.

![Figura 42. Apertura y resolución de tickets](03_diagramas_svg/DA-042_apertura_y_resolucion_de_tickets.svg)

Figura 42. DA-042 · Apertura y resolución de tickets. [Fuente editable](02_diagramas_fuente/modulos/supervision_y_moderacion/DA-042_apertura_y_resolucion_de_tickets.puml) · [Imagen PNG](04_diagramas_png/DA-042_apertura_y_resolucion_de_tickets.png)

**Explicación y reglas.** Mientras el ticket está pendiente se conserva el acceso de la persona o el estado de publicación anterior. El rechazo requiere una explicación de 10 a 1000 caracteres.

**Responsabilidades.** Supervisor — Elevar propuesta de decisión / PostgreSQL — Registrar ticket pendiente, Registrar resultado del ticket / SuperUsuario — Examinar propuesta y elegir resolución / Servidor — Comprobar sesión raíz y vigencia del ticket, Ejecutar medida propuesta si aún es aplicable, Validar explicación del rechazo, Informar al supervisor

**Implementación.** `lib/tickets/crear.ts:21 (avisosVigentes)` · `lib/tickets/acciones.ts:11 (resolverTicketDelPanel)` · `lib/tickets/resolver.ts:171 (resolverTicket)` · `app/(panel)/tickets/page.tsx:7 (TicketsPage)` · `app/(panel)/reportes-y-apelaciones/page.tsx:31 (ReportesYApelacionesPage)`

<a id="da-043"></a>

### DA-043 · Apelación de una decisión

**Objetivo.** Permitir que la persona afectada impugne una decisión y reciba una resolución.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Supervisión y moderación · Principal |
| Actores | Usuario, SuperUsuario |
| Precondición | Decisión susceptible de apelación por la persona afectada |
| Entradas | Decisión, motivo de 30 a 2000 caracteres y respuesta de la raíz |
| Salidas y postcondición | Apelación pendiente y después resolución definitiva |
| Dependencias y carriles | Usuario · Servidor · PostgreSQL · SuperUsuario · Interfaz |
| Estado | Implementado |

**Flujo principal.** Elegir sanción propia y redactar motivo → Comprobar plazo, vigencia y unicidad → Guardar reclamación pendiente → Revisar y redactar respuesta → Deshacer la decisión y resolver → Comunicar resultado.

**Flujos alternativos.** Si no se cumple «Aceptada» → mantener la medida y resolver. Si no se cumple «Apelable» → mostrar impedimento para apelar.

**Excepciones.** Una decisión fuera de plazo, ya apelada o una suspensión ya vencida impiden abrir una apelación.

![Figura 43. Apelación de una decisión](03_diagramas_svg/DA-043_apelacion_de_una_decision.svg)

Figura 43. DA-043 · Apelación de una decisión. [Fuente editable](02_diagramas_fuente/modulos/supervision_y_moderacion/DA-043_apelacion_de_una_decision.puml) · [Imagen PNG](04_diagramas_png/DA-043_apelacion_de_una_decision.png)

**Explicación y reglas.** Hay una oportunidad por decisión dentro de 30 días. Para una suspensión también se exige que continúe activa. Una aceptación deshace la decisión apelada.

**Responsabilidades.** Usuario — Elegir sanción propia y redactar motivo / Servidor — Comprobar plazo, vigencia y unicidad, Comunicar resultado / PostgreSQL — Guardar reclamación pendiente, Deshacer la decisión y resolver, Mantener la medida y resolver / SuperUsuario — Revisar y redactar respuesta / Interfaz — Mostrar impedimento para apelar

**Implementación.** `lib/apelaciones/acciones.ts:22 (apelar)` · `lib/apelaciones/acciones.ts:30 (resolverApelacionDelPanel)` · `lib/apelaciones/apelaciones.ts:177 (enviarApelacion)` · `lib/apelaciones/apelaciones.ts:356 (resolverApelacion)` · `lib/apelaciones/reglas.ts:7 (DIAS_PARA_APELAR)` · `app/(dashboard)/mis-apelaciones/page.tsx:18 (MisApelacionesPage)` · `app/(panel)/apelaciones/page.tsx:8 (ApelacionesPage)`

<a id="da-044"></a>

### DA-044 · Reversión de actuación supervisora

**Objetivo.** Deshacer una actuación supervisora elegible y conservar el motivo de la reversión.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Supervisión y moderación · Principal |
| Actores | SuperUsuario |
| Precondición | Acción supervisora registrada y reversible |
| Entradas | Supervisor, actuación, causal, descripción y opciones de aviso |
| Salidas y postcondición | Reversión única en bitácora y cambio de campaña cuando corresponde |
| Dependencias y carriles | SuperUsuario · Servidor · PostgreSQL |
| Estado | Implementado |

**Flujo principal.** Abrir actuación y justificar reversión → Verificar causal, longitud y reversibilidad → Intentar registrar reversión y cambio condicionado → Confirmar transacción → Avisar al supervisor y, si procede, al creador.

**Flujos alternativos.** Si no se cumple «Estado y unicidad válidos» → revertir transacción e indicar conflicto.

**Excepciones.** Una decisión ya revertida o incompatible con el estado actual impide confirmar la transacción.

![Figura 44. Reversión de actuación supervisora](03_diagramas_svg/DA-044_reversion_de_actuacion_supervisora.svg)

Figura 44. DA-044 · Reversión de actuación supervisora. [Fuente editable](02_diagramas_fuente/modulos/supervision_y_moderacion/DA-044_reversion_de_actuacion_supervisora.puml) · [Imagen PNG](04_diagramas_png/DA-044_reversion_de_actuacion_supervisora.png)

**Explicación y reglas.** La acción valida que el estado actual todavía permita revertir la transición. Una reversión duplicada no vuelve a aplicarla.

**Responsabilidades.** SuperUsuario — Abrir actuación y justificar reversión / Servidor — Verificar causal, longitud y reversibilidad, Avisar al supervisor y, si procede, al creador, Revertir transacción e indicar conflicto / PostgreSQL — Intentar registrar reversión y cambio condicionado, Confirmar transacción

**Implementación.** `lib/usuarios/acciones-supervisor.ts:49 (revertirAccion)` · `lib/usuarios/supervisores.ts:398 (obtenerResumenDeSupervisores)` · `app/(panel)/usuarios/supervisores/[id]/revertir/[accionId]/page.tsx:30 (RevertirAccionPage)`

<a id="da-073"></a>

### DA-073 · Seguimiento del trabajo de supervisores

**Objetivo.** Examinar el trabajo delegado y localizar el contexto de un dictamen supervisor.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Supervisión y moderación · Principal |
| Actores | SuperUsuario |
| Precondición | Sesión raíz para examinar delegaciones |
| Entradas | Búsqueda, filtros de dictamen e identificador de supervisor |
| Salidas y postcondición | Directorio de supervisores, historial de actividad y estado de sus decisiones |
| Dependencias y carriles | SuperUsuario · Servidor · PostgreSQL · Interfaz |
| Estado | Implementado |

**Flujo principal.** Buscar supervisor o filtrar dictámenes → Exigir sesión raíz → Recuperar asignaciones y actividad según filtro → Mostrar actuaciones y enlaces a decisiones aplicables.

**Flujos alternativos.** Si no se cumple «Existe el expediente solicitado» → mostrar ausencia de recurso o resultados.

**Excepciones.** Una ficha no encontrada no ofrece acciones sobre el supervisor. Cambiar un dictamen requiere autorización y validaciones separadas.

![Figura 73. Seguimiento del trabajo de supervisores](03_diagramas_svg/DA-073_seguimiento_del_trabajo_de_supervisores.svg)

Figura 73. DA-073 · Seguimiento del trabajo de supervisores. [Fuente editable](02_diagramas_fuente/modulos/supervision_y_moderacion/DA-073_seguimiento_del_trabajo_de_supervisores.puml) · [Imagen PNG](04_diagramas_png/DA-073_seguimiento_del_trabajo_de_supervisores.png)

**Explicación y reglas.** La consulta permite pasar de una actuación a su contexto. La reversión requiere abrir un proceso aparte que valida que la acción siga siendo reversible.

**Responsabilidades.** SuperUsuario — Buscar supervisor o filtrar dictámenes / Servidor — Exigir sesión raíz / PostgreSQL — Recuperar asignaciones y actividad según filtro / Interfaz — Mostrar actuaciones y enlaces a decisiones aplicables, Mostrar ausencia de recurso o resultados

**Implementación.** `lib/usuarios/supervisores.ts:424 (listarSupervisores)` · `lib/usuarios/supervisores.ts:588 (listarDictamenes)` · `lib/usuarios/supervisores.ts:643 (obtenerActividad)` · `lib/usuarios/supervisores.ts:690 (obtenerAccion)` · `app/(panel)/usuarios/supervisores/dictamenes/page.tsx:54 (DictamenesPage)` · `app/(panel)/usuarios/supervisores/[id]/page.tsx:43 (ActividadDeSupervisorPage)` · `app/(panel)/usuarios/supervisores/page.tsx:26 (SupervisoresPage)`

<a id="da-045"></a>

### DA-045 · Decisión de publicación

**Objetivo.** Determinar si los datos aceptados de una campaña cerrada pueden publicarse.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Datos abiertos · Principal |
| Actores | Supervisor, SuperUsuario |
| Precondición | Campaña finalizada |
| Entradas | Campaña, propuesta de publicar o no publicar y motivo en caso negativo |
| Salidas y postcondición | Decisión registrada o ticket en espera |
| Dependencias y carriles | Supervisor · Servidor · PostgreSQL |
| Estado | Implementado |

**Flujo principal.** Revisar campaña terminada → Verificar autoridad, aportes y motivo → Crear ticket para decisión raíz.

**Flujos alternativos.** Si no se cumple «Supervisor propone directamente» → registrar decisión de publicación; comunicar resultado y actualizar visibilidad.

**Excepciones.** Publicar sin aprobados se rechaza. La decisión negativa exige motivo y un segundo ticket pendiente puede producir conflicto.

![Figura 45. Decisión de publicación](03_diagramas_svg/DA-045_decision_de_publicacion.svg)

Figura 45. DA-045 · Decisión de publicación. [Fuente editable](02_diagramas_fuente/modulos/datos_abiertos/DA-045_decision_de_publicacion.puml) · [Imagen PNG](04_diagramas_png/DA-045_decision_de_publicacion.png)

**Explicación y reglas.** Publicar exige al menos un aporte aprobado. La campaña solo aparece en el catálogo tras una decisión afirmativa. Al reactivarla se retira la decisión previa.

**Responsabilidades.** Supervisor — Revisar campaña terminada / Servidor — Verificar autoridad, aportes y motivo, Comunicar resultado y actualizar visibilidad / PostgreSQL — Crear ticket para decisión raíz, Registrar decisión de publicación

**Implementación.** `lib/supervision/datos-abiertos.ts:32 (marcarDatosPorDecidir)` · `lib/supervision/datos-abiertos.ts:103 (decidirDatosAbiertos)` · `lib/supervision/acciones-root.ts:78 (decidirDatosAbiertosComoSuperUsuario)` · `app/api/campanas/[id]/route.ts:215 (PATCH)` · `lib/campanas/datos-abiertos.ts:24 (sqlDatosPublicados)`

<a id="da-046"></a>

### DA-046 · Catálogo y descarga de conjuntos

**Objetivo.** Localizar un conjunto publicado y obtener sus archivos y su tabla de aportes.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Datos abiertos · Principal |
| Actores | Visitante |
| Precondición | Acceso público al catálogo |
| Entradas | Filtros de búsqueda, orden o conjunto seleccionado |
| Salidas y postcondición | Listado, ficha o archivo ZIP con CSV y adjuntos disponibles |
| Dependencias y carriles | Visitante · PostgreSQL · Servidor |
| Estado | Implementado |

**Flujo principal.** Filtrar catálogo y abrir ficha → Consultar campañas finalizadas y publicadas → Pedir descarga → Recorrer aportes e incorporar contenido disponible → Añadir tabla CSV e información del conjunto y cerrar ZIP → Incrementar descargas → Invalidar caché y devolver archivo.

**Flujos alternativos.** Si no se cumple «Conjunto visible con aportes aceptados» → responder que el conjunto o los datos faltan.

**Excepciones.** Si falta un objeto en MinIO, el ZIP puede continuar con el registro en la tabla. Un conjunto no publicado o sin aportes disponibles devuelve 404.

![Figura 46. Catálogo y descarga de conjuntos](03_diagramas_svg/DA-046_catalogo_y_descarga_de_conjuntos.svg)

Figura 46. DA-046 · Catálogo y descarga de conjuntos. [Fuente editable](02_diagramas_fuente/modulos/datos_abiertos/DA-046_catalogo_y_descarga_de_conjuntos.puml) · [Imagen PNG](04_diagramas_png/DA-046_catalogo_y_descarga_de_conjuntos.png)

**Explicación y reglas.** La descarga comprueba publicación y aportes aceptados. La tabla usa identificadores de participante seudonimizados. El contador se incrementa tras finalizar el archivo.

**Responsabilidades.** Visitante — Filtrar catálogo y abrir ficha, Pedir descarga / PostgreSQL — Consultar campañas finalizadas y publicadas, Incrementar descargas / Servidor — Recorrer aportes e incorporar contenido disponible, Añadir tabla CSV e información del conjunto y cerrar ZIP, Invalidar caché y devolver archivo, Responder que el conjunto o los datos faltan

**Implementación.** `app/datos/page.tsx:52 (CatalogoDeDatosPage)` · `app/datos/[id]/page.tsx:39 (ConjuntoAbiertoPage)` · `app/api/datos/[id]/descarga/route.ts:23 (GET)` · `lib/open-data.ts:176 (buscarConjuntosAbiertos)` · `lib/open-data.ts:226 (obtenerConjuntoAbierto)` · `lib/open-data-csv.ts:31 (ubicacionDeCampana)`

<a id="da-047"></a>

### DA-047 · Directorio y gestión de roles

**Objetivo.** Localizar cuentas y controlar las facultades delegadas desde el panel raíz.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Administración y catálogos · Principal |
| Actores | SuperUsuario |
| Precondición | Sesión raíz vigente |
| Entradas | Búsqueda, página, cuenta, rol y operación |
| Salidas y postcondición | Directorio filtrado o permisos modificados con registro de auditoría |
| Dependencias y carriles | SuperUsuario · Servidor · PostgreSQL · Interfaz |
| Estado | Implementado |

**Flujo principal.** Buscar cuenta y examinar roles → Comprobar sesión raíz → Consultar usuarios y asignaciones → Validar rol y sentido del cambio → Añadir o revocar y ajustar asignaciones afectadas → Auditar y actualizar vista.

**Flujos alternativos.** Si no se cumple «Modificar rol» → mostrar expediente y estado de cuenta.

**Excepciones.** La raíz solo puede revocar el rol revisor desde este circuito. La asignación se realiza por invitación de campaña.

![Figura 47. Directorio y gestión de roles](03_diagramas_svg/DA-047_directorio_y_gestion_de_roles.svg)

Figura 47. DA-047 · Directorio y gestión de roles. [Fuente editable](02_diagramas_fuente/modulos/administracion_y_catalogos/DA-047_directorio_y_gestion_de_roles.puml) · [Imagen PNG](04_diagramas_png/DA-047_directorio_y_gestion_de_roles.png)

**Explicación y reglas.** La raíz asigna o revoca supervisor, creador y aportador. El nombramiento de un revisor procede de una invitación por campaña. La revocación supervisora libera las campañas en revisión que correspondan.

**Responsabilidades.** SuperUsuario — Buscar cuenta y examinar roles / Servidor — Comprobar sesión raíz, Validar rol y sentido del cambio, Auditar y actualizar vista / PostgreSQL — Consultar usuarios y asignaciones, Añadir o revocar y ajustar asignaciones afectadas / Interfaz — Mostrar expediente y estado de cuenta

**Implementación.** `app/api/usuarios/route.ts:200 (GET)` · `app/api/usuarios/[id]/route.ts:21 (GET)` · `lib/usuarios/directorio.ts:262 (buscarUsuarios)` · `lib/usuarios/directorio.ts:409 (obtenerUsuario)` · `lib/usuarios/acciones-usuarios.ts:69 (asignarRol)` · `lib/usuarios/acciones-usuarios.ts:133 (revocarRol)` · `lib/usuarios/rol-asignable.ts:63 (SIN_ROL_DE_CREADOR)` · `app/(panel)/usuarios/page.tsx:38 (DirectorioPage)` · `app/(panel)/usuarios/[id]/page.tsx:37 (FichaDeUsuarioPage)` · `app/(panel)/usuarios/[id]/roles/page.tsx:46 (RolesPage)`

<a id="da-048"></a>

### DA-048 · Administración de temáticas y etiquetas

**Objetivo.** Mantener el vocabulario de campañas y perfiles, incluida la revisión de propuestas.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Administración y catálogos · Principal |
| Actores | SuperUsuario, Usuario |
| Precondición | Sesión raíz para gobernar el catálogo; consulta según visibilidad |
| Entradas | Nombre, temática padre, propuesta, decisión o visibilidad |
| Salidas y postcondición | Catálogo consultable con cambios y propuestas resueltas |
| Dependencias y carriles | Interfaz · Servidor · PostgreSQL |
| Estado | Implementado |

**Flujo principal.** Consultar nombres y propuestas → Exigir sesión raíz y validar identificador y nombre → Aprobar o rechazar y resolver referencias → Comunicar revisión según acción.

**Flujos alternativos.** Si no se cumple «Revisar propuesta» → crear, renombrar, ocultar o eliminar según operación. Si no se cumple «Cambio desde el panel» → devolver opciones visibles para el contexto.

**Excepciones.** Un nombre no admisible o una propuesta inexistente se devuelven al panel como error de operación.

![Figura 48. Administración de temáticas y etiquetas](03_diagramas_svg/DA-048_administracion_de_tematicas_y_etiquetas.svg)

Figura 48. DA-048 · Administración de temáticas y etiquetas. [Fuente editable](02_diagramas_fuente/modulos/administracion_y_catalogos/DA-048_administracion_de_tematicas_y_etiquetas.puml) · [Imagen PNG](04_diagramas_png/DA-048_administracion_de_tematicas_y_etiquetas.png)

**Explicación y reglas.** Las propuestas proceden de formularios de perfil o campaña. La revisión de una temática puede requerir reemplazo. Las etiquetas pertenecen a una temática.

**Responsabilidades.** Interfaz — Consultar nombres y propuestas / Servidor — Exigir sesión raíz y validar identificador y nombre, Comunicar revisión según acción / PostgreSQL — Aprobar o rechazar y resolver referencias, Crear, renombrar, ocultar o eliminar según operación, Devolver opciones visibles para el contexto

**Implementación.** `app/api/tematicas/route.ts:10 (GET)` · `app/api/etiquetas/route.ts:12 (GET)` · `lib/tematicas/acciones-tematicas.ts:27 (cambiarVisibilidadDeTematica)` · `lib/tematicas/acciones-tematicas.ts:50 (revisarTematica)` · `lib/tematicas/acciones-tematicas.ts:86 (crearTematicaDelPanel)` · `lib/tematicas/acciones-tematicas.ts:107 (editarTematica)` · `lib/tematicas/acciones-tematicas.ts:129 (borrarTematicaDelPanel)` · `lib/etiquetas/acciones-etiquetas.ts:34 (crearEtiquetaDelPanel)` · `lib/etiquetas/acciones-etiquetas.ts:53 (editarEtiqueta)` · `lib/etiquetas/acciones-etiquetas.ts:74 (borrarEtiquetaDelPanel)` · `lib/etiquetas/acciones-etiquetas.ts:91 (cambiarVisibilidadDeEtiqueta)` · `lib/etiquetas/acciones-etiquetas.ts:108 (revisarEtiqueta)` · `app/(panel)/sistema/tematicas/page.tsx:41 (TematicasPage)`

<a id="da-049"></a>

### DA-049 · Organizaciones y especialidades

**Objetivo.** Mantener las opciones de perfil y las asociaciones que delimitan especialidades.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Administración y catálogos · Principal |
| Actores | SuperUsuario, Usuario |
| Precondición | Catálogo disponible y sesión raíz para su mantenimiento |
| Entradas | Nombre, id, propuesta de organización, motivo o temáticas seleccionadas |
| Salidas y postcondición | Directorio de opciones actualizado o propuesta dictaminada |
| Dependencias y carriles | SuperUsuario · Servidor · PostgreSQL · Interfaz |
| Estado | Implementado |

**Flujo principal.** Abrir catálogo del panel → Verificar sesión raíz → Validar nombre o id y tramitar alta, edición o baja → Refrescar catálogo y opciones de formularios.

**Flujos alternativos.** Si no se cumple «Cambio común de catálogo» → aprobar o registrar rechazo con motivo válido. Si no se cumple «Es organización propuesta» → guardar temáticas asociadas a especialidad.

**Excepciones.** Un rechazo de organización requiere un motivo con longitud válida. Una especialidad inexistente no puede recibir asociaciones.

![Figura 49. Organizaciones y especialidades](03_diagramas_svg/DA-049_organizaciones_y_especialidades.svg)

Figura 49. DA-049 · Organizaciones y especialidades. [Fuente editable](02_diagramas_fuente/modulos/administracion_y_catalogos/DA-049_organizaciones_y_especialidades.puml) · [Imagen PNG](04_diagramas_png/DA-049_organizaciones_y_especialidades.png)

**Explicación y reglas.** La revisión de organizaciones incluye aprobación y rechazo motivado. En especialidades la operación específica es asignar temáticas, utilizadas para delimitar el alcance supervisor.

**Responsabilidades.** SuperUsuario — Abrir catálogo del panel / Servidor — Verificar sesión raíz, Validar nombre o id y tramitar alta, edición o baja / PostgreSQL — Aprobar o registrar rechazo con motivo válido, Guardar temáticas asociadas a especialidad / Interfaz — Refrescar catálogo y opciones de formularios

**Implementación.** `app/api/organizaciones/route.ts:10 (GET)` · `app/api/especialidades/route.ts:9 (GET)` · `lib/usuarios/acciones-organizaciones.ts:32 (crearOrganizacionDelPanel)` · `lib/usuarios/acciones-organizaciones.ts:37 (editarOrganizacion)` · `lib/usuarios/acciones-organizaciones.ts:42 (borrarOrganizacionDelPanel)` · `lib/usuarios/acciones-organizaciones.ts:72 (aprobarOrganizacion)` · `lib/usuarios/acciones-organizaciones.ts:102 (rechazarOrganizacion)` · `lib/usuarios/acciones-especialidades.ts:26 (crearEspecialidadDelPanel)` · `lib/usuarios/acciones-especialidades.ts:31 (editarEspecialidad)` · `lib/usuarios/acciones-especialidades.ts:36 (borrarEspecialidadDelPanel)` · `lib/usuarios/acciones-especialidades.ts:44 (asignarTematicasAEspecialidad)` · `lib/catalogos/acciones-de-catalogo.ts:16 (accionesDeCatalogo)` · `lib/usuarios/especialidad-tematicas.ts:13 (gruposDeEspecialidades)` · `app/(panel)/sistema/especialidades/page.tsx:28 (EspecialidadesPage)` · `app/(panel)/sistema/organizaciones/page.tsx:28 (OrganizacionesPage)` · `app/(panel)/sistema/organizaciones/por-revisar/page.tsx:21 (OrganizacionesPorRevisarPage)`

<a id="da-050"></a>

### DA-050 · Panel del creador y métricas de recolección

**Objetivo.** Explicar la recolección de una campaña mediante volúmenes y evolución temporal.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Estadísticas y seguimiento · Principal |
| Actores | Creador |
| Precondición | Sesión del creador de la campaña |
| Entradas | Identificador y periodo de consulta |
| Salidas y postcondición | Indicadores generales, serie temporal y distribución por tipo |
| Dependencias y carriles | Creador · Servidor · PostgreSQL · Interfaz |
| Estado | Implementado |

**Flujo principal.** Elegir campaña y periodo → Comprobar titularidad → Calcular serie del periodo → Agrupar aportes por tipo → Leer datos de campaña → Incorporar última actualización → Dibujar gráfica y distribución.

**Flujos alternativos.** Si no se cumple «Campaña propia» → denegar acceso a métricas privadas.

**Excepciones.** Un id inválido, una campaña ausente o una cuenta ajena impiden consultar los datos privados.

![Figura 50. Panel del creador y métricas de recolección](03_diagramas_svg/DA-050_panel_del_creador_y_metricas_de_recoleccion.svg)

Figura 50. DA-050 · Panel del creador y métricas de recolección. [Fuente editable](02_diagramas_fuente/modulos/estadisticas_y_seguimiento/DA-050_panel_del_creador_y_metricas_de_recoleccion.puml) · [Imagen PNG](04_diagramas_png/DA-050_panel_del_creador_y_metricas_de_recoleccion.png)

**Explicación y reglas.** El endpoint de recolección usa Promise.all para pedir la serie, la distribución y los datos de campaña. Tras reunirlos consulta la marca de actualización. Las métricas generales se consultan por una ruta independiente.

**Responsabilidades.** Creador — Elegir campaña y periodo / Servidor — Comprobar titularidad, Incorporar última actualización, Denegar acceso a métricas privadas / PostgreSQL — Calcular serie del periodo, Agrupar aportes por tipo, Leer datos de campaña / Interfaz — Dibujar gráfica y distribución

**Implementación.** `app/api/campanas/[id]/metricas/route.ts:12 (GET)` · `app/api/campanas/[id]/recoleccion-diaria/route.ts:25 (GET)` · `lib/campanas/panel.ts:76 (ultimaActualizacionDeCampana)` · `lib/campanas/metricas-generales.ts:29 (obtenerMetricasGenerales)` · `lib/series-de-tiempo.ts:122 (serieDeTiempo)` · `app/(dashboard)/mis-campanas/[id]/panel/page.tsx:4 (PanelCampanaPage)`

<a id="da-051"></a>

### DA-051 · Tableros administrativos y de revisión

**Objetivo.** Ofrecer indicadores agregados adecuados a cada responsabilidad y periodo.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Estadísticas y seguimiento · Principal |
| Actores | SuperUsuario, Supervisor, Revisor |
| Precondición | Acceso a la zona raíz, supervisión o revisión correspondiente |
| Entradas | Periodo, criterios de filtro y ámbito del panel |
| Salidas y postcondición | Totales, series y consultas de detalle restringidas al ámbito |
| Dependencias y carriles | Interfaz · Servidor · PostgreSQL |
| Estado | Implementado |

**Flujo principal.** Seleccionar tablero, intervalo y detalle → Resolver zona y ámbito autorizado → Agregar filas para indicadores y series → Organizar resultados por periodo y categoría → Mostrar indicadores y gráficas.

**Flujos alternativos.** Si no se cumple «Hay datos en el intervalo» → presentar estado vacío o contadores en cero.

**Excepciones.** Un periodo vacío puede producir series sin actividad. Un fallo de consulta se trata en el servicio o en la pantalla correspondiente.

![Figura 51. Tableros administrativos y de revisión](03_diagramas_svg/DA-051_tableros_administrativos_y_de_revision.svg)

Figura 51. DA-051 · Tableros administrativos y de revisión. [Fuente editable](02_diagramas_fuente/modulos/estadisticas_y_seguimiento/DA-051_tableros_administrativos_y_de_revision.puml) · [Imagen PNG](04_diagramas_png/DA-051_tableros_administrativos_y_de_revision.png)

**Explicación y reglas.** Los paneles de sistema, organizaciones, usuarios, campañas y aportes comparten criterios de periodo. La supervisión y la revisión delimitan las filas con sus propias consultas.

**Responsabilidades.** Interfaz — Seleccionar tablero, intervalo y detalle, Mostrar indicadores y gráficas, Presentar estado vacío o contadores en cero / Servidor — Resolver zona y ámbito autorizado, Organizar resultados por periodo y categoría / PostgreSQL — Agregar filas para indicadores y series

**Implementación.** `lib/sistema/resumen.ts:151 (obtenerResumenDelSistema)` · `lib/usuarios/dashboard.ts:121 (obtenerDashboardDeUsuarios)` · `lib/usuarios/dashboard-de-organizaciones.ts:92 (obtenerDashboardDeOrganizaciones)` · `lib/aportes/dashboard.ts:72 (obtenerDashboardDeAportes)` · `lib/revisiones/dashboard.ts:38 (obtenerDashboardDelRevisor)` · `lib/supervision/dashboard.ts:110 (obtenerDashboardDelSupervisor)` · `app/(panel)/sistema/campanas/dashboard/page.tsx:43 (DashboardDeCampanasPage)` · `lib/series-de-tiempo.ts:122 (serieDeTiempo)` · `app/(dashboard)/revisiones/page.tsx:19 (RevisionesPage)` · `app/(dashboard)/supervision/[campaignId]/panel/page.tsx:17 (SupervisedCampaignPanel)` · `app/(panel)/aportes/page.tsx:56 (BandejaDeAportesPage)` · `app/(panel)/sistema/page.tsx:157 (PanelDelSistemaPage)` · `app/(panel)/aportes/dashboard/page.tsx:42 (DashboardDeAportesPage)` · `app/(panel)/sistema/campanas/page.tsx:45 (ListadoDeCampanasPage)` · `app/(panel)/sistema/campanas/[id]/page.tsx:33 (PanelDeCampanaSistemaPage)` · `app/(panel)/sistema/organizaciones/dashboard/page.tsx:36 (DashboardDeOrganizacionesPage)` · `app/(panel)/supervisar/dashboard/page.tsx:21 (SupervisarDashboardPage)` · `app/(panel)/supervisar/[campaignId]/panel/page.tsx:17 (SupervisedCampaignPanel)` · `app/(panel)/usuarios/dashboard/page.tsx:40 (DashboardDeUsuariosPage)`

<a id="da-052"></a>

### DA-052 · Inicio y bandeja de pendientes

**Objetivo.** Dirigir la atención a tareas concretas desde el inicio personal o el panel.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Estadísticas y seguimiento · Principal |
| Actores | Usuario, SuperUsuario |
| Precondición | Sesión personal o raíz según la vista |
| Entradas | Roles, asignaciones, fechas y pendientes vigentes |
| Salidas y postcondición | Resumen personal o lista priorizada con destino de atención |
| Dependencias y carriles | Interfaz · Servidor · PostgreSQL |
| Estado | Implementado |

**Flujo principal.** Abrir inicio o pendientes → Resolver el tipo de sesión → Reunir tareas administrativas pendientes → Ordenar pendientes por los criterios de urgencia → Presentar accesos a las tareas.

**Flujos alternativos.** Si no se cumple «Panel raíz» → reunir tareas personales según rol y relación.

**Excepciones.** Una cuenta sin tareas elegibles recibe una bandeja vacía. Las tareas de la raíz requieren su sesión independiente.

![Figura 52. Inicio y bandeja de pendientes](03_diagramas_svg/DA-052_inicio_y_bandeja_de_pendientes.svg)

Figura 52. DA-052 · Inicio y bandeja de pendientes. [Fuente editable](02_diagramas_fuente/modulos/estadisticas_y_seguimiento/DA-052_inicio_y_bandeja_de_pendientes.puml) · [Imagen PNG](04_diagramas_png/DA-052_inicio_y_bandeja_de_pendientes.png)

**Explicación y reglas.** El inicio combina información de participación y progreso. Las listas de pendientes reúnen tareas con urgencia y enlaces según las responsabilidades de la sesión.

**Responsabilidades.** Interfaz — Abrir inicio o pendientes, Presentar accesos a las tareas / Servidor — Resolver el tipo de sesión, Ordenar pendientes por los criterios de urgencia / PostgreSQL — Reunir tareas administrativas pendientes, Reunir tareas personales según rol y relación

**Implementación.** `app/(dashboard)/inicio/page.tsx:55 (InicioPage)` · `lib/usuarios/inicio.ts:77 (campanasParaTi)` · `lib/pendientes/del-usuario.ts:361 (pendientesDelUsuario)` · `lib/pendientes/del-panel.ts:198 (pendientesDelPanel)` · `lib/pendientes/tipos.ts:91 (ordenarPendientes)` · `app/(dashboard)/pendientes/page.tsx:19 (PendientesPage)` · `app/(panel)/sistema/pendientes/page.tsx:25 (PendientesDelPanelPage)`

<a id="da-053"></a>

### DA-053 · EXP por aceptación y ajustes posteriores

**Objetivo.** Acreditar la experiencia por contribuciones aceptadas y compensarla cuando cambia el dictamen por reporte.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Gamificación · Principal |
| Actores | Aportador |
| Precondición | Aceptación elegible con cuenta o ajuste de un aporte previamente premiado |
| Entradas | Tipo, calificación, periodo especial, parámetros y cuota |
| Salidas y postcondición | Movimiento de EXP y contadores actualizados, o saldo pendiente de reparación |
| Dependencias y carriles | Servidor · PostgreSQL · Planificador |
| Estado | Implementado |

**Flujo principal.** Detectar aceptación elegible → Abrir punto de recuperación y comprobar premio previo → Calcular EXP, multiplicadores y bono de cuota aplicable → Guardar movimiento y evaluar rango y medallas → Devolver avisos de progreso.

**Flujos alternativos.** Si no se cumple «Operación completada» → volver al punto de recuperación; reintentar aceptados con EXP pendiente.

**Excepciones.** Un fallo parcial deja la aceptación confirmable y la recompensa pendiente de reparación. Un ajuste ya contabilizado no debe acreditarse dos veces.

![Figura 53. EXP por aceptación y ajustes posteriores](03_diagramas_svg/DA-053_exp_por_aceptacion_y_ajustes_posteriores.svg)

Figura 53. DA-053 · EXP por aceptación y ajustes posteriores. [Fuente editable](02_diagramas_fuente/modulos/gamificacion/DA-053_exp_por_aceptacion_y_ajustes_posteriores.puml) · [Imagen PNG](04_diagramas_png/DA-053_exp_por_aceptacion_y_ajustes_posteriores.png)

**Explicación y reglas.** La estimación por tipo no acredita puntos. La aceptación puede sobrevivir a un fallo de recompensa gracias al SAVEPOINT. Reportar o restituir un aporte puede producir movimientos compensatorios.

**Responsabilidades.** Servidor — Detectar aceptación elegible, Calcular EXP, multiplicadores y bono de cuota aplicable, Devolver avisos de progreso / PostgreSQL — Abrir punto de recuperación y comprobar premio previo, Guardar movimiento y evaluar rango y medallas, Volver al punto de recuperación / Planificador — Reintentar aceptados con EXP pendiente

**Implementación.** `lib/gamificacion/recompensas.ts:288 (recompensarAporteAceptado)` · `lib/gamificacion/recompensas.ts:350 (descontarAportePorReporte)` · `lib/gamificacion/recompensas.ts:410 (restaurarAportePorReporteDescartado)` · `lib/gamificacion/recompensas.ts:302 (repararRecompensasPendientes)` · `lib/gamificacion/exp-reglas.ts:42 (redondearExp)` · `lib/gamificacion/evaluacion.ts:24 (valoresDeMedallas)` · `app/api/progreso/exp-por-tipo/route.ts:9 (GET)`

<a id="da-054"></a>

### DA-054 · Misiones periódicas y sorpresa semanal

**Objetivo.** Actualizar el avance de las misiones vigentes y entregar sus recompensas.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Gamificación · Principal |
| Actores | Usuario |
| Precondición | Cuenta con actividad o consulta de misiones |
| Entradas | Cuenta, periodo, eventos de aporte o guardado y catálogo |
| Salidas y postcondición | Instancias de misión y avance o recompensa |
| Dependencias y carriles | Servidor · PostgreSQL · Interfaz |
| Estado | Implementado |

**Flujo principal.** Abrir o recuperar misiones del periodo → Leer eventos pertinentes de la cuenta → Calcular avance de cada misión vigente → Registrar cumplimiento y tramitar EXP u objeto → Presentar misiones y pistas disponibles.

**Flujos alternativos.** Si no se cumple «Cumple condición de recompensa» → conservar avance recalculado.

**Excepciones.** El servicio captura fallos de recálculo para que el envío siga su curso. La actividad posterior permite reevaluar avance.

![Figura 54. Misiones periódicas y sorpresa semanal](03_diagramas_svg/DA-054_misiones_periodicas_y_sorpresa_semanal.svg)

Figura 54. DA-054 · Misiones periódicas y sorpresa semanal. [Fuente editable](02_diagramas_fuente/modulos/gamificacion/DA-054_misiones_periodicas_y_sorpresa_semanal.puml) · [Imagen PNG](04_diagramas_png/DA-054_misiones_periodicas_y_sorpresa_semanal.png)

**Explicación y reglas.** Al abrir el periodo se asegura la asignación de misiones, incluida la sorpresa semanal. La vista limita lo que revela sobre una sorpresa todavía sin completar.

**Responsabilidades.** Servidor — Abrir o recuperar misiones del periodo, Calcular avance de cada misión vigente / PostgreSQL — Leer eventos pertinentes de la cuenta, Registrar cumplimiento y tramitar EXP u objeto, Conservar avance recalculado / Interfaz — Presentar misiones y pistas disponibles

**Implementación.** `lib/gamificacion/misiones.ts:394 (asegurarMisionesVigentes)` · `lib/gamificacion/misiones.ts:132 (actualizarMisiones)` · `lib/gamificacion/misiones.ts:582 (obtenerMisiones)` · `lib/gamificacion/misiones-sorpresa.ts:33 (MISIONES_SORPRESA)` · `lib/gamificacion/inventario.ts:268 (entregarObjetosDeMisiones)` · `app/(dashboard)/progreso/misiones/page.tsx:25 (MisionesPage)`

<a id="da-055"></a>

### DA-055 · Racha y protección de días

**Objetivo.** Calcular continuidad de participación y aplicar protección de días elegibles.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Gamificación · Principal |
| Actores | Aportador |
| Precondición | Actividad de aporte o revisión periódica del paso del tiempo |
| Entradas | Días con aportes, días protegidos, inventario y sanción |
| Salidas y postcondición | Racha recalculada, calendario y posibles avisos |
| Dependencias y carriles | Servidor · PostgreSQL · Interfaz |
| Estado | Implementado |

**Flujo principal.** Reunir días aportados y protegidos → Consumir protector y registrar día cubierto → Recalcular tramo y detectar inicio, extensión o ruptura → Guardar racha y eventos aplicables → Mostrar calendario o celebración al consultarlo.

**Flujos alternativos.** Si no se cumple «Revisión periódica con día protegible» → continuar con el historial disponible.

**Excepciones.** Un protector solo se gasta si hay un día y una racha elegibles. La sanción bloqueante impide la protección automática.

![Figura 55. Racha y protección de días](03_diagramas_svg/DA-055_racha_y_proteccion_de_dias.svg)

Figura 55. DA-055 · Racha y protección de días. [Fuente editable](02_diagramas_fuente/modulos/gamificacion/DA-055_racha_y_proteccion_de_dias.puml) · [Imagen PNG](04_diagramas_png/DA-055_racha_y_proteccion_de_dias.png)

**Explicación y reglas.** Un día protegido mantiene la continuidad sin sumar un día aportado. El proceso periódico revisa días terminados y puede consumir protectores. Los avisos de racha tienen una ventana horaria.

**Responsabilidades.** Servidor — Reunir días aportados y protegidos, Continuar con el historial disponible, Recalcular tramo y detectar inicio, extensión o ruptura / PostgreSQL — Consumir protector y registrar día cubierto, Guardar racha y eventos aplicables / Interfaz — Mostrar calendario o celebración al consultarlo

**Implementación.** `lib/gamificacion/racha.ts:84 (actualizarRacha)` · `lib/gamificacion/racha.ts:326 (revisarRachas)` · `lib/gamificacion/racha.ts:275 (avisarRachas)` · `lib/gamificacion/racha-reglas.ts:27 (calcularRacha)` · `lib/gamificacion/racha-reglas.ts:71 (diasAProteger)` · `app/api/progreso/racha/route.ts:9 (GET)`

<a id="da-056"></a>

### DA-056 · Reto del día y elección de recompensa

**Objetivo.** Administrar el desafío diario desde la elección inicial hasta el premio.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Gamificación · Principal |
| Actores | Usuario |
| Precondición | Sesión propia y reto del día |
| Entradas | Decisión de iniciar, posponer, cambiar misión o elegir objeto |
| Salidas y postcondición | Estado del reto, avance y recompensa si procede |
| Dependencias y carriles | Usuario · Servidor · PostgreSQL · Interfaz |
| Estado | Implementado |

**Flujo principal.** Consultar reto → Recuperar estado del día → Comprobar objeto elegido y disponibilidad → Registrar elección → Mostrar estado actualizado.

**Flujos alternativos.** Si no se cumple «Hay recompensa y se solicita canje» → iniciar, posponer o pedir cambio de misión; aplicar reglas del día y del reloj; registrar avance al producirse un aporte elegible.

**Excepciones.** Un objeto distinto de potenciador o protector se rechaza. Sin premio pendiente, el canje responde 409.

![Figura 56. Reto del día y elección de recompensa](03_diagramas_svg/DA-056_reto_del_dia_y_eleccion_de_recompensa.svg)

Figura 56. DA-056 · Reto del día y elección de recompensa. [Fuente editable](02_diagramas_fuente/modulos/gamificacion/DA-056_reto_del_dia_y_eleccion_de_recompensa.puml) · [Imagen PNG](04_diagramas_png/DA-056_reto_del_dia_y_eleccion_de_recompensa.png)

**Explicación y reglas.** El envío de aportes alimenta el avance. La revisión del aporte puede afectar el resultado. Elegir un objeto requiere que haya una recompensa pendiente y una opción válida.

**Responsabilidades.** Usuario — Consultar reto / Servidor — Recuperar estado del día, Comprobar objeto elegido y disponibilidad, Aplicar reglas del día y del reloj / PostgreSQL — Registrar elección, Registrar avance al producirse un aporte elegible / Interfaz — Iniciar, posponer o pedir cambio de misión, Mostrar estado actualizado

**Implementación.** `app/api/progreso/reto/route.ts:18 (GET)` · `app/api/progreso/reto/route.ts:30 (POST)` · `lib/gamificacion/reto-del-dia.ts:211 (retoDeHoy)` · `lib/gamificacion/reto-del-dia.ts:262 (empezarReto)` · `lib/gamificacion/reto-del-dia.ts:300 (cambiarMision)` · `lib/gamificacion/reto-del-dia.ts:346 (avanzarReto)` · `lib/gamificacion/inventario.ts:182 (elegirRecompensaDelReto)` · `lib/gamificacion/reto-podio.ts:47 (reevaluarConfirmacion)`

<a id="da-057"></a>

### DA-057 · Trayectoria, medallas e historial de EXP

**Objetivo.** Explicar el progreso individual y el origen de los movimientos de experiencia.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Gamificación · Principal |
| Actores | Usuario |
| Precondición | Cuenta autenticada |
| Entradas | Pantalla, categoría de movimiento, periodo o página |
| Salidas y postcondición | Trayectoria, medallas y detalle de movimientos propios |
| Dependencias y carriles | Usuario · Servidor · PostgreSQL · Interfaz |
| Estado | Implementado |

**Flujo principal.** Abrir sección de progreso → Resolver identidad y tipo de consulta → Filtrar y paginar movimientos de la persona → Presentar detalle y niveles alcanzados.

**Flujos alternativos.** Si no se cumple «Historial» → leer progreso y requisitos de rangos o medallas.

**Excepciones.** Los movimientos se restringen a la persona con sesión. Los servicios de consulta pueden devolver datos no disponibles.

![Figura 57. Trayectoria, medallas e historial de EXP](03_diagramas_svg/DA-057_trayectoria_medallas_e_historial_de_exp.svg)

Figura 57. DA-057 · Trayectoria, medallas e historial de EXP. [Fuente editable](02_diagramas_fuente/modulos/gamificacion/DA-057_trayectoria_medallas_e_historial_de_exp.puml) · [Imagen PNG](04_diagramas_png/DA-057_trayectoria_medallas_e_historial_de_exp.png)

**Explicación y reglas.** El historial conserva el vínculo entre ajustes y movimientos originales cuando existe. La trayectoria compara la cuenta con requisitos por rango. Los datos de impacto contextualizan sus contribuciones.

**Responsabilidades.** Usuario — Abrir sección de progreso / Servidor — Resolver identidad y tipo de consulta / PostgreSQL — Filtrar y paginar movimientos de la persona, Leer progreso y requisitos de rangos o medallas / Interfaz — Presentar detalle y niveles alcanzados

**Implementación.** `app/api/progreso/historial-exp/route.ts:11 (GET)` · `lib/gamificacion/mi-progreso.ts:160 (obtenerCalificacionesDeAportes)` · `lib/gamificacion/medallas-pantalla.ts:27 (obtenerPantallaDeMedallas)` · `lib/gamificacion/historial-exp.ts:139 (obtenerPaginaDeMovimientos)` · `lib/gamificacion/tu-impacto.ts:30 (obtenerTuImpacto)` · `app/(dashboard)/progreso/page.tsx:46 (ResumenPage)` · `app/(dashboard)/progreso/historial/page.tsx:84 (HistorialDeExpPage)` · `app/(dashboard)/progreso/medallas/page.tsx:14 (MedallasPage)` · `app/(dashboard)/progreso/trayectoria/page.tsx:12 (TrayectoriaPage)`

<a id="da-058"></a>

### DA-058 · Clasificación y perfiles de participantes

**Objetivo.** Consultar posiciones y perfiles respetando las preferencias de exposición.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Gamificación · Principal |
| Actores | Usuario |
| Precondición | Sesión para el perfil de participante; visibilidad según clasificación o campaña |
| Entradas | Categoría, periodo, temática, participante o campaña |
| Salidas y postcondición | Tabla de líderes, perfil visible o aportes destacados |
| Dependencias y carriles | Usuario · Servidor · PostgreSQL · Interfaz |
| Estado | Implementado |

**Flujo principal.** Elegir categoría o participante → Validar identificador y ámbito → Seleccionar filas elegibles con filtros de visibilidad → Mostrar clasificación, figura o destacados permitidos.

**Flujos alternativos.** Si no se cumple «Perfil o filas disponibles» → mostrar ausencia de perfil o resultados.

**Excepciones.** La ficha de un participante inelegible o con id incorrecto devuelve recurso no encontrado.

![Figura 58. Clasificación y perfiles de participantes](03_diagramas_svg/DA-058_clasificacion_y_perfiles_de_participantes.svg)

Figura 58. DA-058 · Clasificación y perfiles de participantes. [Fuente editable](02_diagramas_fuente/modulos/gamificacion/DA-058_clasificacion_y_perfiles_de_participantes.puml) · [Imagen PNG](04_diagramas_png/DA-058_clasificacion_y_perfiles_de_participantes.png)

**Explicación y reglas.** La clasificación aplica condiciones de elegibilidad y la preferencia de aparición. Las fichas pueden presentar la figura del participante y destacados sujetos a sus reglas de visibilidad.

**Responsabilidades.** Usuario — Elegir categoría o participante / Servidor — Validar identificador y ámbito / PostgreSQL — Seleccionar filas elegibles con filtros de visibilidad / Interfaz — Mostrar clasificación, figura o destacados permitidos, Mostrar ausencia de perfil o resultados

**Implementación.** `lib/gamificacion/clasificacion.ts:130 (obtenerClasificacion)` · `lib/gamificacion/clasificacion.ts:327 (obtenerPerfilDeParticipante)` · `lib/gamificacion/clasificacion.ts:314 (apareceEnLaClasificacion)` · `app/api/campanas/[id]/destacados/route.ts:8 (GET)` · `lib/aportes/destacados.ts:41 (aportesDestacadosDe)` · `app/(dashboard)/participantes/[id]/page.tsx:14 (PerfilDeParticipante)` · `app/(dashboard)/progreso/leaderboard/page.tsx:62 (LideresPage)`

<a id="sec-18"></a>

## 18. Diagramas de procesos secundarios



<a id="da-016"></a>

### DA-016 · Marcadores personales de campaña

**Objetivo.** Mantener una lista personal de campañas para volver a ellas.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Exploración y comunidad · Secundaria |
| Actores | Usuario |
| Precondición | Sesión personal y campaña identificada |
| Entradas | Campaña y orden de guardar o quitar |
| Salidas y postcondición | Colección de campañas guardadas actualizada |
| Dependencias y carriles | Usuario · Servidor · PostgreSQL · Interfaz |
| Estado | Implementado |

**Flujo principal.** Pulsar el marcador → Verificar sesión → Insertar relación de guardado → Actualizar misiones → Reflejar el estado del marcador.

**Flujos alternativos.** Si no se cumple «Guardar» → eliminar relación de guardado.

**Excepciones.** Una petición sin sesión no puede modificar los marcadores personales.

![Figura 16. Marcadores personales de campaña](03_diagramas_svg/DA-016_marcadores_personales_de_campana.svg)

Figura 16. DA-016 · Marcadores personales de campaña. [Fuente editable](02_diagramas_fuente/modulos/exploracion_y_comunidad/DA-016_marcadores_personales_de_campana.puml) · [Imagen PNG](04_diagramas_png/DA-016_marcadores_personales_de_campana.png)

**Explicación y reglas.** Guardar puede contribuir al avance de misiones. La retirada elimina la relación de la cuenta con su marcador.

**Responsabilidades.** Usuario — Pulsar el marcador / Servidor — Verificar sesión, Actualizar misiones / PostgreSQL — Insertar relación de guardado, Eliminar relación de guardado / Interfaz — Reflejar el estado del marcador

**Implementación.** `app/api/campanas/[id]/guardar/route.ts:14 (POST)` · `app/api/campanas/[id]/guardar/route.ts:51 (DELETE)`

<a id="da-017"></a>

### DA-017 · Información pública y contacto

**Objetivo.** Poner a disposición del visitante el contenido institucional y legal publicado.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Exploración y comunidad · Secundaria |
| Actores | Visitante |
| Precondición | Acceso a la navegación pública |
| Entradas | Destino institucional, términos, privacidad o contacto |
| Salidas y postcondición | Contenido informativo y campos pendientes visibles |
| Dependencias y carriles | Visitante · Interfaz · Servidor |
| Estado | Parcial · canal pendiente |

**Flujo principal.** Elegir página informativa → Mostrar que el canal está pendiente de definición.

**Flujos alternativos.** Si no se cumple «Destino de contacto» → resolver contenido institucional o datos legales; mostrar el texto disponible.

**Excepciones.** El contacto aparece como información pendiente y los datos legales sin definir se muestran como tales.

![Figura 17. Información pública y contacto](03_diagramas_svg/DA-017_informacion_publica_y_contacto.svg)

Figura 17. DA-017 · Información pública y contacto. [Fuente editable](02_diagramas_fuente/modulos/exploracion_y_comunidad/DA-017_informacion_publica_y_contacto.puml) · [Imagen PNG](04_diagramas_png/DA-017_informacion_publica_y_contacto.png)

**Explicación y reglas.** La página de contacto anuncia que falta definir un canal. El responsable, el domicilio y el correo se encuentran pendientes en la configuración editorial.

**Responsabilidades.** Visitante — Elegir página informativa / Interfaz — Mostrar que el canal está pendiente de definición, Mostrar el texto disponible / Servidor — Resolver contenido institucional o datos legales

**Implementación.** `app/sobre-nosotros/page.tsx:12 (SobreNosotrosPage)` · `app/terminos/page.tsx:199 (TerminosPage)` · `app/privacidad/page.tsx:218 (PrivacidadPage)` · `app/contacto/page.tsx:12 (ContactoPage)` · `lib/legal.ts:9 (RESPONSABLE)`

<a id="da-022"></a>

### DA-022 · Periodo especial y multiplicador

**Objetivo.** Delimitar el intervalo en que una campaña concede un multiplicador especial.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Campañas · Secundaria |
| Actores | Creador |
| Precondición | Campaña propia |
| Entradas | Fechas, multiplicador e insignia o solicitud de retirada |
| Salidas y postcondición | Configuración especial o retirada de la marca |
| Dependencias y carriles | Creador · PostgreSQL · Servidor · Interfaz |
| Estado | Implementado |

**Flujo principal.** Configurar periodo especial → Quitar marca y configuración si corresponde.

**Flujos alternativos.** Si no se cumple «Retirar» → validar autoría, estado, intervalo e insignia; guardar periodo y multiplicador. Si no se cumple «Reglas satisfechas» → devolver motivo de rechazo.

**Excepciones.** El periodo fuera de vigencia o el multiplicador no entero se rechazan. Solo el creador puede modificar la condición especial.

![Figura 22. Periodo especial y multiplicador](03_diagramas_svg/DA-022_periodo_especial_y_multiplicador.svg)

Figura 22. DA-022 · Periodo especial y multiplicador. [Fuente editable](02_diagramas_fuente/modulos/campanas/DA-022_periodo_especial_y_multiplicador.puml) · [Imagen PNG](04_diagramas_png/DA-022_periodo_especial_y_multiplicador.png)

**Explicación y reglas.** El alta requiere campaña activa o pausada, periodo dentro de la vigencia y multiplicador entero dentro del máximo. El cálculo de EXP consulta la vigencia del periodo.

**Responsabilidades.** Creador — Configurar periodo especial / PostgreSQL — Quitar marca y configuración si corresponde, Guardar periodo y multiplicador / Servidor — Validar autoría, estado, intervalo e insignia / Interfaz — Devolver motivo de rechazo

**Implementación.** `app/api/campanas/[id]/especial/route.ts:21 (PUT)` · `app/api/campanas/[id]/especial/route.ts:35 (DELETE)` · `lib/campanas/especial.ts:36 (guardarEspecial)` · `lib/campanas/especial.ts:84 (quitarEspecial)` · `lib/campanas/especial.ts:104 (multiplicadorDeXp)` · `app/(dashboard)/mis-campanas/[id]/especial/page.tsx:42 (CampanaEspecialPage)`

<a id="da-059"></a>

### DA-059 · Personalización y composición de avatar

**Objetivo.** Guardar una apariencia admisible y componer las imágenes que la representan.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Gamificación · Secundaria |
| Actores | Usuario |
| Precondición | Cuenta con etapa y apariencia resolubles |
| Entradas | Piezas, colores, objetos disponibles y recurso gráfico solicitado |
| Salidas y postcondición | Apariencia guardada o recurso de avatar compuesto |
| Dependencias y carriles | Usuario · Servidor · Interfaz · PostgreSQL |
| Estado | Implementado |

**Flujo principal.** Abrir editor → Reunir etapa, apariencia, objetos y manifiesto → Previsualizar piezas y tintes → Confirmar combinación → Verificar elementos permitidos para la cuenta → Guardar apariencia → Componer capas, iconos o retrato al solicitarlos.

**Flujos alternativos.** Si no se cumple «Combinación válida» → mostrar motivo del rechazo.

**Excepciones.** Una combinación rechazada no se guarda. La composición de un recurso inexistente o no visible no entrega la imagen.

![Figura 59. Personalización y composición de avatar](03_diagramas_svg/DA-059_personalizacion_y_composicion_de_avatar.svg)

Figura 59. DA-059 · Personalización y composición de avatar. [Fuente editable](02_diagramas_fuente/modulos/gamificacion/DA-059_personalizacion_y_composicion_de_avatar.puml) · [Imagen PNG](04_diagramas_png/DA-059_personalizacion_y_composicion_de_avatar.png)

**Explicación y reglas.** La pantalla carga etapa, apariencia, objetos y manifiesto en paralelo. La composición del participante verifica su visibilidad. Las rutas de capas e iconos validan el recurso solicitado.

**Responsabilidades.** Usuario — Abrir editor, Confirmar combinación / Servidor — Reunir etapa, apariencia, objetos y manifiesto, Verificar elementos permitidos para la cuenta, Componer capas, iconos o retrato al solicitarlos / Interfaz — Previsualizar piezas y tintes, Mostrar motivo del rechazo / PostgreSQL — Guardar apariencia

**Implementación.** `app/api/avatar/route.ts:48 (GET)` · `app/api/avatar/route.ts:59 (PUT)` · `app/api/avatar/manifiesto/route.ts:10 (GET)` · `app/api/avatar/capas/[...ruta]/route.ts:14 (GET)` · `app/api/avatar/iconos/[clave]/route.ts:19 (GET)` · `app/api/avatar/retrato/route.ts:9 (GET)` · `app/api/avatar/participantes/[id]/route.ts:19 (GET)` · `lib/gamificacion/avatar.ts:141 (guardarAvatar)` · `lib/gamificacion/avatar.ts:252 (componerRetrato)` · `app/(dashboard)/progreso/avatar/page.tsx:22 (AvatarPage)`

<a id="da-060"></a>

### DA-060 · Celebraciones e inventario de objetos

**Objetivo.** Presentar eventos personales pendientes y registrar las decisiones sobre recompensas.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Gamificación · Secundaria |
| Actores | Usuario |
| Precondición | Cuenta con sesión |
| Entradas | Eventos sin presentar, ids vistos y decisión sobre un objeto |
| Salidas y postcondición | Celebraciones reconocidas o decisión aplicada al inventario |
| Dependencias y carriles | Interfaz · Servidor · Usuario · PostgreSQL |
| Estado | Implementado |

**Flujo principal.** Solicitar celebraciones pendientes → Reunir eventos y objetos de la cuenta → Presentar bienvenida, logro o recompensa disponible → Elegir acción sobre la instancia → Aplicar solo si continúa pendiente.

**Flujos alternativos.** Si no se cumple «Requiere decisión de objeto» → marcar como vistos los eventos indicados.

**Excepciones.** Una acción de objeto mal formada devuelve 400. Si ya se resolvió la instancia se devuelve 409.

![Figura 60. Celebraciones e inventario de objetos](03_diagramas_svg/DA-060_celebraciones_e_inventario_de_objetos.svg)

Figura 60. DA-060 · Celebraciones e inventario de objetos. [Fuente editable](02_diagramas_fuente/modulos/gamificacion/DA-060_celebraciones_e_inventario_de_objetos.puml) · [Imagen PNG](04_diagramas_png/DA-060_celebraciones_e_inventario_de_objetos.png)

**Explicación y reglas.** La bienvenida y los logros se presentan a partir del estado de la cuenta. Una decisión sobre un objeto ya resuelto devuelve conflicto. Los potenciadores activos y en espera se mantienen según presencia y caducidad.

**Responsabilidades.** Interfaz — Solicitar celebraciones pendientes, Presentar bienvenida, logro o recompensa disponible / Servidor — Reunir eventos y objetos de la cuenta / Usuario — Elegir acción sobre la instancia / PostgreSQL — Aplicar solo si continúa pendiente, Marcar como vistos los eventos indicados

**Implementación.** `app/api/progreso/celebraciones/route.ts:12 (GET)` · `app/api/progreso/celebraciones/route.ts:35 (POST)` · `lib/gamificacion/celebraciones.ts:254 (obtenerCelebracionesPendientes)` · `lib/gamificacion/celebraciones.ts:277 (marcarCelebracionesVistas)` · `lib/gamificacion/inventario.ts:315 (decidirObjeto)` · `lib/gamificacion/inventario.ts:44 (mantenerPotenciadores)` · `lib/gamificacion/guia-primera-semana.ts:24 (obtenerGuia)`

<a id="da-061"></a>

### DA-061 · Disponibilidad de la elección de enfoque

**Objetivo.** Delimitar el comportamiento alcanzable del endpoint de enfoque retirado.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Gamificación · Secundaria |
| Actores | Usuario |
| Precondición | Petición de consulta o elección del enfoque |
| Entradas | Método GET o PUT |
| Salidas y postcondición | HTTP 404 en la versión analizada |
| Dependencias y carriles | Interfaz · Servidor |
| Estado | Desactivado en esta versión |

**Flujo principal.** Solicitar consulta o cambio de enfoque → Evaluar interruptor de funcionalidad desactivado → Devolver recurso no encontrado antes de leer la sesión.

**Flujos alternativos.** El tramo representado tiene una sola salida normal.

**Excepciones.** Ambos métodos terminan antes de leer una sesión. La rama de elección del servicio permanece inalcanzable en este commit.

![Figura 61. Disponibilidad de la elección de enfoque](03_diagramas_svg/DA-061_disponibilidad_de_la_eleccion_de_enfoque.svg)

Figura 61. DA-061 · Disponibilidad de la elección de enfoque. [Fuente editable](02_diagramas_fuente/modulos/gamificacion/DA-061_disponibilidad_de_la_eleccion_de_enfoque.puml) · [Imagen PNG](04_diagramas_png/DA-061_disponibilidad_de_la_eleccion_de_enfoque.png)

**Explicación y reglas.** El interruptor constante vale false. Los métodos de elección y el quinto paso de bienvenida permanecen en el código detrás de esa condición. La figura muestra el recorrido alcanzable de esta versión.

**Responsabilidades.** Interfaz — Solicitar consulta o cambio de enfoque / Servidor — Evaluar interruptor de funcionalidad desactivado, Devolver recurso no encontrado antes de leer la sesión

**Implementación.** `app/api/progreso/enfoque/route.ts:13 (GET)` · `app/api/progreso/enfoque/route.ts:28 (PUT)` · `lib/gamificacion/enfoque-activo.ts:6 (ENFOQUE_ACTIVO)` · `lib/gamificacion/enfoque.ts:59 (elegirEnfoque)`

<a id="da-062"></a>

### DA-062 · Bandeja y entrega de notificaciones

**Objetivo.** Entregar y administrar avisos internos ligados a hechos de negocio.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Comunicación · Secundaria |
| Actores | Usuario |
| Precondición | Evento de negocio dirigido a una cuenta o usuario que abre su bandeja |
| Entradas | Destinatario, tipo, contenido, página, filtro y acción de lectura o limpieza |
| Salidas y postcondición | Aviso persistido o bandeja actualizada |
| Dependencias y carriles | Servidor · PostgreSQL · Interfaz · Usuario |
| Estado | Implementado |

**Flujo principal.** Crear aviso por evento de negocio → Registrar notificación de destinatario → Consultar bandeja paginada y contador → Marcar, eliminar o limpiar → Comprobar propiedad y proteger invitación pendiente → Aplicar a las notificaciones elegibles.

**Flujos alternativos.** El tramo representado tiene una sola salida normal.

**Excepciones.** Una invitación de revisor pendiente queda protegida de la limpieza y el borrado individual.

![Figura 62. Bandeja y entrega de notificaciones](03_diagramas_svg/DA-062_bandeja_y_entrega_de_notificaciones.svg)

Figura 62. DA-062 · Bandeja y entrega de notificaciones. [Fuente editable](02_diagramas_fuente/modulos/comunicacion/DA-062_bandeja_y_entrega_de_notificaciones.puml) · [Imagen PNG](04_diagramas_png/DA-062_bandeja_y_entrega_de_notificaciones.png)

**Explicación y reglas.** La limpieza elimina leídas y antiguas, preservando invitaciones pendientes. Existen productores de avisos por hitos de campaña, intereses, revisión y moderación. La entrega externa depende de las preferencias y la configuración.

**Responsabilidades.** Servidor — Crear aviso por evento de negocio, Comprobar propiedad y proteger invitación pendiente / PostgreSQL — Registrar notificación de destinatario, Aplicar a las notificaciones elegibles / Interfaz — Consultar bandeja paginada y contador / Usuario — Marcar, eliminar o limpiar

**Implementación.** `app/api/notificaciones/route.ts:9 (GET)` · `app/api/notificaciones/route.ts:36 (PATCH)` · `app/api/notificaciones/route.ts:56 (DELETE)` · `app/api/notificaciones/[id]/route.ts:9 (PATCH)` · `app/api/notificaciones/[id]/route.ts:31 (DELETE)` · `lib/notificaciones/notificaciones.ts:68 (notificar)` · `lib/notificaciones/hitos-de-aportes.ts:14 (avisarAportesRecibidos)` · `lib/notificaciones/campanas-por-interes.ts:28 (MAXIMO_DE_CAMPANAS_NUEVAS_AL_DIA)` · `app/(dashboard)/notificaciones/page.tsx:19 (NotificacionesPage)`

<a id="da-063"></a>

### DA-063 · Suscripción y entrega Web Push

**Objetivo.** Habilitar avisos en un navegador y gestionar el ciclo de vida de su suscripción.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Comunicación · Secundaria |
| Actores | Usuario |
| Precondición | Navegador compatible, permiso y configuración push para envío |
| Entradas | Suscripción del dispositivo, clave pública, endpoint y aviso |
| Salidas y postcondición | Suscripción registrada, retirada o aviso presentado por el navegador |
| Dependencias y carriles | Usuario · Interfaz · Servidor · Servicio push |
| Estado | Implementado |

**Flujo principal.** Elegir avisos del dispositivo → Solicitar permiso y obtener suscripción → Validar destino y guardar suscripción → Despachar aviso cuando hay configuración → Procesar envío → Mostrar aviso recibido mediante el service worker.

**Flujos alternativos.** Si no se cumple «Activar» → retirar suscripción de la cuenta. Si no se cumple «Entrega disponible» → retirar suscripción si responde 404 o 410.

**Excepciones.** El navegador puede denegar permiso. Un endpoint ajeno a los proveedores permitidos se rechaza y los caducados se retiran al enviar.

![Figura 63. Suscripción y entrega Web Push](03_diagramas_svg/DA-063_suscripcion_y_entrega_web_push.svg)

Figura 63. DA-063 · Suscripción y entrega Web Push. [Fuente editable](02_diagramas_fuente/modulos/comunicacion/DA-063_suscripcion_y_entrega_web_push.puml) · [Imagen PNG](04_diagramas_png/DA-063_suscripcion_y_entrega_web_push.png)

**Explicación y reglas.** La ruta valida los destinos permitidos. Al enviar, un servicio que responde 404 o 410 da lugar a retirar la suscripción caducada.

**Responsabilidades.** Usuario — Elegir avisos del dispositivo / Interfaz — Solicitar permiso y obtener suscripción, Mostrar aviso recibido mediante el service worker / Servidor — Validar destino y guardar suscripción, Retirar suscripción de la cuenta, Despachar aviso cuando hay configuración, Retirar suscripción si responde 404 o 410 / Servicio push — Procesar envío

**Implementación.** `app/api/push/route.ts:10 (GET)` · `app/api/push/route.ts:17 (POST)` · `app/api/push/route.ts:33 (DELETE)` · `lib/notificaciones/push.ts:62 (guardarSuscripcion)` · `lib/notificaciones/push.ts:105 (enviarPush)` · `lib/notificaciones/push.ts:94 (borrarSuscripcion)` · `lib/notificaciones/registro-push.ts:66 (activarPush)` · `lib/notificaciones/registro-push.ts:90 (desactivarPush)` · `public/sw.js:6 (módulo)`

<a id="da-064"></a>

### DA-064 · Actualización de vistas en vivo

**Objetivo.** Reflejar cambios de contenido y novedades personales mientras la vista está abierta.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Comunicación · Secundaria |
| Actores | Visitante, Usuario, SuperUsuario |
| Precondición | Página con componente de actualización montado |
| Entradas | Último id de aviso, versión de contenido y señal de celebración |
| Salidas y postcondición | Versiones actualizadas y avisos personales cuando existe sesión |
| Dependencias y carriles | Interfaz · Servidor |
| Estado | Implementado |

**Flujo principal.** Solicitar referencia inicial → Resolver identidad y versiones → Consultar desde la última referencia → Escuchar cambios y consultar avisos propios → Responder con cambios → Actualizar referencia y vistas afectadas.

**Flujos alternativos.** Si no se cumple «Hay novedades» → esperar señal o hasta 25 segundos.

**Excepciones.** Parámetros de versión o de id inválidos reciben 400. La consulta puede finalizar sin cambios tras la espera.

![Figura 64. Actualización de vistas en vivo](03_diagramas_svg/DA-064_actualizacion_de_vistas_en_vivo.svg)

Figura 64. DA-064 · Actualización de vistas en vivo. [Fuente editable](02_diagramas_fuente/modulos/comunicacion/DA-064_actualizacion_de_vistas_en_vivo.puml) · [Imagen PNG](04_diagramas_png/DA-064_actualizacion_de_vistas_en_vivo.png)

**Explicación y reglas.** La primera consulta obtiene la referencia inicial. Con referencias válidas se escucha antes de consultar para reducir la ventana de pérdida. La espera termina por cambio, cancelación o vencimiento.

**Responsabilidades.** Interfaz — Solicitar referencia inicial, Consultar desde la última referencia, Actualizar referencia y vistas afectadas / Servidor — Resolver identidad y versiones, Escuchar cambios y consultar avisos propios, Responder con cambios, Esperar señal o hasta 25 segundos

**Implementación.** `app/api/eventos/route.ts:40 (GET)` · `lib/en-vivo-postgres.ts:137 (escucharCambiosDeLaBase)` · `lib/en-vivo.ts:30 (publicarAviso)` · `components/layout/ActualizacionEnVivo.tsx:28 (ActualizacionEnVivo)`

<a id="da-065"></a>

### DA-065 · Integración de correo transaccional

**Objetivo.** Tramitar los mensajes de verificación o recuperación con el transporte configurado.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Comunicación · Secundaria |
| Actores | Usuario, Visitante |
| Precondición | Verificación o recuperación habilitada para el envío |
| Entradas | Buzón de destino, propósito y mensaje |
| Salidas y postcondición | Solicitud SMTP completada o error tratado por el proceso que la inició |
| Dependencias y carriles | Servidor · Servicio SMTP |
| Estado | Implementado |

**Flujo principal.** Evaluar si procede emitir el código → Preparar mensaje y solicitar envío → Procesar entrega SMTP → Continuar verificación o recuperación.

**Flujos alternativos.** Si no se cumple «Servicio acepta la solicitud» → tratar fallo según el flujo invocador. Si no se cumple «Puede enviarse» → aplicar espera o respuesta del proceso de origen.

**Excepciones.** Un fallo del transporte se trata en verificación o en recuperación según quién solicitó el mensaje. La entrega final no se observó.

![Figura 65. Integración de correo transaccional](03_diagramas_svg/DA-065_integracion_de_correo_transaccional.svg)

Figura 65. DA-065 · Integración de correo transaccional. [Fuente editable](02_diagramas_fuente/modulos/comunicacion/DA-065_integracion_de_correo_transaccional.puml) · [Imagen PNG](04_diagramas_png/DA-065_integracion_de_correo_transaccional.png)

**Explicación y reglas.** La verificación y la recuperación usan el adaptador de correo de la aplicación. El éxito de una llamada local no acredita recepción efectiva en la bandeja del usuario.

**Responsabilidades.** Servidor — Evaluar si procede emitir el código, Preparar mensaje y solicitar envío, Continuar verificación o recuperación, Tratar fallo según el flujo invocador, Aplicar espera o respuesta del proceso de origen / Servicio SMTP — Procesar entrega SMTP

**Implementación.** `lib/correo.ts:20 (enviarCorreo)` · `lib/verification.ts:164 (startVerification)` · `lib/usuarios/recuperacion.ts:92 (solicitarRecuperacion)`

<a id="da-066"></a>

### DA-066 · Arranque y tareas periódicas

**Objetivo.** Preparar la persistencia y coordinar la ejecución de trabajos recurrentes entre instancias.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Operación técnica · Secundaria |
| Actores | Planificador |
| Precondición | Arranque del servidor en runtime Node e infraestructura configurada |
| Entradas | Configuración del servidor, conexión PostgreSQL y reloj |
| Salidas y postcondición | Esquema preparado, escucha de cambios y tareas programadas |
| Dependencias y carriles | Planificador · Servidor · PostgreSQL |
| Estado | Implementado |

**Flujo principal.** Iniciar instrumentación de Node → Revisar configuración e intentar preparar esquema → Programar grupos de tareas y escucha → Disparar tarea en su intervalo → Intentar obtener candado del grupo → Ejecutar grupo en su orden y liberar candado.

**Flujos alternativos.** Si no se cumple «Candado obtenido» → omitir esta ejecución. Si no se cumple «Esquema disponible» → agotar reintentos o tratar falta de configuración según entorno.

**Excepciones.** Sin configuración de base se toma la salida específica del entorno. Sin conexión al candado no se ejecuta la tarea de ese ciclo.

![Figura 66. Arranque y tareas periódicas](03_diagramas_svg/DA-066_arranque_y_tareas_periodicas.svg)

Figura 66. DA-066 · Arranque y tareas periódicas. [Fuente editable](02_diagramas_fuente/modulos/operacion_tecnica/DA-066_arranque_y_tareas_periodicas.puml) · [Imagen PNG](04_diagramas_png/DA-066_arranque_y_tareas_periodicas.png)

**Explicación y reglas.** Se realizan hasta 30 intentos de preparación. Los grupos de campañas, bajas y gamificación se ejecutan cada minuto y los avisos periódicos cada hora. Dentro del grupo de campañas se activa, finaliza y marca para decisión en ese orden.

**Responsabilidades.** Planificador — Iniciar instrumentación de Node, Programar grupos de tareas y escucha, Disparar tarea en su intervalo, Omitir esta ejecución / Servidor — Revisar configuración e intentar preparar esquema, Ejecutar grupo en su orden y liberar candado, Agotar reintentos o tratar falta de configuración según entorno / PostgreSQL — Intentar obtener candado del grupo

**Implementación.** `instrumentation.ts:5 (register)` · `instrumentation-node.ts:102 (crearEsquemaAlArrancar)` · `instrumentation-node.ts:25 (conCandado)` · `instrumentation-node.ts:47 (programarEstadosDeCampanas)` · `instrumentation-node.ts:69 (programarBajasVencidas)` · `instrumentation-node.ts:88 (programarRachas)` · `lib/campaign-date.ts:158 (activateScheduledCampaigns)` · `lib/campaign-date.ts:225 (finalizeExpiredCampaigns)` · `lib/notificaciones/periodicas.ts:142 (enviarAvisosPeriodicos)`

<a id="da-067"></a>

### DA-067 · Avisos periódicos de participación

**Objetivo.** Seleccionar destinatarios y periodos para recordatorios y resúmenes de participación.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Operación técnica · Secundaria |
| Actores | Planificador |
| Precondición | Disparo periódico con candado y ventana del periodo |
| Entradas | Preferencias, zona horaria, semana o mes y participaciones |
| Salidas y postcondición | Recordatorios o resúmenes para las cuentas elegibles |
| Dependencias y carriles | Planificador · Servidor · PostgreSQL |
| Estado | Implementado |

**Flujo principal.** Disparar ciclo de avisos → Determinar semana y ventana del resumen → Seleccionar cuentas según preferencias y periodo → Preparar recordatorio o resumen con actividad → Emitir aviso y registrar periodo según la tarea.

**Flujos alternativos.** La condición del ciclo se reevalúa hasta que termina el recorrido.

**Excepciones.** No se emite resumen si no hay aceptados en el periodo. Un fallo de recordatorios se trata antes de intentar los resúmenes.

![Figura 67. Avisos periódicos de participación](03_diagramas_svg/DA-067_avisos_periodicos_de_participacion.svg)

Figura 67. DA-067 · Avisos periódicos de participación. [Fuente editable](02_diagramas_fuente/modulos/operacion_tecnica/DA-067_avisos_periodicos_de_participacion.puml) · [Imagen PNG](04_diagramas_png/DA-067_avisos_periodicos_de_participacion.png)

**Explicación y reglas.** La ventana semanal y la mensual se calculan de forma independiente. El resumen mensual considera aportes aceptados. El control por periodo evita repetir envíos.

**Responsabilidades.** Planificador — Disparar ciclo de avisos / Servidor — Determinar semana y ventana del resumen, Preparar recordatorio o resumen con actividad, Emitir aviso y registrar periodo según la tarea / PostgreSQL — Seleccionar cuentas según preferencias y periodo

**Implementación.** `lib/notificaciones/periodicas.ts:142 (enviarAvisosPeriodicos)` · `lib/notificaciones/periodicas.ts:37 (semanaDelRecordatorio)` · `lib/notificaciones/periodicas.ts:45 (mesDelResumen)` · `lib/notificaciones/mensaje-del-resumen.ts:7 (mensajeDelResumen)` · `instrumentation-node.ts:69 (programarBajasVencidas)`

<a id="da-068"></a>

### DA-068 · Consulta del contrato de la API

**Objetivo.** Consultar el contrato HTTP con el alcance autorizado para el entorno.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Operación técnica · Secundaria |
| Actores | Visitante, SuperUsuario |
| Precondición | Acceso a las rutas de documentación |
| Entradas | Petición de visor o especificación |
| Salidas y postcondición | Interfaz Swagger, contrato YAML o acceso denegado |
| Dependencias y carriles | Interfaz · Servidor |
| Estado | Implementado |

**Flujo principal.** Abrir documentación o solicitar especificación → Comprobar entorno → Verificar sesión raíz → Autorizar lectura → Entregar interfaz Swagger o contrato YAML.

**Flujos alternativos.** Si no se cumple «Sesión válida» → denegar acceso. Si no se cumple «Producción» → permitir lectura en este entorno.

**Excepciones.** En producción el acceso al visor y al YAML requiere identidad raíz.

![Figura 68. Consulta del contrato de la API](03_diagramas_svg/DA-068_consulta_del_contrato_de_la_api.svg)

Figura 68. DA-068 · Consulta del contrato de la API. [Fuente editable](02_diagramas_fuente/modulos/operacion_tecnica/DA-068_consulta_del_contrato_de_la_api.puml) · [Imagen PNG](04_diagramas_png/DA-068_consulta_del_contrato_de_la_api.png)

**Explicación y reglas.** Fuera de producción la consulta es libre. En producción se exige sesión raíz para el visor y la especificación.

**Responsabilidades.** Interfaz — Abrir documentación o solicitar especificación / Servidor — Comprobar entorno, Verificar sesión raíz, Autorizar lectura, Denegar acceso, Permitir lectura en este entorno, Entregar interfaz Swagger o contrato YAML

**Implementación.** `app/api/docs/route.ts:39 (GET)` · `app/api/docs/spec/route.ts:9 (GET)` · `lib/api-docs.ts:5 (puedeVerDocs)`

<a id="da-069"></a>

### DA-069 · Herramientas de prueba de progreso

**Objetivo.** Ejercitar casos de gamificación en una cuenta cuando el entorno habilita la herramienta.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Operación técnica · Secundaria |
| Actores | Usuario |
| Precondición | Interruptor de pruebas habilitado y sesión propia |
| Entradas | Acción de prueba reconocida y medalla opcional |
| Salidas y postcondición | Cambio de prueba limitado a la cuenta o respuesta 404 |
| Dependencias y carriles | Interfaz · Servidor · PostgreSQL |
| Estado | Implementado · condicionado |

**Flujo principal.** Solicitar acción de prueba → Evaluar interruptor del entorno → Exigir sesión y validar acción → Ejecutar prueba de la cuenta identificada → Mostrar resultado.

**Flujos alternativos.** Si no se cumple «Pruebas habilitadas» → responder 404.

**Excepciones.** Con el interruptor desactivado se devuelve 404 antes de verificar la sesión. Una acción fuera de la lista se rechaza.

![Figura 69. Herramientas de prueba de progreso](03_diagramas_svg/DA-069_herramientas_de_prueba_de_progreso.svg)

Figura 69. DA-069 · Herramientas de prueba de progreso. [Fuente editable](02_diagramas_fuente/modulos/operacion_tecnica/DA-069_herramientas_de_prueba_de_progreso.puml) · [Imagen PNG](04_diagramas_png/DA-069_herramientas_de_prueba_de_progreso.png)

**Explicación y reglas.** La existencia del handler acredita implementación condicionada. El estado efectivo de la variable en un despliegue concreto queda sin verificar.

**Responsabilidades.** Interfaz — Solicitar acción de prueba, Mostrar resultado / Servidor — Evaluar interruptor del entorno, Exigir sesión y validar acción, Responder 404 / PostgreSQL — Ejecutar prueba de la cuenta identificada

**Implementación.** `app/api/progreso/pruebas/route.ts:9 (POST)` · `lib/gamificacion/pruebas.ts:51 (pruebasHabilitadas)` · `lib/gamificacion/pruebas.ts:415 (ejecutarPrueba)`

<a id="da-070"></a>

### DA-070 · Control de peticiones y diagnóstico CSP

**Objetivo.** Aplicar controles comunes de entrada y registrar bloqueos de política de contenido.

| Campo | Descripción |
| --- | --- |
| Módulo y prioridad | Operación técnica · Secundaria |
| Actores | Visitante, Usuario, SuperUsuario |
| Precondición | Petición interceptada o informe emitido por el navegador |
| Entradas | Ruta, método, origen, identificadores o informe de bloqueo |
| Salidas y postcondición | Petición admitida, redirección, error de validación o acuse de diagnóstico |
| Dependencias y carriles | Interfaz · Servidor |
| Estado | Implementado |

**Flujo principal.** Solicitar página o API → Preparar política y aplicar redirección según zona → Aplicar política al documento recibido → Recibir informe, limitar registro y responder 204.

**Flujos alternativos.** Si no se cumple «Navegador detecta bloqueo» → continuar navegación. Si no se cumple «Página» → comprobar origen en mutaciones e identificadores aplicables; delegar al handler para autorización del recurso. Si no se cumple «Petición admisible» → responder con error de origen o identificador.

**Excepciones.** El origen no permitido en mutaciones produce 403. Un id de segmento inválido recibe 404 y un id de consulta inválido, 400.

![Figura 70. Control de peticiones y diagnóstico CSP](03_diagramas_svg/DA-070_control_de_peticiones_y_diagnostico_csp.svg)

Figura 70. DA-070 · Control de peticiones y diagnóstico CSP. [Fuente editable](02_diagramas_fuente/modulos/operacion_tecnica/DA-070_control_de_peticiones_y_diagnostico_csp.puml) · [Imagen PNG](04_diagramas_png/DA-070_control_de_peticiones_y_diagnostico_csp.png)

**Explicación y reglas.** El proxy distingue páginas y API. Para una página prepara la política con nonce. El endpoint de diagnóstico limita el volumen de reportes y devuelve 204.

**Responsabilidades.** Interfaz — Solicitar página o API, Aplicar política al documento recibido, Continuar navegación / Servidor — Preparar política y aplicar redirección según zona, Recibir informe, limitar registro y responder 204, Comprobar origen en mutaciones e identificadores aplicables, Delegar al handler para autorización del recurso, Responder con error de origen o identificador

**Implementación.** `proxy.ts:70 (proxy)` · `proxy.ts:26 (origenPermitido)` · `proxy.ts:56 (idInvalido)` · `app/api/csp-reporte/route.ts:15 (POST)` · `lib/csp.ts:38 (politicaDePagina)`

<a id="sec-19"></a>

## 19. Matriz de trazabilidad

La matriz contiene 451 relaciones entre identificador, proceso, módulo, actores, archivo, función, línea, implementación, validación y observaciones. Una misma función puede intervenir en varias actividades. La línea identifica el inicio del símbolo en el commit analizado.

[Matriz completa](05_trazabilidad/matriz_trazabilidad.xlsx)

| Ficha | Archivo | Símbolo | Línea |
| --- | --- | --- | --- |
| DA-002 | lib/verification.ts | startVerification | L164 |
| DA-012 | lib/usuarios/baja.ts | solicitarBaja | L108 |
| DA-020 | lib/campanas/eliminar.ts | eliminarCampana | L33 |
| DA-029 | lib/aportes/limpiar-archivo.ts | limpiarArchivo | L61 |
| DA-032 | lib/aportes/decision.ts | tieneDecision | L13 |
| DA-042 | lib/tickets/crear.ts | avisosVigentes | L21 |
| DA-045 | lib/supervision/datos-abiertos.ts | marcarDatosPorDecidir | L32 |
| DA-053 | lib/gamificacion/recompensas.ts | recompensarAporteAceptado | L288 |

<a id="sec-20"></a>

## 20. Validación de los diagramas

Se cotejaron los 109 métodos exportados por los 73 archivos route.ts con sus fichas y se asignaron las 110 páginas a un proceso de referencia. Se distinguieron las acciones de servidor de los handlers HTTP.

Se renderizó cada fuente localmente con PlantUML 1.2025.4. Las decisiones se contrastaron con las condiciones del código y el tramo paralelo de DA-050 con las tres consultas de Promise.all.

Se ejecutaron las cuatro pruebas de reglas de supervisión mediante el corredor de Node sin aislamiento de procesos. Pasaron los 28 casos. La revisión de los demás procesos se apoya en el código y sus puntos de entrada.

El alcance de validación termina en la implementación local. No se abrió una sesión real con Google, SMTP o Web Push, ni se comprobó una base o un bucket de un despliegue. El registro de ejecución y comprobaciones de archivos acompaña al manual.

<a id="sec-21"></a>

## 21. Observaciones técnicas

## Aporte editable

docs/rutas.md describe PUT del aporte como edición de un pendiente. app/api/aportes/[id]/route.ts admite también espera_final y el reenvío de rechazados, con comprobaciones de versión, reporte y estado de la campaña.

## Límite anónimo

La cifra de 10 % documentada es un valor inicial. lib/campanas/tope-anonimos.ts y el PATCH de enlace permiten elegir un porcentaje entre 1 y 100 o volver al predeterminado.

## Enfoque y bienvenida

Algunos comentarios de la bienvenida describen cinco pasos. ENFOQUE_ACTIVO es false, por lo que la interfaz termina en el cuarto paso y ambos métodos del endpoint de enfoque devuelven 404.

## Baja diferida

Un comentario de instrumentación conserva la referencia a tres minutos. MINUTOS_DE_GRACIA equivale a 30 días y el disparador busca bajas vencidas cada minuto. La baja vacía los datos personales y conserva la clave de la fila.

## Publicación

Una campaña terminada no basta para descargar su ZIP. El predicado sqlDatosPublicados exige además una decisión publicada, y el handler de descarga exige aportes aceptados. La galería de comunidad aplica un criterio independiente.

## Evidencia de pruebas

La guía manual indica que faltan pruebas automatizadas. tests/ contiene cuatro archivos de prueba para aceptación, alcance, similitud y elegibilidad de supervisión. No cubren toda la plataforma.

## Contacto e integraciones

La página de contacto y los campos legales indican que falta definir el canal y el responsable. La configuración desplegada de OAuth, SMTP, MinIO, PostgreSQL, Web Push y el interruptor de pruebas no se puede acreditar a partir de la presencia de sus adaptadores.

<a id="sec-22"></a>

## 22. Conclusiones

La responsabilidad cambia varias veces durante el ciclo de una campaña. La creación, el dictamen del aporte y la publicación de datos requieren autoridades diferentes. Los controles de versión protegen el trabajo concurrente de revisión. Las recompensas y la limpieza de archivos tienen mecanismos específicos de reparación o compensación. Para actualizar el manual, el punto de partida es el par archivo–función de la matriz y las guardas de su ficha.

<a id="sec-23"></a>

## 23. Referencias bibliográficas

Object Management Group. Unified Modeling Language, versión 2.5.1, diciembre de 2017. Especificación normativa, capítulo 15, Activities. https://www.omg.org/spec/UML/2.5.1

PlantUML. Activity Diagram. Documentación de sintaxis de actividades, carriles y paralelismo. https://plantuml.com/activity-diagram-beta

Data for Good. Código fuente, documentación técnica, modelo entidad-relación y pruebas del repositorio. Commit 308b70144b0569dcfd97086938ae3f31cf0940e7.

Next.js. Route Handlers y Proxy. Guías distribuidas con la versión 16.4.6 en node_modules/next/dist/docs/01-app/01-getting-started/.

<a id="sec-24"></a>

## 24. Anexos

| Ubicación | Contenido |
| --- | --- |
| 01_analisis/ | Arquitectura, actores y roles, módulos, 109 métodos HTTP, 110 páginas e inventario de procesos. |
| 02_diagramas_fuente/ | Modelos editables. El mapa se ubica en general/ y las demás fuentes se agrupan por módulo. |
| 03_diagramas_svg/ y 04_diagramas_png/ | Figura vectorial y exportación raster de alta resolución con el mismo identificador. |
| 05_trazabilidad/matriz_trazabilidad.xlsx | Matriz completa con filtros por proceso, módulo, implementación, fuente y símbolo. |
| 06_validacion/informe_validacion.md | Resultados del cotejo, pruebas, auditoría de cobertura y límites de la verificación. |
