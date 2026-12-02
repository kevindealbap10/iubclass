/* =============================================================================
   COM32 · Programación en Base de Datos · Sesión S11
   oracle_01_disparadores.sql · Disparadores de validación y auditoría
   Oracle APEX · SQL Workshop > SQL Commands · jueves 3 de diciembre de 2026
   Docente: Kevin Erney De Alba Pomárico
   -----------------------------------------------------------------------------
   Continúa sobre el esquema académico del Corte 2 tal como quedó en la S10.
   Son los mismos dos disparadores de postgres_02_disparadores.sql, escritos
   en PL/SQL. La comparación línea por línea está en
   equivalencias_plsql_plpgsql.txt.

   Todas las salidas de este archivo se obtuvieron ejecutando el código en
   Oracle Database 23ai Free. En APEX, la columna usuario de auditoria muestra
   su usuario de APEX; aquí aparece ALUMNO.
   =============================================================================
   AVISOS
   AVISO 1 · B00 SOLO VERIFICA. Si no devuelve 3 · 8 · 4 · 16, ejecute primero
     B00 de COM32_S06_ejemplos.sql y B00 de COM32_S08_ejemplos.sql.
   AVISO 2 · CADA BLOQUE SE EJECUTA POR SEPARADO EN SQL COMMANDS. La barra «/»
     que cierra cada CREATE es para SQL*Plus; en SQL Commands no se copia.
   AVISO 3 · LOS BLOQUES «ERROR A PROPÓSITO» FALLAN A PROPÓSITO: B04c y B06b.
   AVISO 4 · B04b SUBE UN SEMESTRE A LOS ESTUDIANTES DE DSW. B07 lo restablece.
     Ejecute B07 antes de terminar: el examen final parte de los datos base.
   AVISO 5 · ESTE ARCHIVO NO ES EL TALLER. El Taller 11 trabaja sobre
     matriculas con otras reglas.
   =============================================================================
   MAPA DE BLOQUES
     B00  Verificación de datos base
     B01  Tabla auditoria
     B02  Disparadores: B02a BEFORE por fila (validación)
                        B02b AFTER por fila (auditoría)
                        B02c AFTER por sentencia (aviso)
     B03  Diccionario: USER_TRIGGERS
     B04  Pruebas: B04a INSERT · B04b UPDATE de cuatro filas
                   B04c regla que rechaza · B04d DELETE
     B05  Consulta de la auditoría
     B06  Error frecuente: tabla mutante (ORA-04091)
     B07  ALTER TRIGGER DISABLE / ENABLE y restablecimiento de los semestres
   ========================================================================== */

-- =============================================================================
-- B00 · Verificación de datos base: 3 · 8 · 4 · 16
-- =============================================================================
SELECT (SELECT COUNT(*) FROM programas) || ' · ' || (SELECT COUNT(*) FROM estudiantes) || ' · ' ||
       (SELECT COUNT(*) FROM asignaturas) || ' · ' || (SELECT COUNT(*) FROM matriculas) AS verificacion
  FROM dual;

-- =============================================================================
-- B01 · Tabla auditoria
-- Una fila por cada fila insertada, modificada o borrada. datos_antes y
-- datos_despues guardan la fila en JSON (texto). La fecha se guarda con zona
-- horaria; se consulta en hora de Colombia (B05).
-- POSTGRESQL: jsonb y timestamptz DEFAULT now()
-- =============================================================================
CREATE TABLE auditoria (
  id_auditoria  NUMBER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tabla         VARCHAR2(30)  NOT NULL,
  operacion     VARCHAR2(6)   NOT NULL CHECK (operacion IN ('INSERT', 'UPDATE', 'DELETE')),
  clave         VARCHAR2(20)  NOT NULL,
  datos_antes   VARCHAR2(4000),
  datos_despues VARCHAR2(4000),
  usuario       VARCHAR2(120) NOT NULL,
  fecha         TIMESTAMP WITH TIME ZONE DEFAULT SYSTIMESTAMP NOT NULL
)
/

-- =============================================================================
-- B02a · BEFORE por fila: validación
-- Corre antes de escribir cada fila. Puede corregir :NEW o rechazar la fila.
--   a) normaliza el nombre (sin espacios sobrantes);
--   b) en UPDATE, el semestre no puede bajar: compara :OLD con :NEW.
-- RAISE_APPLICATION_ERROR anula la sentencia completa.
-- POSTGRESQL: función RETURNS trigger + CREATE TRIGGER ... EXECUTE FUNCTION;
--             NEW sin dos puntos; TG_OP = 'UPDATE'; RAISE EXCEPTION; RETURN NEW
-- =============================================================================
CREATE OR REPLACE TRIGGER trg_estudiantes_validar
  BEFORE INSERT OR UPDATE ON estudiantes
  FOR EACH ROW
BEGIN
  :NEW.nombre := REGEXP_REPLACE(TRIM(:NEW.nombre), '\s+', ' ');
  IF UPDATING AND :NEW.semestre < :OLD.semestre THEN
    RAISE_APPLICATION_ERROR(-20030,
      'El semestre del estudiante ' || :OLD.id_estudiante ||
      ' no puede bajar de ' || :OLD.semestre || ' a ' || :NEW.semestre);
  END IF;
END;
/

-- =============================================================================
-- B02b · AFTER por fila: auditoría
-- Corre después de escribir cada fila. INSERTING, UPDATING y DELETING dicen
-- qué operación lo disparó. En INSERT, :OLD tiene todas sus columnas en NULL;
-- en DELETE, :NEW. JSON_OBJECT arma el JSON dentro del INSERT (es SQL).
-- Usuario: en APEX, SYS_CONTEXT('APEX$SESSION', 'APP_USER') es el usuario que
-- inició sesión; fuera de APEX es NULL y se usa USER (el esquema).
-- POSTGRESQL: una función genérica para todas las tablas (TG_TABLE_NAME,
--             to_jsonb(OLD)); en Oracle se escribe un disparador por tabla.
-- =============================================================================
CREATE OR REPLACE TRIGGER trg_estudiantes_auditar
  AFTER INSERT OR UPDATE OR DELETE ON estudiantes
  FOR EACH ROW
DECLARE
  v_operacion auditoria.operacion%TYPE;
BEGIN
  IF INSERTING THEN
    v_operacion := 'INSERT';
  ELSIF UPDATING THEN
    v_operacion := 'UPDATE';
  ELSE
    v_operacion := 'DELETE';
  END IF;
  INSERT INTO auditoria
    (tabla, operacion, clave, datos_antes, datos_despues, usuario)
  VALUES ('estudiantes', v_operacion,
          NVL(:NEW.id_estudiante, :OLD.id_estudiante),
          CASE WHEN v_operacion <> 'INSERT' THEN
            JSON_OBJECT('id_estudiante' VALUE :OLD.id_estudiante, 'nombre' VALUE :OLD.nombre,
                        'cod_programa' VALUE :OLD.cod_programa, 'semestre' VALUE :OLD.semestre,
                        'estado' VALUE :OLD.estado) END,
          CASE WHEN v_operacion <> 'DELETE' THEN
            JSON_OBJECT('id_estudiante' VALUE :NEW.id_estudiante, 'nombre' VALUE :NEW.nombre,
                        'cod_programa' VALUE :NEW.cod_programa, 'semestre' VALUE :NEW.semestre,
                        'estado' VALUE :NEW.estado) END,
          COALESCE(SYS_CONTEXT('APEX$SESSION', 'APP_USER'), USER));
END;
/

-- =============================================================================
-- B02c · AFTER por sentencia: aviso
-- Sin FOR EACH ROW, el disparador corre UNA vez por sentencia, aunque la
-- sentencia afecte muchas filas (o ninguna). No tiene :NEW ni :OLD.
-- POSTGRESQL: FOR EACH STATEMENT (es el valor por defecto) y RAISE NOTICE.
-- =============================================================================
CREATE OR REPLACE TRIGGER trg_estudiantes_sentencia
  AFTER UPDATE ON estudiantes
BEGIN
  DBMS_OUTPUT.PUT_LINE(
    'Sentencia UPDATE sobre estudiantes terminada');
END;
/

-- =============================================================================
-- B03 · Diccionario: los tres disparadores, ENABLED
-- =============================================================================
SELECT trigger_name, trigger_type, triggering_event, status
  FROM user_triggers
 WHERE table_name = 'ESTUDIANTES'
 ORDER BY trigger_name;

-- =============================================================================
-- B04a · INSERT: el BEFORE normaliza el nombre; el AFTER registra la fila
-- =============================================================================
BEGIN
  INSERT INTO estudiantes (id_estudiante, nombre, cod_programa, semestre, estado)
  VALUES (9, '  Estudiante   de   Prueba ', 'DSW', 1, 'ACTIVO');
  FOR r IN (SELECT id_estudiante, nombre FROM estudiantes WHERE id_estudiante = 9) LOOP
    DBMS_OUTPUT.PUT_LINE(r.id_estudiante || ' · [' || r.nombre || ']');
  END LOOP;
END;
/

-- =============================================================================
-- B04b · UPDATE de cuatro filas: el disparador por fila corre cuatro veces;
-- el de sentencia, una vez. SQL%ROWCOUNT confirma las filas.
-- =============================================================================
BEGIN
  UPDATE estudiantes SET semestre = semestre + 1
   WHERE cod_programa = 'DSW' AND id_estudiante <= 8;
  DBMS_OUTPUT.PUT_LINE('Filas modificadas: ' || SQL%ROWCOUNT);
END;
/

-- =============================================================================
-- B04c · ERROR A PROPÓSITO: la regla del BEFORE rechaza la fila
-- =============================================================================
UPDATE estudiantes SET semestre = 1 WHERE id_estudiante = 3;
-- ORA-20030: El semestre del estudiante 3 no puede bajar de 2 a 1

-- =============================================================================
-- B04d · DELETE: el AFTER guarda la fila borrada en datos_antes
-- =============================================================================
DELETE FROM estudiantes WHERE id_estudiante = 9;

-- =============================================================================
-- B05 · Consulta de la auditoría, en hora de Colombia
-- Seis filas: INSERT 9, cuatro UPDATE (1, 2, 5, 8) y DELETE 9. B04c no dejó
-- fila: el error anuló la sentencia y lo que hizo el disparador.
-- =============================================================================
SELECT id_auditoria, operacion, clave, usuario,
       TO_CHAR(fecha AT TIME ZONE 'America/Bogota', 'YYYY-MM-DD HH24:MI') AS fecha_bogota,
       JSON_VALUE(datos_antes, '$.semestre')   AS semestre_antes,
       JSON_VALUE(datos_despues, '$.semestre') AS semestre_despues
  FROM auditoria
 WHERE tabla = 'estudiantes'
 ORDER BY id_auditoria;

-- =============================================================================
-- B06a · Error frecuente: un disparador POR FILA consulta su propia tabla
-- =============================================================================
CREATE OR REPLACE TRIGGER trg_mutante
  AFTER UPDATE ON estudiantes
  FOR EACH ROW
DECLARE
  v_n NUMBER;
BEGIN
  SELECT COUNT(*) INTO v_n FROM estudiantes;
END;
/

-- =============================================================================
-- B06b · ERROR A PROPÓSITO: tabla mutante
-- =============================================================================
UPDATE estudiantes SET estado = estado WHERE id_estudiante = 3;
-- ORA-04091: table ALUMNO.ESTUDIANTES is mutating, trigger/function may not see it

-- =============================================================================
-- B06c · Se borra el disparador defectuoso
-- =============================================================================
DROP TRIGGER trg_mutante;

-- =============================================================================
-- B07a · Restablecer los semestres. La regla del BEFORE impide bajarlos: se
-- desactiva solo ese disparador, se corrige y se activa de nuevo. La
-- auditoría sigue activa y registra la corrección (cuatro UPDATE más).
-- =============================================================================
ALTER TRIGGER trg_estudiantes_validar DISABLE;

-- =============================================================================
-- B07b · Corrección de los semestres con la validación desactivada
-- =============================================================================
UPDATE estudiantes SET semestre = semestre - 1
 WHERE cod_programa = 'DSW' AND id_estudiante <= 8;

-- =============================================================================
-- B07c · Reactivación de la validación
-- =============================================================================
ALTER TRIGGER trg_estudiantes_validar ENABLE;

-- =============================================================================
-- B07d · Comprobación: semestres base (4 · 4 · 2 · 3 · 5 · 2 · 3 · 4) y diez
-- filas en auditoria para estudiantes
-- =============================================================================
SELECT (SELECT LISTAGG(semestre, ' · ') WITHIN GROUP (ORDER BY id_estudiante) FROM estudiantes) ||
       ' | auditoría: ' || (SELECT COUNT(*) FROM auditoria WHERE tabla = 'estudiantes') AS comprobacion
  FROM dual;
