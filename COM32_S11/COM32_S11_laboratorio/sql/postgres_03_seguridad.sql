/* =============================================================================
   COM32 · Sesión S11 · Laboratorio
   postgres_03_seguridad.sql · Permisos para la API de Supabase
   Supabase (PostgreSQL) · SQL Editor
   -----------------------------------------------------------------------------
   El servidor Express llama a la API de Supabase con el token del usuario que
   inició sesión. Con ese token, PostgreSQL ejecuta cada sentencia con el rol
   authenticated; sin token, con el rol anon. Dos barreras deciden qué puede
   hacer cada rol:
     1. GRANT (S09): qué operaciones admite cada tabla para el rol.
     2. RLS, seguridad a nivel de fila: con la tabla protegida, el rol solo ve
        o modifica las filas que permite una política (POLICY).
   Sin este archivo la tabla queda abierta: la configuración por defecto de
   Supabase otorga todos los privilegios del esquema public a anon y a
   authenticated, y sin RLS cualquiera que tenga la clave pública (está en el
   código de toda aplicación) lee y modifica. Supabase marca esas tablas como
   «Unrestricted».
   Resultado de este archivo:
     anon           nada (sin token no hay datos)
     authenticated  lee programas, asignaturas y auditoria;
                    lee y modifica estudiantes y matriculas;
                    no escribe en auditoria: solo lo hace fn_auditar.
   ORACLE: GRANT SELECT ON programas TO rol;  RLS equivale a VPD
           (DBMS_RLS), que APEX gratuito no deja configurar.
   ========================================================================== */

-- 1 · GRANT: se retira todo a anon y se otorga lo necesario a authenticated
REVOKE ALL ON public.programas, public.estudiantes, public.asignaturas,
              public.matriculas, public.auditoria FROM anon, authenticated;
GRANT SELECT ON public.programas, public.asignaturas, public.auditoria TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.estudiantes, public.matriculas TO authenticated;

-- 2 · RLS: se activa en las cinco tablas
ALTER TABLE public.programas   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.estudiantes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asignaturas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matriculas  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auditoria   ENABLE ROW LEVEL SECURITY;

-- 3 · Políticas: todas las filas para quien tiene token válido
CREATE POLICY lectura_autenticados ON public.programas
  FOR SELECT TO authenticated USING (true);
CREATE POLICY lectura_autenticados ON public.asignaturas
  FOR SELECT TO authenticated USING (true);
CREATE POLICY lectura_autenticados ON public.auditoria
  FOR SELECT TO authenticated USING (true);
CREATE POLICY crud_autenticados ON public.estudiantes
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY crud_autenticados ON public.matriculas
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Verificación: cinco tablas con rowsecurity = true
SELECT tablename, rowsecurity
  FROM pg_tables
 WHERE schemaname = 'public'
   AND tablename IN ('programas', 'estudiantes', 'asignaturas', 'matriculas', 'auditoria')
 ORDER BY tablename;
