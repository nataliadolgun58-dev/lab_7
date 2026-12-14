import { Router } from 'express';
import { methodNotAllowed } from '../errors.js';
import { findItem, parseId, toItem } from './inventory.js';

const router = Router();


router.route('/')
  .get(async (req, res) => {
    const id = parseId(String(req.query.id ?? ''));
    // Увімкнений прапорець надсилає includePhoto=on, вимкнений не надсилається взагалі
    const includePhoto = ['on', 'true', '1'].includes(req.query.includePhoto);
    const row = await findItem(id);
    res.json(toItem(row, includePhoto));
  })
  .all(methodNotAllowed('GET'));

export default router;