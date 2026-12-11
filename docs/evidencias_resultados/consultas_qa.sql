-- Ejecutar únicamente en PostgreSQL aislado con datos de QA.
-- Consultas de solo lectura. Usar la referencia de aporte confirmada en FUN-09.
BEGIN READ ONLY;
SELECT table_name FROM information_schema.tables
 WHERE table_schema = 'public' AND table_type = 'BASE TABLE' ORDER BY table_name;
SELECT conrelid::regclass AS tabla, conname, contype, convalidated
 FROM pg_constraint
 WHERE conrelid IN ('public.aportes'::regclass,'public.campanas'::regclass,'public.archivos'::regclass)
 ORDER BY 1,2;
SELECT tablename, indexname FROM pg_indexes
 WHERE schemaname='public' AND tablename IN ('campanas','aportes','archivos','campana_datos_abiertos')
 ORDER BY tablename,indexname;
-- Sustituir NULL por el identificador numérico confirmado del aporte sintético.
WITH objetivo(id) AS (VALUES (NULL::integer))
SELECT a.id, a.campaign_id, a.status, a.calificacion, a.contenido_version,
       a.archivo_id, (f.id IS NOT NULL) AS adjunto_referenciado
FROM objetivo AS qa JOIN public.aportes AS a ON a.id = qa.id
LEFT JOIN public.archivos AS f ON f.id = a.archivo_id;
ROLLBACK;
