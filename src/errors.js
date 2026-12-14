import multer from 'multer';

export class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function sendError(res, status, code, message) {
  res.status(status).json({ error: { code, message } });
}

export function methodNotAllowed(allow) {
  return (req, res) => {
    res.set('Allow', allow);
    sendError(res, 405, 'METHOD_NOT_ALLOWED',
      `Метод ${req.method} не підтримується. Дозволено: ${allow}`);
  };
}

export function notFoundHandler(req, res) {
  sendError(res, 404, 'NOT_FOUND', `Шлях ${req.path} не існує`);
}

// Єдиний обробник помилок для всього сервісу
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof HttpError) {
    return sendError(res, err.status, err.code, err.message);
  }
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return sendError(res, 413, 'FILE_TOO_LARGE', 'Файл завеликий (максимум 5 МБ)');
    }
    return sendError(res, 400, 'UPLOAD_ERROR', `Некоректне завантаження файлу: ${err.message}`);
  }
  if (err.type === 'entity.parse.failed') {
    return sendError(res, 400, 'INVALID_JSON', 'Тіло запиту не є коректним JSON');
  }

  console.error(err);
  sendError(res, 500, 'INTERNAL_ERROR', 'Внутрішня помилка сервера');
}