/* =============================================================================
   COM32 · Sesión S11 · Laboratorio NestJS
   02_disparadores.sql · Disparadores de validación y de auditoría
   PGlite (PostgreSQL en WebAssembly, con PL/pgSQL habilitado)
   -----------------------------------------------------------------------------
   En PostgreSQL un disparador tiene dos piezas:
     1. una FUNCIÓN que devuelve el tipo trigger (el código, en PL/pgSQL);
     2. el DISPARADOR (CREATE TRIGGER), que dice sobre qué tabla, en qué
        momento (BEFORE o AFTER), con qué evento y con qué nivel la ejecuta.
   ORACLE: el código va dentro del propio CREATE TRIGGER. Ver
   COM32_S11_laboratorio/sql/oracle_01_disparadores.sql.

   Disparadores de la clase (tabla estudiantes):
     trg_estudiantes_validar  BEFORE INSERT OR UPDATE · FOR EACH ROW
     trg_estudiantes_auditar  AFTER INSERT OR UPDATE OR DELETE · FOR EACH ROW
   ========================================================================== */

-- -----------------------------------------------------------------------------
-- 1 · Validación (BEFORE, por fila)
-- Corre ANTES de escribir la fila: puede corregir NEW o rechazar la operación.
--   a) normaliza el nombre: sin espacios al inicio ni al final, y un solo
--      espacio entre palabras;
--   b) el nombre ya normalizado debe tener al menos dos palabras (nombre y
--      apellido). La regla se comprueba después de a): una restricción CHECK
--      vería el texto sin normalizar;
--   c) en UPDATE, el semestre no puede bajar (compara OLD con NEW). Una
--      restricción CHECK no puede expresar esta regla: solo ve la fila nueva.
-- RAISE EXCEPTION anula la sentencia con SQLSTATE P0001. El filtro de
-- excepciones de Nest (src/comun/pg-excepcion.filter.ts) lo traduce a 422.
-- RETURN NEW es obligatorio en un BEFORE por fila: es la fila que se escribe.
-- ORACLE: :NEW.nombre := ...;  IF UPDATING AND :NEW.semestre < :OLD.semestre
--         RAISE_APPLICATION_ERROR(-20030, ...)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.fn_validar_estudiante()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.nombre := regexp_replace(btrim(NEW.nombre), '\s+', ' ', 'g');
  IF position(' ' IN NEW.nombre) = 0 THEN
    RAISE EXCEPTION
      'El nombre «%» debe incluir al menos un nombre y un apellido',
      NEW.nombre;
  END IF;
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
-- Usuario: el servidor Nest abre una transacción por cada escritura y, antes
-- de la sentencia, ejecuta  SELECT set_config('app.usuario', <correo>, true).
-- El tercer argumento (true) limita el valor a esa transacción.
-- current_setting('app.usuario', true) lo lee; el segundo argumento (true)
-- evita el error si la variable nunca se definió y devuelve NULL.
-- Cuando una transacción anterior ya terminó, la variable queda como texto
-- vacío (''): NULLIF lo convierte en NULL. En ambos casos se registra
-- current_user (postgres), que es lo que ocurre al escribir desde SQL directo.
-- En el laboratorio con Supabase este dato lo daba auth.jwt() ->> 'email'.
-- En un AFTER por fila el valor devuelto se ignora: RETURN NULL.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.fn_auditar()
RETURNS trigger
LANGUAGE plpgsql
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
  INSERT INTO public.auditoria
    (tabla, operacion, clave, datos_antes, datos_despues, usuario)
  VALUES (TG_TABLE_NAME, TG_OP,
          COALESCE(v_despues, v_antes) ->> TG_ARGV[0],
          v_antes, v_despues,
          COALESCE(NULLIF(current_setting('app.usuario', true), ''), current_user));
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_estudiantes_auditar
  AFTER INSERT OR UPDATE OR DELETE ON public.estudiantes
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_auditar('id_estudiante');
