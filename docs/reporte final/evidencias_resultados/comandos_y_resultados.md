# Registro reproducible de ejecución

**Fecha del ensayo:** 2026-12-10 02:15 MST. **Entorno:** Windows AMD64 · v24.11.0. Next.js se inició desde una copia con los archivos públicos y de aplicación. El proceso escuchó en loopback y recibió solo variables del sistema necesarias y valores de origen local. No se cargaron archivos de entorno ni credenciales.

| Evidencia | Comando o método | Salida |
| --- | --- | --- |
| AUT-01 a AUT-04 | `node --test-isolation=none --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test --test-reporter=tap tests/*.test.mjs` | 32 aprobadas, 0 fallidas, 0 omitidas, 272.73 ms. `pruebas_automatizadas.tap`. |
| UNI-01 a UNI-11 | Desde la raíz: `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON "docs/reporte final/evidencias_resultados/verificar_componentes.mjs"` | 11 aprobadas. El ejecutor resuelve imports TypeScript y bloquea el acceso a PostgreSQL. Muestras sintéticas de imagen, documento y texto. `resultados_ejecucion.json`. |
| DAT-01 | `node scripts/validar-diccionario.mjs` | 28 temáticas, 186 subtemáticas y 1 167 variantes. |
| HTTP-01 a HTTP-05 | `node node_modules/next/dist/bin/next dev --webpack --hostname 127.0.0.1 --port <puerto local>` en la copia aislada. Solicitudes GET documentadas en `api_local.json`. | Estados y mensajes sanitizados. Se confirmó el modo de acceso de OpenAPI en desarrollo cotejando `lib/api-docs.ts`. |
| Persistencia | `docker info --format '{{.ServerVersion}}'` | Cliente instalado, motor local inaccesible. PostgreSQL y Silo de ensayo no disponibles. |

La ejecución inicial en el entorno restringido falló al crear el proceso hijo de Next.js. El arranque posterior autorizado en loopback permitió completar las solicitudes. En la primera pasada HTTP se presuponía que la protección de OpenAPI se aplicaba también en desarrollo y se utilizó una cadena de texto incorrecta para la página de acceso. Tras leer el controlador y el componente se verificaron las expectativas adecuadas a desarrollo. El acceso de producción y el inicio de sesión válido quedan fuera de esas cinco comprobaciones.
