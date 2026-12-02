// DbModule · publica DbService para toda la aplicación.
// @Global() evita importar DbModule en cada módulo que necesita la base:
// basta con importarlo una vez en AppModule. Nest crea una sola instancia de
// DbService (una sola base PGlite abierta) y la inyecta donde se pida.
import { Global, Module } from '@nestjs/common';
import { DbService } from './db.service';

@Global()
@Module({
  providers: [DbService],
  exports: [DbService],
})
export class DbModule {}
