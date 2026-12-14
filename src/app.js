import express from 'express';
import swaggerUi from 'swagger-ui-express';
import { parse } from 'yaml';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import inventoryRouter from './routes/inventory.js';
import registerRouter from './routes/register.js';
import searchRouter from './routes/search.js';
import formsRouter from './routes/forms.js';
import { notFoundHandler, errorHandler } from './errors.js';

const dirname = path.dirname(fileURLToPath(import.meta.url));
const openapi = parse(fs.readFileSync(path.join(dirname, 'openapi.yaml'), 'utf8'));

export function createApp() {
  const app = express();
  app.disable('x-powered-by');

  app.use(express.json()); // розбирає application/json (multipart розбирає multer у маршрутах)

  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapi));
  app.use('/forms', formsRouter);
  app.use('/register', registerRouter);
  app.use('/inventory', inventoryRouter);
  app.use('/search', searchRouter);

  app.use(notFoundHandler); // жоден маршрут не підійшов → 404
  app.use(errorHandler);    // усі помилки → єдиний формат

  return app;
}