import { Router } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { methodNotAllowed } from '../errors.js';

const router = Router();
const formsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'forms');

router.route('/register')
  .get((req, res) => res.sendFile(path.join(formsDir, 'RegisterForm.html')))
  .all(methodNotAllowed('GET'));

router.route('/search')
  .get((req, res) => res.sendFile(path.join(formsDir, 'SearchForm.html')))
  .all(methodNotAllowed('GET'));

export default router;