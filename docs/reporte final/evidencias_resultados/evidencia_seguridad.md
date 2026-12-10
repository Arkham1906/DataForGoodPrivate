# Verificación de controles de seguridad

| Control | Evidencia | Resultado | Límite |
| --- | --- | --- | --- |
| Petición sin sesión | HTTP-01, `app/api/auth/sesion/route.ts` | 401 con mensaje de sesión ausente | Identidad con cuenta y revocación pendientes |
| Permisos sobre recursos | `docs/permisos.md`, guardas de `app/api/aportes/[id]/route.ts` y `archivo/route.ts` | Código distingue propietario, creador y revisor | Usar cuentas QA distintas para comprobar acceso y denegación |
| Sesiones y contraseñas | `lib/session.ts`, `lib/rootSession.ts`, `lib/password.ts`, UNI-11 | Sesiones separadas y política de contraseña. La comprobación aislada confirmó la política | Cifrado en reposo y cookies en producción requieren comprobación |
| Límites de archivo | UNI-01 a UNI-04, UNI-07 y UNI-08 | Límites y selección de formato confirmados en el validador | Multiparte y almacenamiento completo requieren el servicio |
| Saneamiento | UNI-05, UNI-06 y UNI-10 | JPEG sin EXIF, rechazo de imagen no decodificable y PDF sin autor ni título | No cubre todos los formatos ni todas las clases de metadatos |
| Exportación de datos | UNI-09 y `lib/open-data-csv.ts` | Alias consistentes y representación anónima en muestra | Revisar contenido de adjuntos antes de publicar |
| Cuotas y almacenamiento privado | `lib/campanas/aportes-anonimos.ts`, `lib/minio.ts`, `docker-compose.yml` | Se localizaron validaciones y configuración de bucket privado | El almacenamiento efectivo y los flujos anónimos no se conectaron |
| Concurrencia | `app/api/aportes/[id]/route.ts`, FUN-24 | Actualización condicionada por estado y versión en código | Probar con dos sesiones en una campaña de ensayo |
| Cabeceras | HTTP-01, HTTP-04 y HTTP-05 | Se observaron DENY y nosniff. Las páginas de muestra incluyeron CSP | No se acredita cobertura integral |
| Topes y CSRF | `lib/limite-por-ip.ts`, `proxy.ts` | Se localizaron llamadas a límites y verificación de origen | Sin ensayo dinámico de volumen ni despliegue replicado |
