# Inventario de módulos

La agrupación responde al objetivo de la actividad. Las campañas supervisadas y las campañas del creador comparten servicios. El mapa DA-001 recorre varios módulos.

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

## Puntos de entrada HTTP

| Método | Ruta implementada | Proceso |
| --- | --- | --- |
| DELETE | /api/aportes/[id]/archivo | DA-034 |
| GET | /api/aportes/[id]/archivo | DA-034 |
| POST | /api/aportes/[id]/inapropiado | DA-035 |
| POST | /api/aportes/[id]/reportar | DA-039 |
| DELETE | /api/aportes/[id] | DA-033 |
| GET | /api/aportes/[id] | DA-030 |
| PATCH | /api/aportes/[id] | DA-032 |
| PUT | /api/aportes/[id] | DA-031 |
| GET | /api/aportes | DA-030 |
| POST | /api/aportes | DA-001, DA-027 |
| GET | /api/auth/google/callback | DA-005 |
| GET | /api/auth/google | DA-005 |
| POST | /api/auth/login | DA-004 |
| POST | /api/auth/logout | DA-013 |
| POST | /api/auth/recuperar/restablecer | DA-006 |
| POST | /api/auth/recuperar | DA-006 |
| DELETE | /api/auth/root | DA-007 |
| POST | /api/auth/root | DA-007 |
| POST | /api/auth/root/token | DA-007 |
| GET | /api/auth/sesion | DA-013 |
| POST | /api/auth/verificar/reenviar | DA-003 |
| GET | /api/auth/verificar | DA-003 |
| POST | /api/auth/verificar | DA-003 |
| GET | /api/avatar/capas/[...ruta] | DA-059 |
| GET | /api/avatar/iconos/[clave] | DA-059 |
| GET | /api/avatar/manifiesto | DA-059 |
| GET | /api/avatar/participantes/[id] | DA-059 |
| GET | /api/avatar/retrato | DA-059 |
| GET | /api/avatar | DA-059 |
| PUT | /api/avatar | DA-059 |
| POST | /api/c/[token]/aportes | DA-028 |
| POST | /api/campanas/[id]/aporte-sin-cuenta | DA-028 |
| DELETE | /api/campanas/[id]/baneos | DA-025 |
| GET | /api/campanas/[id]/baneos | DA-025 |
| POST | /api/campanas/[id]/baneos | DA-025 |
| GET | /api/campanas/[id]/banner | DA-021 |
| GET | /api/campanas/[id]/banner/vista-previa | DA-021 |
| GET | /api/campanas/[id]/destacados | DA-058 |
| GET | /api/campanas/[id]/enlace | DA-021 |
| PATCH | /api/campanas/[id]/enlace | DA-021 |
| POST | /api/campanas/[id]/enlace | DA-021 |
| DELETE | /api/campanas/[id]/especial | DA-022 |
| PUT | /api/campanas/[id]/especial | DA-022 |
| DELETE | /api/campanas/[id]/guardar | DA-016 |
| POST | /api/campanas/[id]/guardar | DA-016 |
| PATCH | /api/campanas/[id]/inscripcion | DA-023 |
| POST | /api/campanas/[id]/inscripcion | DA-023 |
| GET | /api/campanas/[id]/metricas | DA-050 |
| GET | /api/campanas/[id]/qr | DA-021 |
| GET | /api/campanas/[id]/recoleccion-diaria | DA-050 |
| POST | /api/campanas/[id]/reportar | DA-039 |
| DELETE | /api/campanas/[id]/revisores | DA-024 |
| GET | /api/campanas/[id]/revisores | DA-024 |
| POST | /api/campanas/[id]/revisores | DA-024 |
| DELETE | /api/campanas/[id] | DA-020 |
| GET | /api/campanas/[id] | DA-014 |
| PATCH | /api/campanas/[id] | DA-019, DA-036, DA-037, DA-038, DA-045 |
| PUT | /api/campanas/[id] | DA-019 |
| GET | /api/campanas/[id]/similares | DA-014 |
| GET | /api/campanas | DA-014 |
| POST | /api/campanas | DA-018 |
| POST | /api/csp-reporte | DA-070 |
| GET | /api/datos/[id]/descarga | DA-046 |
| GET | /api/docs | DA-068 |
| GET | /api/docs/spec | DA-068 |
| GET | /api/especialidades | DA-049 |
| GET | /api/etiquetas | DA-048 |
| GET | /api/eventos | DA-064 |
| GET | /api/explorar/campanas | DA-014 |
| POST | /api/notificaciones/[id]/aceptar | DA-024 |
| POST | /api/notificaciones/[id]/rechazar | DA-024 |
| DELETE | /api/notificaciones/[id] | DA-062 |
| PATCH | /api/notificaciones/[id] | DA-062 |
| DELETE | /api/notificaciones | DA-062 |
| GET | /api/notificaciones | DA-062 |
| PATCH | /api/notificaciones | DA-062 |
| GET | /api/organizaciones | DA-049 |
| GET | /api/progreso/celebraciones | DA-060 |
| POST | /api/progreso/celebraciones | DA-060 |
| PATCH | /api/progreso/destacados | DA-010 |
| GET | /api/progreso/enfoque | DA-061 |
| PUT | /api/progreso/enfoque | DA-061 |
| GET | /api/progreso/exp-por-tipo | DA-053 |
| GET | /api/progreso/historial-exp | DA-057 |
| PATCH | /api/progreso/lideres | DA-010 |
| POST | /api/progreso/pruebas | DA-069 |
| GET | /api/progreso/racha | DA-055 |
| GET | /api/progreso/reto | DA-056 |
| POST | /api/progreso/reto | DA-056 |
| DELETE | /api/push | DA-063 |
| GET | /api/push | DA-063 |
| POST | /api/push | DA-063 |
| GET | /api/revisiones | DA-030 |
| GET | /api/supervision/alcance | DA-036 |
| GET | /api/tematicas | DA-048 |
| DELETE | /api/ubicacion | DA-011 |
| GET | /api/ubicacion | DA-011 |
| POST | /api/ubicacion | DA-011 |
| GET | /api/usuarios/[id]/avatar | DA-008 |
| PUT | /api/usuarios/[id]/avatar | DA-008 |
| POST | /api/usuarios/[id]/contrasena/codigo | DA-009 |
| PATCH | /api/usuarios/[id]/contrasena | DA-009 |
| POST | /api/usuarios/[id]/contrasena | DA-009 |
| PATCH | /api/usuarios/[id]/preferencias | DA-010 |
| DELETE | /api/usuarios/[id] | DA-012 |
| GET | /api/usuarios/[id] | DA-008, DA-047 |
| PATCH | /api/usuarios/[id] | DA-008 |
| GET | /api/usuarios | DA-024, DA-047 |
| POST | /api/usuarios | DA-002 |

## Páginas y procesos de referencia

| Página del repositorio | Ficha de referencia |
| --- | --- |
| app/(auth)/bienvenida/page.tsx | DA-008 |
| app/(auth)/entrar/page.tsx | DA-004 |
| app/(auth)/recuperar/page.tsx | DA-006 |
| app/(auth)/registro/page.tsx | DA-002 |
| app/(auth)/root/page.tsx | DA-007 |
| app/(auth)/verificar/page.tsx | DA-003 |
| app/(dashboard)/campanas/[id]/aportar/page.tsx | DA-027 |
| app/(dashboard)/campanas/[id]/page.tsx | DA-014 |
| app/(dashboard)/campanas/page.tsx | DA-014 |
| app/(dashboard)/cuenta/eliminar/page.tsx | DA-012 |
| app/(dashboard)/cuenta/page.tsx | DA-008 |
| app/(dashboard)/inicio/page.tsx | DA-052 |
| app/(dashboard)/mis-apelaciones/page.tsx | DA-043 |
| app/(dashboard)/mis-aportes/[campanaId]/[aporteId]/editar/page.tsx | DA-031 |
| app/(dashboard)/mis-aportes/[campanaId]/[aporteId]/page.tsx | DA-030 |
| app/(dashboard)/mis-aportes/[campanaId]/page.tsx | DA-030 |
| app/(dashboard)/mis-aportes/calificaciones/page.tsx | DA-030 |
| app/(dashboard)/mis-aportes/page.tsx | DA-030 |
| app/(dashboard)/mis-campanas/[id]/aportes/[aporteId]/page.tsx | DA-032 |
| app/(dashboard)/mis-campanas/[id]/aportes/agregar-revisor/page.tsx | DA-024 |
| app/(dashboard)/mis-campanas/[id]/aportes/page.tsx | DA-030 |
| app/(dashboard)/mis-campanas/[id]/aportes/revisores/page.tsx | DA-024 |
| app/(dashboard)/mis-campanas/[id]/especial/page.tsx | DA-022 |
| app/(dashboard)/mis-campanas/[id]/page.tsx | DA-019 |
| app/(dashboard)/mis-campanas/[id]/panel/page.tsx | DA-050 |
| app/(dashboard)/mis-campanas/nueva/page.tsx | DA-018 |
| app/(dashboard)/mis-campanas/page.tsx | DA-019 |
| app/(dashboard)/notificaciones/page.tsx | DA-062 |
| app/(dashboard)/participantes/[id]/page.tsx | DA-058 |
| app/(dashboard)/pendientes/page.tsx | DA-052 |
| app/(dashboard)/progreso/avatar/page.tsx | DA-059 |
| app/(dashboard)/progreso/historial/page.tsx | DA-057 |
| app/(dashboard)/progreso/leaderboard/page.tsx | DA-058 |
| app/(dashboard)/progreso/medallas/page.tsx | DA-057 |
| app/(dashboard)/progreso/misiones/page.tsx | DA-054 |
| app/(dashboard)/progreso/page.tsx | DA-057 |
| app/(dashboard)/progreso/trayectoria/page.tsx | DA-057 |
| app/(dashboard)/revisiones/[aporteId]/page.tsx | DA-032 |
| app/(dashboard)/revisiones/amonestaciones/page.tsx | DA-072 |
| app/(dashboard)/revisiones/aportes/[estado]/page.tsx | DA-030 |
| app/(dashboard)/revisiones/campanas/[campaignId]/page.tsx | DA-030 |
| app/(dashboard)/revisiones/campanas/[campaignId]/usuarios/[userId]/aportes/[aporteId]/page.tsx | DA-030 |
| app/(dashboard)/revisiones/campanas/[campaignId]/usuarios/page.tsx | DA-030 |
| app/(dashboard)/revisiones/campanas/page.tsx | DA-030 |
| app/(dashboard)/revisiones/finalizadas/page.tsx | DA-030 |
| app/(dashboard)/revisiones/page.tsx | DA-051 |
| app/(dashboard)/supervision/[campaignId]/creador/page.tsx | DA-036 |
| app/(dashboard)/supervision/[campaignId]/page.tsx | DA-037 |
| app/(dashboard)/supervision/[campaignId]/panel/page.tsx | DA-051 |
| app/(dashboard)/supervision/[campaignId]/usuarios/[userId]/aportes/[aporteId]/page.tsx | DA-036 |
| app/(dashboard)/supervision/[campaignId]/usuarios/[userId]/aportes/page.tsx | DA-036 |
| app/(dashboard)/supervision/[campaignId]/usuarios/page.tsx | DA-036 |
| app/(dashboard)/supervision/campanas/page.tsx | DA-036 |
| app/(dashboard)/supervision/page.tsx | DA-036 |
| app/(dashboard)/supervision/reportes/aportes/[aporteId]/page.tsx | DA-039 |
| app/(dashboard)/supervision/reportes/page.tsx | DA-039 |
| app/(dashboard)/supervision/sanciones/[usuarioId]/page.tsx | DA-040 |
| app/(dashboard)/supervision/sanciones/page.tsx | DA-040 |
| app/(panel)/apelaciones/page.tsx | DA-043 |
| app/(panel)/aportes/dashboard/page.tsx | DA-051 |
| app/(panel)/aportes/page.tsx | DA-051 |
| app/(panel)/reportes-y-apelaciones/page.tsx | DA-042 |
| app/(panel)/sanciones/[usuarioId]/page.tsx | DA-040 |
| app/(panel)/sanciones/page.tsx | DA-040 |
| app/(panel)/sistema/campanas/[id]/page.tsx | DA-051 |
| app/(panel)/sistema/campanas/dashboard/page.tsx | DA-051 |
| app/(panel)/sistema/campanas/page.tsx | DA-051 |
| app/(panel)/sistema/especialidades/page.tsx | DA-049 |
| app/(panel)/sistema/organizaciones/dashboard/page.tsx | DA-051 |
| app/(panel)/sistema/organizaciones/page.tsx | DA-049 |
| app/(panel)/sistema/organizaciones/por-revisar/page.tsx | DA-049 |
| app/(panel)/sistema/page.tsx | DA-051 |
| app/(panel)/sistema/pendientes/page.tsx | DA-052 |
| app/(panel)/sistema/tematicas/page.tsx | DA-048 |
| app/(panel)/supervisar/[campaignId]/page.tsx | DA-037 |
| app/(panel)/supervisar/[campaignId]/panel/page.tsx | DA-051 |
| app/(panel)/supervisar/[campaignId]/usuarios/[userId]/aportes/[aporteId]/page.tsx | DA-036 |
| app/(panel)/supervisar/[campaignId]/usuarios/[userId]/aportes/page.tsx | DA-036 |
| app/(panel)/supervisar/[campaignId]/usuarios/page.tsx | DA-036 |
| app/(panel)/supervisar/campanas/page.tsx | DA-036 |
| app/(panel)/supervisar/dashboard/page.tsx | DA-051 |
| app/(panel)/supervisar/page.tsx | DA-036 |
| app/(panel)/supervisar/reportes/aportes/[aporteId]/page.tsx | DA-039 |
| app/(panel)/supervisar/reportes/page.tsx | DA-039 |
| app/(panel)/supervisar/sanciones/[usuarioId]/page.tsx | DA-040 |
| app/(panel)/supervisar/sanciones/page.tsx | DA-040 |
| app/(panel)/tickets/page.tsx | DA-042 |
| app/(panel)/usuarios/[id]/page.tsx | DA-047 |
| app/(panel)/usuarios/[id]/roles/page.tsx | DA-047 |
| app/(panel)/usuarios/dashboard/page.tsx | DA-051 |
| app/(panel)/usuarios/page.tsx | DA-047 |
| app/(panel)/usuarios/sanciones/page.tsx | DA-040 |
| app/(panel)/usuarios/supervisores/[id]/page.tsx | DA-073 |
| app/(panel)/usuarios/supervisores/[id]/revertir/[accionId]/page.tsx | DA-044 |
| app/(panel)/usuarios/supervisores/dictamenes/page.tsx | DA-073 |
| app/(panel)/usuarios/supervisores/page.tsx | DA-073 |
| app/baja-solicitada/page.tsx | DA-012 |
| app/c/[token]/page.tsx | DA-028 |
| app/comunidad/page.tsx | DA-015 |
| app/contacto/page.tsx | DA-017 |
| app/cuenta-bloqueada/page.tsx | DA-071 |
| app/datos/[id]/page.tsx | DA-046 |
| app/datos/page.tsx | DA-046 |
| app/explorar/page.tsx | DA-014 |
| app/explorar/tematica/[slug]/page.tsx | DA-014 |
| app/page.tsx | DA-001 |
| app/participa/[id]/page.tsx | DA-028 |
| app/privacidad/page.tsx | DA-017 |
| app/sobre-nosotros/page.tsx | DA-017 |
| app/terminos/page.tsx | DA-017 |

Módulos pendientes de análisis estático: 0. La conectividad y el estado del despliegue quedan fuera de la comprobación local.
