# Informe de validación del manual de actividades

**Data for Good · 7 de diciembre de 2026**  
Revisión del repositorio `308b70144b0569dcfd97086938ae3f31cf0940e7`.

## Resultado

El manual contiene 73 diagramas: un mapa general y 72 fichas agrupadas en 11 módulos. Se identificaron siete perfiles humanos, tres servicios externos y un disparador automático interno. Las particiones de interfaz, servidor, PostgreSQL y MinIO representan componentes de ejecución. Los identificadores coinciden en las fuentes, las imágenes, la matriz y el manual.

| Módulo | Diagramas | Identificadores |
| --- | ---: | --- |
| Mapa general | 1 | DA-001 |
| Acceso y cuenta | 13 | DA-002, DA-003, DA-004, DA-005, DA-006, DA-007, DA-008, DA-009, DA-010, DA-011, DA-012, DA-013, DA-071 |
| Exploración y comunidad | 4 | DA-014, DA-015, DA-016, DA-017 |
| Campañas | 9 | DA-018, DA-019, DA-020, DA-021, DA-022, DA-023, DA-024, DA-025, DA-026 |
| Aportes y revisión | 10 | DA-027, DA-028, DA-029, DA-030, DA-031, DA-032, DA-033, DA-034, DA-035, DA-072 |
| Supervisión y moderación | 10 | DA-036, DA-037, DA-038, DA-039, DA-040, DA-041, DA-042, DA-043, DA-044, DA-073 |
| Datos abiertos | 2 | DA-045, DA-046 |
| Administración y catálogos | 3 | DA-047, DA-048, DA-049 |
| Estadísticas y seguimiento | 3 | DA-050, DA-051, DA-052 |
| Gamificación | 9 | DA-053, DA-054, DA-055, DA-056, DA-057, DA-058, DA-059, DA-060, DA-061 |
| Comunicación | 4 | DA-062, DA-063, DA-064, DA-065 |
| Operación técnica | 5 | DA-066, DA-067, DA-068, DA-069, DA-070 |

## Cobertura del código

- Se cotejaron los 109 métodos HTTP de 73 archivos de ruta con los identificadores de las fichas. Las 110 páginas de App Router tienen una entrada en el inventario de módulos y 33 acciones de los módulos de servidor tienen una referencia en la matriz.
- La matriz contiene 451 relaciones en 310 archivos distintos. Se comprobó para cada fila que el archivo, la ubicación y el identificador del símbolo correspondan al código analizado. Se volvió a leer el XLSX y se compararon las diez columnas y todas sus filas con el inventario.
- Las 72 fichas comprenden 69 procesos implementados, una herramienta implementada que requiere habilitación, un recorrido informativo parcial con contacto pendiente y un endpoint de enfoque desactivado por constante. DA-061 representa su respuesta efectiva.

## Verificación de artefactos

- Las 73 fuentes PlantUML se procesaron en la máquina local con PlantUML 1.2025.4 y Java. Se comprobaron la unicidad de las fuentes, la marca de tipo ACTIVITY en cada SVG y la integridad de cada PNG. Las exportaciones raster emplean un ajuste de 240 dpi.
- Se contrastaron los límites del lienzo SVG con la posición, el tamaño y la longitud de cada rótulo. El control geométrico no detectó textos fuera del área ni colisiones de texto en la misma banda de lectura. Se revisaron vistas de las figuras y de las páginas compuestas.
- Se verificaron el contenedor DOCX y sus 73 figuras incrustadas. El PDF se obtuvo con Microsoft Word y se rasterizaron sus 92 páginas con Poppler. La comprobación del índice cotejó cada figura con su identificador, su pie, su ficha y su posición en el PDF.
- La bifurcación de DA-050 corresponde a tres consultas dentro de Promise.all en recoleccion-diaria. El ciclo de DA-064 corresponde al sondeo del cliente. En DA-026 las tareas de actualización temporal se documentaron en secuencia. DA-029 muestra el flujo del objeto preparado hacia el almacenamiento.
- En el manual impreso las fichas usan páginas A3 horizontales. El lector puede ampliar las figuras individuales en SVG o editar el modelo PlantUML correspondiente.

## Pruebas de reglas

Se ejecutó `node --test-isolation=none --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test tests/*.test.mjs`. Resultado: 28 casos aprobados, 0 fallidos y 0 omitidos. Los archivos cubren aceptación de campañas, similitud, alcance temático y selección de campañas por supervisar. El resultado acredita solo esas reglas.

## Discrepancias resueltas

- **Aporte editable.** docs/rutas.md describe PUT del aporte como edición de un pendiente. app/api/aportes/[id]/route.ts admite también espera_final y el reenvío de rechazados, con comprobaciones de versión, reporte y estado de la campaña.
- **Límite anónimo.** La cifra de 10 % documentada es un valor inicial. lib/campanas/tope-anonimos.ts y el PATCH de enlace permiten elegir un porcentaje entre 1 y 100 o volver al predeterminado.
- **Enfoque y bienvenida.** Algunos comentarios de la bienvenida describen cinco pasos. ENFOQUE_ACTIVO es false, por lo que la interfaz termina en el cuarto paso y ambos métodos del endpoint de enfoque devuelven 404.
- **Baja diferida.** Un comentario de instrumentación conserva la referencia a tres minutos. MINUTOS_DE_GRACIA equivale a 30 días y el disparador busca bajas vencidas cada minuto. La baja vacía los datos personales y conserva la clave de la fila.
- **Publicación.** Una campaña terminada no basta para descargar su ZIP. El predicado sqlDatosPublicados exige además una decisión publicada, y el handler de descarga exige aportes aceptados. La galería de comunidad aplica un criterio independiente.
- **Evidencia de pruebas.** La guía manual indica que faltan pruebas automatizadas. tests/ contiene cuatro archivos de prueba para aceptación, alcance, similitud y elegibilidad de supervisión. No cubren toda la plataforma.
- **Contacto e integraciones.** La página de contacto y los campos legales indican que falta definir el canal y el responsable. La configuración desplegada de OAuth, SMTP, MinIO, PostgreSQL, Web Push y el interruptor de pruebas no se puede acreditar a partir de la presencia de sus adaptadores.
- **Modelo entidad-relación previo.** Se identificaron 21 bloques de entidad en database-schema.mmd y 69 nombres distintos en las declaraciones CREATE TABLE IF NOT EXISTS de lib/db-schema.ts. Por ejemplo, apelaciones y aportes_eliminados figuran en el código de esquema y no aparecen como bloques de entidad en el Mermaid. El inventario de persistencia se fundamenta en el código del arranque.

## Límites y procesos sin comprobación operativa

La revisión verificó relaciones y reglas en el código del commit indicado. El estado real del despliegue, el intercambio OAuth, la recepción de correos, la entrega push, las respuestas de PostgreSQL y MinIO y la ejecución de los temporizadores bajo carga siguen sin verificación de extremo a extremo. El interruptor de pruebas depende del entorno. La página de contacto no aporta evidencia de un canal activo. No se utilizaron datos personales ni credenciales para verificar los recorridos.

Las fuentes documentales del repositorio no sustituyen el comportamiento de los handlers. Las líneas de la matriz remiten a esta revisión y pueden desplazarse después de editar el proyecto. Las cifras agrupan operaciones por propósito funcional; por ejemplo, aceptar y rechazar una invitación son variantes de la gestión del equipo revisor.

## Entrega

| Archivos | Cantidad | Ubicación relativa |
| --- | ---: | --- |
| Arquitectura, responsabilidades e inventarios | 4 | 01_analisis/ |
| Fuentes UML editables | 73 | 02_diagramas_fuente/general/ y 02_diagramas_fuente/modulos/ |
| Imágenes SVG | 73 | 03_diagramas_svg/ |
| Imágenes PNG | 73 | 04_diagramas_png/ |
| Matriz de trazabilidad | 1 | 05_trazabilidad/matriz_trazabilidad.xlsx |
| Informe de validación | 1 | 06_validacion/informe_validacion.md |
| Manual | 3 | Manual_Diagramas_Actividades.md, .docx y .pdf |
| **Total** | **228** | **docs/manual_diagramas_actividades/** |
