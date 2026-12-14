import { Router } from 'express';
import multer from 'multer';
import { pool } from '../db.js';
import { HttpError, methodNotAllowed } from '../errors.js';
import { detectImage, savePhoto, deletePhoto, photoPath } from '../photos.js';

const router = Router();

// multipart розбирає multer; файл тримаємо в пам'яті, щоб перевірити вміст до запису на диск
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
});

// ---------- допоміжні функції ----------

// Перетворює рядок БД у JSON для клієнта
export function toItem(row, includePhoto = true) {
  const item = {
    id: row.id,
    inventory_name: row.inventory_name,
    description: row.description,
  };
  if (includePhoto) {
    item.photo_url = row.photo_filename ? `/inventory/${row.id}/photo` : null;
  }
  return item;
}

export function parseId(raw) {
  if (!/^\d{1,9}$/.test(raw) || Number(raw) < 1) {
    throw new HttpError(400, 'INVALID_ID', 'Ідентифікатор має бути цілим числом, не меншим за 1');
  }
  return Number(raw);
}

export async function findItem(id) {
  // $1 - параметризований запит, рядки від клієнта в SQL не склеюються
  const { rows } = await pool.query('SELECT * FROM inventory WHERE id = $1', [id]);
  if (!rows[0]) {
    throw new HttpError(404, 'NOT_FOUND', `Річ з id ${id} не знайдено`);
  }
  return rows[0];
}

export function validName(value) {
  if (typeof value !== 'string' || value.trim() === '' || value.trim().length > 200) {
    throw new HttpError(400, 'VALIDATION_ERROR',
      'Поле inventory_name обов\'язкове (рядок від 1 до 200 символів)');
  }
  return value.trim();
}

export function checkImage(file) {
  const type = detectImage(file.buffer);
  if (!type) {
    throw new HttpError(400, 'INVALID_FILE_TYPE',
      'Файл не є підтримуваним зображенням (JPEG, PNG, GIF, WebP)');
  }
  return type;
}

export const requireType = (type) => (req, res, next) =>
  req.is(type)
    ? next()
    : next(new HttpError(415, 'UNSUPPORTED_MEDIA_TYPE', `Очікується Content-Type: ${type}`));

// ---------- /inventory ----------

router.route('/')
  .get(async (req, res) => {
    const { rows } = await pool.query('SELECT * FROM inventory ORDER BY id');
    res.json(rows.map((row) => toItem(row)));
  })
  .all(methodNotAllowed('GET'));

// ---------- /inventory/:id ----------

router.route('/:id')
  .get(async (req, res) => {
    const row = await findItem(parseId(req.params.id));
    res.json(toItem(row));
  })
  .patch(requireType('application/json'), async (req, res) => {
    const id = parseId(req.params.id);
    const body = req.body;

    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      throw new HttpError(400, 'VALIDATION_ERROR', 'Тіло запиту має бути JSON-об\'єктом');
    }
    const hasName = 'inventory_name' in body;
    const hasDescription = 'description' in body;
    if (!hasName && !hasDescription) {
      throw new HttpError(400, 'VALIDATION_ERROR',
        'Передайте inventory_name та/або description');
    }
    const name = hasName ? validName(body.inventory_name) : null;
    if (hasDescription && typeof body.description !== 'string') {
      throw new HttpError(400, 'VALIDATION_ERROR', 'Поле description має бути рядком');
    }

    // Інші поля (id, photo_url) ігноруються, бо їх формує лише сервер
    const { rows } = await pool.query(
      `UPDATE inventory
       SET inventory_name = COALESCE($2, inventory_name),
           description    = COALESCE($3, description)
       WHERE id = $1 RETURNING *`,
      [id, name, hasDescription ? body.description : null],
    );
    if (!rows[0]) {
      throw new HttpError(404, 'NOT_FOUND', `Річ з id ${id} не знайдено`);
    }
    res.json(toItem(rows[0]));
  })
  .delete(async (req, res) => {
    const id = parseId(req.params.id);
    const { rows } = await pool.query(
      'DELETE FROM inventory WHERE id = $1 RETURNING photo_filename', [id]);
    if (!rows[0]) {
      throw new HttpError(404, 'NOT_FOUND', `Річ з id ${id} не знайдено`);
    }
    await deletePhoto(rows[0].photo_filename); // видаляємо і файл фото
    res.status(204).end();
  })
  .all(methodNotAllowed('GET, PATCH, DELETE'));

// ---------- /inventory/:id/photo ----------

router.route('/:id/photo')
  .get(async (req, res) => {
    const row = await findItem(parseId(req.params.id));
    if (!row.photo_filename) {
      throw new HttpError(404, 'PHOTO_NOT_FOUND', 'Фото для цієї речі ще не завантажено');
    }
    res.type(row.photo_mime);                       // Content-Type: image/...
    res.set('Content-Disposition', 'inline');       // показати, а не завантажувати
    res.set('X-Content-Type-Options', 'nosniff');
    res.sendFile(photoPath(row.photo_filename));
  })
  .put(requireType('multipart/form-data'), upload.single('photo'), async (req, res) => {
    const id = parseId(req.params.id);
    if (!req.file) {
      throw new HttpError(400, 'VALIDATION_ERROR', 'Потрібен файл у полі photo');
    }
    const type = checkImage(req.file);
    const old = await findItem(id); // 404, якщо речі немає

    const filename = await savePhoto(req.file.buffer, type.ext);
    let row;
    try {
      const result = await pool.query(
        'UPDATE inventory SET photo_filename = $2, photo_mime = $3 WHERE id = $1 RETURNING *',
        [id, filename, type.mime],
      );
      row = result.rows[0];
    } catch (err) {
      await deletePhoto(filename);
      throw err;
    }
    if (!row) {
      await deletePhoto(filename);
      throw new HttpError(404, 'NOT_FOUND', `Річ з id ${id} не знайдено`);
    }
    await deletePhoto(old.photo_filename); // видаляємо старе фото
    res.json(toItem(row));
  })
  .all(methodNotAllowed('GET, PUT'));

export default router;