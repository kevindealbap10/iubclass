/* =============================================================================
   COM30 · Programación con Frameworks para Web · Sesión S11 · Laboratorio NestJS
   01_esquema.sql · Tablas del esquema académico y tabla de auditoría
   PGlite (PostgreSQL compilado a WebAssembly) · jueves 3 de diciembre de 2026
   -----------------------------------------------------------------------------
   Orden de ejecución de la carpeta sql/:
     1. 01_esquema.sql        tablas (este archivo)
     2. 02_disparadores.sql   disparadores de validación y auditoría
     3. 03_usuarios.sql       usuarios de la API con su rol
     4. 04_semilla.sql        datos de prueba
   El servidor (src/db/db.service.ts) ejecuta los cuatro archivos al arrancar
   si la tabla estudiantes no existe. npm run db:reiniciar borra la base y la
   vuelve a crear.

   Son las mismas tablas del laboratorio Express con Supabase
   (COM30_S11_laboratorio/sql/postgres_01_esquema.sql). En PGlite no hay roles
   anon ni authenticated ni API PostgREST: el único usuario de la base es
   postgres y la seguridad la aplica el servidor Nest con sus guards.
   ========================================================================== */

CREATE TABLE public.programas (
  cod_programa VARCHAR(3) PRIMARY KEY,
  nombre       VARCHAR(60) NOT NULL,
  nivel        VARCHAR(12) NOT NULL CHECK (nivel IN ('TÉCNICO', 'TECNOLÓGICO'))
);

CREATE TABLE public.estudiantes (
  id_estudiante INTEGER PRIMARY KEY,
  nombre        VARCHAR(60) NOT NULL,
  cod_programa  VARCHAR(3) NOT NULL REFERENCES public.programas,
  semestre      SMALLINT NOT NULL CHECK (semestre BETWEEN 1 AND 10),
  estado        VARCHAR(10) NOT NULL DEFAULT 'ACTIVO'
                CHECK (estado IN ('ACTIVO', 'RETIRADO', 'APLAZADO'))
);

CREATE TABLE public.asignaturas (
  cod_asignatura VARCHAR(3) PRIMARY KEY,
  nombre         VARCHAR(60) NOT NULL,
  creditos       SMALLINT NOT NULL CHECK (creditos BETWEEN 1 AND 4)
);

-- matriculas referencia a estudiantes: borrar un estudiante con matrículas
-- viola la clave foránea (SQLSTATE 23503) y la API responde 409.
CREATE TABLE public.matriculas (
  id_matricula   INTEGER PRIMARY KEY,
  id_estudiante  INTEGER NOT NULL REFERENCES public.estudiantes,
  cod_asignatura VARCHAR(3) NOT NULL REFERENCES public.asignaturas,
  periodo        VARCHAR(8) NOT NULL,
  nota_c1        NUMERIC(2,1) CHECK (nota_c1 BETWEEN 1 AND 5),
  nota_c2        NUMERIC(2,1) CHECK (nota_c2 BETWEEN 1 AND 5),
  nota_c3        NUMERIC(2,1) CHECK (nota_c3 BETWEEN 1 AND 5),
  -- ORACLE: columna virtual (GENERATED ALWAYS AS ... VIRTUAL)
  definitiva     NUMERIC(2,1) GENERATED ALWAYS AS
                 (ROUND(0.3 * nota_c1 + 0.3 * nota_c2 + 0.4 * nota_c3, 1)) STORED
);

-- Auditoría: una fila por cada fila insertada, modificada o borrada.
-- datos_antes y datos_despues guardan la fila completa en JSON (jsonb).
-- usuario es el correo que el servidor Nest declara en cada transacción
-- (ver 02_disparadores.sql y src/db/db.service.ts).
-- ORACLE: VARCHAR2(4000) con JSON_OBJECT; IDENTITY se escribe igual.
CREATE TABLE public.auditoria (
  id_auditoria  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tabla         VARCHAR(30)  NOT NULL,
  operacion     VARCHAR(6)   NOT NULL CHECK (operacion IN ('INSERT', 'UPDATE', 'DELETE')),
  clave         VARCHAR(20)  NOT NULL,
  datos_antes   JSONB,
  datos_despues JSONB,
  usuario       VARCHAR(120) NOT NULL,
  fecha         TIMESTAMPTZ  NOT NULL DEFAULT now()
);
