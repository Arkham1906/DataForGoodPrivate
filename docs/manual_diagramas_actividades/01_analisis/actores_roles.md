# Actores y responsabilidades

Siete perfiles humanos, tres servicios externos y un disparador interno. PostgreSQL, MinIO, la interfaz y el servidor se dibujan como componentes responsables. Una persona puede ejercer varios perfiles.

## Visitante

Consulta información pública, descarga conjuntos publicados y puede aportar sin cuenta bajo las reglas de la campaña. Evidencia en `app/c/[token]/page.tsx`.

## Usuario

Identidad personal con sesión. Mantiene su cuenta, preferencias, bandeja y progreso. Una cuenta bloqueada conserva una vía limitada de apelación. Evidencia en `lib/session.ts`.

## Creador

El permiso habilita crear y enviar a revisión. La propiedad de una campaña delimita su administración y el acceso al equipo, las cuotas y las métricas. Evidencia en `lib/campanas/estado-del-creador.ts`.

## Aportador

Puede inscribirse y enviar contenido a campañas ajenas. Editar, reenviar o retirar requiere ser titular y satisfacer reglas de estado. Evidencia en `app/api/aportes/route.ts`.

## Revisor

Su aceptación de una invitación lo vincula a una campaña. Puede decidir sobre aportes ajenos y reportar desde ese ámbito. Evidencia en `lib/campanas/revisores.ts`.

## Supervisor

Toma o recibe campañas elegibles, emite dictámenes y modera dentro de su alcance. Determinadas medidas se elevan a la raíz. Evidencia en `lib/supervision/decision.ts`.

## SuperUsuario

Identidad raíz independiente. Administra permisos, catálogos, tickets, apelaciones y actuaciones supervisoras. Evidencia en `lib/rootSession.ts`.

## Google

Proveedor externo de identidad OAuth. Entrega al servidor el perfil validado mediante el intercambio autorizado. Evidencia en `lib/google.ts`.

## Servicio SMTP

Transporte de correo utilizado para verificación y recuperación. La entrega efectiva requiere un servicio operativo. Evidencia en `lib/correo.ts`.

## Servicio push

Proveedor del navegador que procesa las entregas Web Push y puede informar que una suscripción caducó. Evidencia en `lib/notificaciones/push.ts`.

## Planificador

Disparador interno del runtime Node para tareas periódicas. Usa candados de PostgreSQL cuando intervienen varias instancias. Evidencia en `instrumentation-node.ts`.

La constante VALID_ROLES incluye admin. El acceso raíz se verifica por una sesión propia y no por ese código. El dispositivo anónimo representa continuidad técnica del visitante. El baneo local, la sanción de cuenta y el bloqueo global de dispositivo tienen ámbitos distintos.
