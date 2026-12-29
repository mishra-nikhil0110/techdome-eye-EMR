import type { NestExpressApplication } from '@nestjs/platform-express';
import { disableCaching } from './common/http/no-store';
import { assignRequestId } from './common/http/request-id';

export function configureApp(app: NestExpressApplication): void {
  app.disable('x-powered-by');
  app.set('etag', false);
  app.setGlobalPrefix('api');
  app.use(assignRequestId, disableCaching);
  app.enableShutdownHooks();
}
