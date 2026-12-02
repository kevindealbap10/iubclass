/* =============================================================================
   COM32 · Sesión S11 · Laboratorio NestJS
   03_usuarios.sql · Usuarios de la API y su rol
   -----------------------------------------------------------------------------
   La contraseña nunca se guarda: se guarda su hash bcrypt (60 caracteres).
   El servidor compara con bcryptjs.compare(clave, hash) al iniciar sesión.
   Formato del hash:  $2b$10$<sal de 22 caracteres><hash de 31 caracteres>
                      versión, costo (2^10 rondas), sal y resultado.

   El rol decide qué rutas puede usar cada usuario (RolesGuard de Nest):
     docente     todas las rutas, incluidas DELETE /estudiantes/:id y
                 GET /auditoria
     estudiante  lectura, creación y edición de estudiantes

   Usuarios semilla (solo para el laboratorio):
     docente@lab.local     Docente.2026      rol docente
     estudiante@lab.local  Estudiante.2026   rol estudiante
   POST /auth/registro crea usuarios nuevos, siempre con rol estudiante.
   ========================================================================== */

CREATE TABLE public.usuarios (
  id      INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  correo  VARCHAR(120) NOT NULL UNIQUE,
  hash    CHAR(60)     NOT NULL,
  rol     VARCHAR(10)  NOT NULL DEFAULT 'estudiante'
          CHECK (rol IN ('docente', 'estudiante')),
  creado  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

INSERT INTO public.usuarios (correo, hash, rol) VALUES
  ('docente@lab.local',
   '$2b$10$kXCQsz6YHE1DtP5son.IxO4Shz2qVuxb7DiMppVXBG.ktzDfDrNhm', 'docente'),
  ('estudiante@lab.local',
   '$2b$10$lVX5k1s1GjeAcreLctFhIOuULCV9ckvWXIRQBrSRq52Sc/Zxi0nW6', 'estudiante');
