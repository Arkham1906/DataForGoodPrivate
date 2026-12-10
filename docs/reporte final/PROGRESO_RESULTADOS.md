# Progreso del capítulo de resultados

## Fase 1 Auditoría del informe y de los criterios

Completada. Se localizaron la V11, la guía institucional y el formato ITT-POC-09-08. Se cotejaron los tres objetivos específicos y las tablas de requerimientos, reglas y entregables. El capítulo 12 concentra 45 de los 100 puntos.

## Fase 2 Inventario de fuentes actuales

Completada. Se localizaron 73 controladores, 109 métodos, 97 operaciones OpenAPI, los 64 ejemplos de Insomnia, el esquema SQL y 73 diagramas. El inventario de archivos y los criterios de conteo se documentan en `evidencias_resultados/`.

## Fase 3 Análisis de requisitos y reglas

Completada. Se cotejaron los 107 requisitos funcionales, 17 no funcionales y 21 reglas de negocio con rutas, componentes y servicios. Se mantuvieron sus identificadores. Las observaciones distinguen diferencias funcionales de ausencia de pruebas. Las hojas de trabajo se prepararon para el archivo `MATRICES_RESULTADOS.xlsx`.

## Fase 4 Ejecución local

Completada en el alcance disponible. Se ejecutaron las cuatro suites (32 aprobaciones), 11 verificaciones de componentes y el validador de catálogo. El entorno local de Next.js respondió a las cinco solicitudes documentadas. El motor Docker no estaba disponible y no se contó con PostgreSQL, Silo, SMTP, OAuth ni Web Push de ensayo para los flujos integrados.

Fase actual: preparar tablas, figuras y anexos. Siguiente acción: comprobar las dimensiones de navegador y vincular las evidencias con los entregables.

## Fase 5 Tablas, matrices y gráficas

Completada. Se exportaron las matrices en Excel, los indicadores en JSON y dos gráficas a partir de los conteos. El expediente incluye el inventario de persistencia y consultas de lectura para el ensayo aislado.

## Fase 6 Evidencia visual

Completada. Se seleccionaron diagramas de actividad trazables al código y se obtuvieron dos capturas reales de la pantalla de acceso. Chromium confirmó 390 y 1 320 px de ancho sin desbordamiento horizontal en esa pantalla.

## Fase 7 Redacción de resultados

Completada. El capítulo enlaza los entregables con las evidencias, incluye alcance por módulo, límites de seguridad y persistencia y separa la evidencia local del impacto esperado.

## Fase 8 Integración en el informe

Completada. La copia V12 incorpora el capítulo actualizado, las figuras, la matriz abreviada en anexo C y referencias a los respaldos de evidencia.

Fase actual: verificación de tablas, numeración e índices. Siguiente acción: revisar la versión paginada en Word y cerrar la auditoría.

## Fase 9 Validación documental

Completada. Se paginó la V12 en Word y se revisaron las 155 páginas renderizadas, con atención al capítulo 12 y a las 107 filas del anexo C. Se comprobaron los índices, los pies y la ausencia de referencias rotas. Se cotejaron la portada, los capítulos 3 a 11, los objetivos, las conclusiones y la bibliografía contra la V11. También se comprobó la integridad del DOCX y del XLSX.

## Fase 10 Entrega

Completada. El archivo final es `INFORME_FINAL_DE_RESIDENCIA_PROFESIONAL_V12.docx`. El expediente está en `evidencias_resultados/` y la síntesis en `AUDITORIA_RESULTADOS.md`.

Pendientes de verificación: los 25 recorridos integrados requieren un entorno con PostgreSQL, Silo y las identidades o integraciones de prueba indicadas para cada caso. El archivo LIMITACIONES.md identifica qué pantalla o resultado conviene registrar cuando ese entorno esté disponible.
