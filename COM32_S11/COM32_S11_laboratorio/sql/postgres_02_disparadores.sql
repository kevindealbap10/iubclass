/* =============================================================================
   COM32 · Sesión S11 · Laboratorio
   postgres_02_disparadores.sql · Disparadores de validación y de auditoría
   Supabase (PostgreSQL) · SQL Editor
   -----------------------------------------------------------------------------
   En PostgreSQL un disparador tiene dos piezas:
     1. una FUNCIÓN que devuelve el tipo trigger (el código, en PL/pgSQL);
     2. el DISPARADOR (CREATE TRIGGER), que dice sobre qué tabla, en qué
        momento (BEFORE o AFTER), con qué evento y con qué nivel la ejecuta.
   ORACLE: el código va dentro del propio CREATE TRIGGER. Ver
   oracle_01_disparadores.sql y equivalencias_plsql_plpgsql.txt.

   Disparadores de la clase (tabla estudiantes):
     trg_estudiantes_validar  BEFORE INSERT OR UPDATE · FOR EACH ROW
     trg_estudiantes_auditar  AFTER INSERT OR UPDATE OR DELETE · FOR EACH ROW
   ========================================================================== */

-- -----------------------------------------------------------------------------
-- 1 · Validación (BEFORE, por fila)
-- Corre ANTES de escribir la fila: puede corregir NEW o rechazar la operación.
--   a) normaliza el nombre: sin espacios al inicio ni al final, y un solo
--      espacio entre palabras;
--   b) en UPDATE, el semestre no puede bajar (compara OLD con NEW). Una
--      restricción CHECK no puede expresar esta regla: solo ve la fila nueva.
-- RETURN NEW es obligatorio en un BEFORE por fila: es la fila que se escribe.
-- ORACLE: :NEW.nombre := ...;  IF UPDATING AND :NEW.semestre < :OLD.semestre
--         RAISE_APPLICATION_ERROR(-20030, ...)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.fn_validar_estudiante()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.nombre := regexp_replace(btrim(NEW.nombre),
                               '\s+', ' ', 'g');
  IF TG_OP = 'UPDATE' AND NEW.semestre < OLD.semestre THEN
    RAISE EXCEPTION
      'El semestre del estudiante % no puede bajar de % a %',
      OLD.id_estudiante, OLD.semestre, NEW.semestre;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_estudiantes_validar
  BEFORE INSERT OR UPDATE ON public.estudiantes
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_validar_estudiante();

-- -----------------------------------------------------------------------------
-- 2 · Auditoría (AFTER, por fila) · función genérica
-- Corre DESPUÉS de escribir la fila: la operación ya pasó las validaciones.
-- Una sola función sirve para cualquier tabla:
--   TG_TABLE_NAME  nombre de la tabla que disparó
--   TG_OP          'INSERT', 'UPDATE' o 'DELETE'
--   TG_ARGV[0]     primer argumento del CREATE TRIGGER: la columna clave
--   to_jsonb(OLD)  la fila anterior completa en JSON (no existe en INSERT)
--   to_jsonb(NEW)  la fila nueva completa en JSON (no existe en DELETE)
-- Usuario: auth.jwt() devuelve el token con el que llegó la petición a la
-- API de Supabase; ->> 'email' extrae el correo del usuario autenticado.
-- Desde SQL Editor no hay token y se registra session_user (postgres).
-- SECURITY DEFINER: la función se ejecuta con los privilegios de su dueño.
-- Así inserta en auditoria aunque el usuario de la API no tenga permiso de
-- escribir en esa tabla (ver postgres_03_seguridad.sql).
-- En un AFTER por fila el valor devuelto se ignora: RETURN NULL.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.fn_auditar()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_antes   jsonb;
  v_despues jsonb;
BEGIN
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    v_antes := to_jsonb(OLD);
  END IF;
  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    v_despues := to_jsonb(NEW);
  END IF;
  INSERT INTO auditoria
    (tabla, operacion, clave, datos_antes, datos_despues, usuario)
  VALUES (TG_TABLE_NAME, TG_OP,
          COALESCE(v_despues, v_antes) ->> TG_ARGV[0],
          v_antes, v_despues,
          COALESCE(auth.jwt() ->> 'email', session_user));
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_estudiantes_auditar
  AFTER INSERT OR UPDATE OR DELETE ON public.estudiantes
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_auditar('id_estudiante');

-- Disparadores creados: cinco filas, una por evento (validar: INSERT y
-- UPDATE; auditar: DELETE, INSERT y UPDATE).
SELECT trigger_name, action_timing, event_manipulation, action_orientation
  FROM information_schema.triggers
 WHERE event_object_table = 'estudiantes'
 ORDER BY trigger_name, event_manipulation;
