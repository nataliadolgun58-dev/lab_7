import { Router } from 'express';
import { pool } from '../db.js';
import { methodNotAllowed } from '../errors.js';
import { savePhoto, deletePhoto } from '../photos.js';
import { upload, requireType, validName, checkImage, toItem } from './inventory.js';

const router = Router();

router.route('/')
  .post(requireType('multipart/form-data'), upload.single('photo'), async (req, res) => {
    const name = validName(req.body.inventory_name);
    const description = typeof req.body.description === 'string' ? req.body.description : '';

    let filename = null;
    let mime = null;
    if (req.file) {
      const type = checkImage(req.file);
      filename = await savePhoto(req.file.buffer, type.ext);
      mime = type.mime;
    }

    try {
      const { rows } = await pool.query(
        `INSERT INTO inventory (inventory_name, description, photo_filename, photo_mime)
         VALUES ($1, $2, $3, $4) RETURNING *`,
        [name, description, filename, mime],
      );
      res.status(201).location(`/inventory/${rows[0].id}`).json(toItem(rows[0]));
    } catch (err) {
      await deletePhoto(filename); // не лишаємо файл без запису в БД
      throw err;
    }
  })
  .all(methodNotAllowed('POST'));

export default router;