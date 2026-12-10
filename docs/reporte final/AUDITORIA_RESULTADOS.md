# Auditoría del capítulo de resultados de DataForGood

La V12 documenta tres entregables: la aplicación web multiplataforma, el manual técnico y el manual de usuario. La revisión utilizó los archivos actuales del proyecto y los requisitos del capítulo 11. Las tablas de la guía institucional y el formato ITT-POC-09-08 se cotejaron para vincular los productos a los objetivos y respaldarlos con evidencia.

## Archivos y alcance de la revisión

- `INFORME_FINAL_DE_RESIDENCIA_PROFESIONAL_V11.docx`, guía de revisión de residencias y formato ITT-POC-09-08.
- Interfaz y controladores en `app/` y `components/`, contratos en `types/`, reglas y servicios en `lib/` y controles de solicitudes en `proxy.ts`.
- Modelo en `lib/db-schema.ts`, `esquema.sql`, `database-schema.mmd` y `docs/datos.md`.
- API en `openapi.yaml`, solicitudes de `dataforgood-insomnia.json` y rutas descritas en `docs/rutas.md`.
- Guías en `docs/README.md`, `docs/permisos.md`, `docs/lib.md`, `docs/flujo-pruebas-integral.md` y el manual de diagramas de actividades.
- `Dockerfile`, archivos de Docker Compose, `next.config.ts` y archivos de inicialización.
- Cuatro suites en `tests/` y comprobación de catálogo en `scripts/validar-diccionario.mjs`. Las verificaciones de componentes se ejecutaron con muestras sintéticas mediante un ejecutor independiente.

## Resultados

| Indicador | Resultado y criterio |
| --- | --- |
| Requerimientos | 107 funcionales, 17 no funcionales y 21 reglas de negocio. Identificadores cotejados con el informe. |
| Implementación funcional | 97 implementados, 9 parciales y 1 retirado. Lectura de los mecanismos controladores, pantallas y servicios. El 90,7 % usa como denominador los 107 requerimientos. |
| Verificaciones de RF | 9 requisitos con prueba acotada de alguna parte (9 ÷ 107 = 8,4 %). Ningún requisito se acreditó en toda su amplitud mediante una prueba de extremo a extremo. |
| Pruebas existentes | 32 aprobadas, 0 fallidas, 0 omitidas, 272.73 ms. Resultado igual al total registrado en la V11. |
| Comprobaciones adicionales | 11 de componentes, 5 solicitudes HTTP y 1 validación de catálogo aprobadas en el alcance descrito. Las hojas conservan 25 recorridos integrados bloqueados. |
| API | 109 métodos exportados en 73 archivos. OpenAPI describe 97 operaciones coincidentes por método y ruta. Insomnia contiene 64 solicitudes y 59 operaciones del código con coincidencia textual normalizada. |
| Persistencia | 70 tablas en el SQL de referencia y 70 nombres declarados en el arranque, que se contrastan en el inventario. Claves, restricciones e índices son evidencia estática del esquema. |
| Diagramas | 73 figuras en el manual. La carpeta de respaldo incluye 11 fichas representativas y el capítulo reproduce dos diagramas de actividad previamente integrados. |

## Evidencias generadas

- `evidencias_resultados/MATRICES_RESULTADOS.xlsx` — matriz funcional de 107 filas y nueve columnas, RNF, reglas, casos, resumen por módulo y operaciones HTTP.
- `evidencias_resultados/resultados_ejecucion.json`, `pruebas_automatizadas.tap`, `verificar_componentes.mjs` y `comandos_y_resultados.md` — ejecución reproducible y resultados observados.
- `evidencias_resultados/api_local.json` y `evidencia_seguridad.md` — respuestas de lectura sanitizadas, validaciones y límites.
- `evidencias_resultados/inventario_sql.md` y `consultas_qa.sql` — inventario del esquema y consultas de solo lectura pendientes de ejecución en un PostgreSQL aislado.
- `evidencias_resultados/acceso_escritorio.png`, `acceso_telefono.png`, `capturas_dimensiones.json` y `comparacion_acceso.png` — interfaz real en Chromium, con 1 320 y 390 px de ancho.
- `evidencias_resultados/estado_requerimientos.png`, `reglas_probadas.png` y `diagramas/` — gráficas y apoyo visual.
- `evidencias_resultados/LIMITACIONES.md` y `FUENTES.md` — pendientes manuales, capturas esperadas e inventario de fuentes.

## Alcance pendiente

El motor Docker local no estaba disponible. La copia de Next.js funcionó en localhost sin PostgreSQL ni Silo. Tampoco se configuraron servicios externos de ensayo. Quedaron bloqueados los flujos con persistencia, cuentas, correo, acceso federado y entrega de avisos. Los casos FUN-01 a FUN-25 especifican cómo verificar esas funciones. La matriz no acredita cumplimiento global de accesibilidad, desempeño, cifrado ni seguridad.

El piloto con personas usuarias y campañas comparables sigue siendo necesario para estimar tiempos, costos, participación y retención.

## Cambios en la V12

Se fortaleció el capítulo 12 con una tabla de entregables, el análisis de requisitos, una síntesis por módulo, pruebas, API, persistencia, comparación de diseño e interfaz y limitaciones. Se mantuvo la atribución técnica a los tres integrantes. Se incorporó el anexo C con la matriz abreviada y se actualizaron los índices y las llamadas de las figuras del anexo. La matriz completa forma parte del expediente adjunto.
