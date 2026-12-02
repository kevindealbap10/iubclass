/* =============================================================================
   COM32 · Programación en Base de Datos · Sesión S11 · Laboratorio
   postgres_01_esquema.sql · Esquema académico y tabla de auditoría
   Supabase (PostgreSQL) · SQL Editor · jueves 3 de diciembre de 2026
   -----------------------------------------------------------------------------
   Orden de ejecución de la carpeta sql/:
     1. postgres_01_esquema.sql        tablas y datos semilla (este archivo)
     2. postgres_02_disparadores.sql   disparadores de validación y auditoría
     3. postgres_03_seguridad.sql      GRANT y políticas RLS para la API
     4. postgres_04_verificacion.sql   consultas de verificación
   Cada archivo se pega completo en SQL Editor > New query y se ejecuta con Run.

   Las tablas van en el esquema public porque la API de Supabase (PostgREST)
   expone ese esquema. Son las mismas cuatro tablas de APEX (Corte 2) y los
   mismos datos: B00 de Oracle y la consulta final de este archivo dan
   3 · 8 · 4 · 16.

   Si se ejecuta dos veces: «relation ... already exists». La consulta final
   confirma si los datos ya están.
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

INSERT INTO public.programas VALUES
  ('DSW', 'Tecnología en Desarrollo de Software', 'TECNOLÓGICO'),
  ('SOP', 'Técnico en Soporte de Sistemas', 'TÉCNICO'),
  ('RDD', 'Técnico en Redes de Datos', 'TÉCNICO');
INSERT INTO public.estudiantes VALUES
  (1, 'Valentina Ríos Mendoza', 'DSW', 4, 'ACTIVO'),
  (2, 'Santiago Mejía Arrieta', 'DSW', 4, 'ACTIVO'),
  (3, 'Camila Orozco Barros', 'SOP', 2, 'ACTIVO'),
  (4, 'Daniel Pineda Cuesta', 'RDD', 3, 'RETIRADO'),
  (5, 'Isabela Charris Vega', 'DSW', 5, 'ACTIVO'),
  (6, 'Mateo Salcedo Polo', 'SOP', 2, 'APLAZADO'),
  (7, 'Laura Bermúdez Acuña', 'RDD', 3, 'ACTIVO'),
  (8, 'Julián Ospino Reales', 'DSW', 4, 'ACTIVO');
INSERT INTO public.asignaturas VALUES
  ('PBD', 'Programación en Base de Datos', 3),
  ('ASO', 'Administración de Sistemas Operativos', 3),
  ('FWW', 'Programación con Frameworks para Web', 3),
  ('RDD', 'Redes de Datos', 2);
-- La lista de columnas omite «definitiva»: una columna generada no se inserta.
INSERT INTO public.matriculas
  (id_matricula, id_estudiante, cod_asignatura, periodo, nota_c1, nota_c2, nota_c3) VALUES
  (1, 1, 'ASO', '2026-II', 4.2, 3.8, 4.0),
  (2, 1, 'RDD', '2026-II', 3.5, 4.0, 3.8),
  (3, 2, 'ASO', '2026-II', 2.8, 3.0, 3.2),
  (4, 2, 'RDD', '2026-II', 3.0, 2.5, 2.9),
  (5, 3, 'ASO', '2026-II', 4.5, 4.8, 5.0),
  (6, 5, 'FWW', '2026-II', 3.9, 3.6, 4.1),
  (7, 7, 'RDD', '2026-II', 2.0, 2.4, 2.6),
  (8, 8, 'ASO', '2026-II', 3.0, 3.0, 3.0),
  (9, 1, 'PBD', '2026-III', 4.0, 3.5, NULL),
  (10, 1, 'FWW', '2026-III', 3.8, NULL, NULL),
  (11, 2, 'PBD', '2026-III', 2.5, 3.0, NULL),
  (12, 2, 'FWW', '2026-III', 3.2, 2.8, NULL),
  (13, 3, 'PBD', '2026-III', 4.6, 4.4, NULL),
  (14, 5, 'PBD', '2026-III', 3.0, NULL, NULL),
  (15, 7, 'PBD', '2026-III', 3.4, 3.6, NULL),
  (16, 8, 'PBD', '2026-III', 4.8, 4.9, NULL);

-- Verificación: programas 3 · estudiantes 8 · asignaturas 4 · matriculas 16
SELECT (SELECT COUNT(*) FROM public.programas)   AS programas,
       (SELECT COUNT(*) FROM public.estudiantes) AS estudiantes,
       (SELECT COUNT(*) FROM public.asignaturas) AS asignaturas,
       (SELECT COUNT(*) FROM public.matriculas)  AS matriculas;
