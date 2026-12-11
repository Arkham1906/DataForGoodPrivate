# Alcance y limitaciones

- La clasificación de requisitos describe el código cotejado. La verificación parcial exige una prueba ejecutada de un componente o una regla asociada. La ejecución integral requiere todos los servicios y escenarios de la guía.
- Los flujos con cuenta, correo, revisión de campañas, aportes, datos abiertos y progreso requieren PostgreSQL, Silo y cuentas sintéticas. El envío SMTP, OAuth y Web Push requieren, además, configuración de prueba.
- La selección de archivos funciona en el formulario. La captura directa por cámara o micrófono y otros sensores requiere una comprobación específica por dispositivo y navegador. La detección de ubicación por consentimiento tiene su propio flujo.
- Las muestras JPEG y PDF acreditan el saneamiento observado en esos archivos. La validación se debe ampliar a documentos de Office y tipos de multimedia admitidos antes de generalizar.
- Las mediciones pendientes incluyen accesibilidad con tecnologías de apoyo, latencia de actualización de métricas, tiempos de respuesta con 100 000 registros, carga, continuidad del servicio, TLS y cifrado de volúmenes.
- Para medir impacto social hace falta un piloto. Tiempo de levantamiento, participación y retención requieren datos observados y condiciones comparables entre campañas.

## Capturas pendientes

| Pantalla | Escenario | Qué debe mostrar |
| --- | --- | --- |
| Registro y verificación | FUN-01 y FUN-02, buzón de prueba | Paso de confirmación y acceso a bienvenida, sin exponer el código ni el correo |
| Perfil y exploración | FUN-05 y FUN-08 | Preferencias guardadas y diferencia entre recomendadas y cercanas |
| Selección y dictamen de campaña | FUN-06 y FUN-07 | Estado antes y después de dictamen |
| Formulario y detalle de aporte | FUN-09 a FUN-12 y FUN-25 | Modalidad aceptada, archivo de prueba y estado pendiente |
| Formulario anónimo | FUN-13 | Confirmación y registro sin cuenta. Ocultar enlace y token |
| Bandeja de revisión | FUN-14 a FUN-16 y FUN-24 | Motivo de rechazo, espera final y estado definitivo |
| Catálogo y descarga | FUN-17 y FUN-18 | Ficha publicada y contenido del ZIP con nombres ficticios |
| Mi progreso y notificaciones | FUN-19 y FUN-20 | Diferencia en EXP producida por la aceptación y aviso recibido |
| Roles, reportes y apelaciones | FUN-21 a FUN-23 | Rol, expediente y resolución con cuentas sintéticas |
