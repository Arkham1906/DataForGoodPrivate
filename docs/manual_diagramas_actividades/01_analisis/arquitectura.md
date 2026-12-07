# Arquitectura de Data for Good

Revisión 308b70144b0569dcfd97086938ae3f31cf0940e7 · 7 de diciembre de 2026.

## Organización del sistema

Data for Good organiza recolecciones en campañas. Una persona creadora define el propósito, los tipos de aportes y las condiciones de participación. La supervisión examina la campaña y quienes participan envían material. El dictamen de cada aporte afecta las métricas y, cuando hay cuenta, puede afectar su progreso. La publicación de un conjunto requiere una decisión adicional después del cierre.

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

## Esquema contrastado

Entidades identificadas en las instrucciones CREATE TABLE de lib/db-schema.ts (la definición del arranque prevalece para este análisis).

apelaciones, aporte_respuestas, aportes, aportes_eliminados, archivos, audit_log, campana_baneados, campana_checklists, campana_cuota_bonos, campana_enlaces, campana_especial, campana_estadisticas, campana_etiquetas, campana_inscripciones, campana_revisores, campana_supervisores, campana_tipos, campanas, campanas_guardadas, checklist_opciones, codigos_usuario, dispositivos_bloqueados, enfoque_cambios, enfoques, especialidad_tematicas, especialidades, etiquetas, exp_movimientos, lideres_posiciones_semanales, lista_negra_correos, medalla_ascensos, medalla_niveles, medallas, medallas_usuario, mision_instancia_aportes, mision_instancias, misiones, notificaciones, objetos, organizaciones, parametros_gamificacion, potenciadores, push_suscripciones, racha_dias, racha_eventos, rango_ascensos, rangos, rechazo_campanas_similares, reportes, reto_dia, reto_participaciones, reto_podio, reto_podio_cierres, root_sessions, sanciones, sessions, tematicas, tickets, usuario_avatar, usuario_avisos_de_zona, usuario_contadores, usuario_etiquetas, usuario_objetos, usuario_preferencias, usuario_progreso, usuario_roles, usuario_zona_detectada, usuarios, verificaciones_senuelo.
