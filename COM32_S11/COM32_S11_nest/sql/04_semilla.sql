/* =============================================================================
   COM32 · Sesión S11 · Laboratorio NestJS
   04_semilla.sql · Datos de prueba
   -----------------------------------------------------------------------------
   Los mismos datos del laboratorio Express y de APEX (Corte 2):
   programas 3 · estudiantes 8 · asignaturas 4 · matriculas 16.

   Este archivo se ejecuta después de 02_disparadores.sql, de modo que cada
   INSERT en estudiantes pasa por los dos disparadores y deja 8 filas en
   auditoria. La transacción declara el usuario de la carga con el mismo
   mecanismo que usa el servidor Nest: set_config('app.usuario', ..., true).
   ========================================================================== */

BEGIN;
SELECT set_config('app.usuario', 'carga inicial (04_semilla.sql)', true);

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

COMMIT;
