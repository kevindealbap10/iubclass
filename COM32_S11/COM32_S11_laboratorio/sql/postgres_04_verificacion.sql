/* =============================================================================
   COM32 · Sesión S11 · Laboratorio
   postgres_04_verificacion.sql · Consultas de verificación
   Supabase (PostgreSQL) · SQL Editor
   -----------------------------------------------------------------------------
   SQL Editor muestra solo el resultado de la última sentencia. Por eso cada
   consulta de este archivo se SELECCIONA con el ratón y se ejecuta con Run
   (Ctrl+Enter ejecuta la selección).
   Las salidas indicadas se obtuvieron en PostgreSQL 17 con la configuración
   de Supabase (roles anon y authenticated, auth.jwt()).
   ========================================================================== */

-- V1 · Datos base: 3 · 8 · 4 · 16
SELECT (SELECT COUNT(*) FROM programas)   AS programas,
       (SELECT COUNT(*) FROM estudiantes) AS estudiantes,
       (SELECT COUNT(*) FROM asignaturas) AS asignaturas,
       (SELECT COUNT(*) FROM matriculas)  AS matriculas;

-- V2 · Disparadores de una tabla y su función
SELECT t.tgname AS disparador, p.proname AS funcion, t.tgenabled AS activo
  FROM pg_trigger t
  JOIN pg_proc p ON p.oid = t.tgfoid
 WHERE t.tgrelid = 'public.estudiantes'::regclass
   AND NOT t.tgisinternal
 ORDER BY 1;
-- trg_estudiantes_auditar · fn_auditar · O
-- trg_estudiantes_validar · fn_validar_estudiante · O     (O = activo)

-- V3 · El BEFORE corrige NEW: el nombre queda normalizado
UPDATE estudiantes
   SET nombre = '   Camila    Orozco  Barros '
 WHERE id_estudiante = 3
RETURNING id_estudiante, nombre;
-- 3 · Camila Orozco Barros

-- V4 · El BEFORE rechaza la operación (ERROR A PROPÓSITO)
UPDATE estudiantes SET semestre = 1 WHERE id_estudiante = 3;
-- ERROR:  P0001: El semestre del estudiante 3 no puede bajar de 2 a 1

-- V5 · Huella en auditoria. V3 dejó una fila con usuario postgres (sin token);
-- V4 no dejó ninguna: el error anuló la sentencia completa.
SELECT id_auditoria, tabla, operacion, clave, usuario,
       to_char(fecha AT TIME ZONE 'America/Bogota', 'YYYY-MM-DD HH24:MI:SS') AS fecha_bogota,
       datos_antes ->> 'nombre'   AS nombre_antes,
       datos_despues ->> 'nombre' AS nombre_despues
  FROM auditoria
 ORDER BY id_auditoria DESC
 LIMIT 10;

-- V6 · Políticas RLS creadas por postgres_03_seguridad.sql (cinco filas)
SELECT tablename, policyname, cmd, roles
  FROM pg_policies
 WHERE schemaname = 'public'
 ORDER BY tablename;

-- V7 · Usuarios de Supabase Auth (los crea Authentication > Users)
SELECT email, created_at, email_confirmed_at IS NOT NULL AS confirmado
  FROM auth.users
 ORDER BY created_at;
