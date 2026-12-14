import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

let photosDir;

export async function initPhotosDir(dir) {
  photosDir = path.resolve(dir);
  await fs.mkdir(photosDir, { recursive: true });
}

// Визначаємо тип за ВМІСТОМ файлу (перші байти), а не за тим, що каже клієнт
export function detectImage(buf) {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mime: 'image/jpeg', ext: 'jpg' };
  }
  const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buf.length >= 8 && buf.subarray(0, 8).equals(pngSignature)) {
    return { mime: 'image/png', ext: 'png' };
  }
  if (buf.length >= 6 && ['GIF87a', 'GIF89a'].includes(buf.subarray(0, 6).toString('ascii'))) {
    return { mime: 'image/gif', ext: 'gif' };
  }
  if (buf.length >= 12 &&
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP') {
    return { mime: 'image/webp', ext: 'webp' };
  }
  return null;
}

// Ім'я файлу генерує сервер, тому клієнт не може підсунути шлях типу ../../
export async function savePhoto(buffer, ext) {
  const filename = `${randomUUID()}.${ext}`;
  await fs.writeFile(path.join(photosDir, filename), buffer);
  return filename;
}

export function photoPath(filename) {
  return path.join(photosDir, filename);
}

export async function deletePhoto(filename) {
  if (!filename) return;
  await fs.rm(path.join(photosDir, filename), { force: true });
}