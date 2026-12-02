// Carga las variables del archivo .env en process.env.
// servidor.js importa este archivo antes que cualquier otro: los módulos
// importados se evalúan en el orden de las líneas import.
import dotenv from 'dotenv';

dotenv.config({ quiet: true });
