import fs from 'node:fs/promises';
import path from 'node:path';

let photosDir;

export async function initPhotosDir(dir) {
  photosDir = path.resolve(dir);
  await fs.mkdir(photosDir, { recursive: true });
}