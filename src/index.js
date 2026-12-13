import 'dotenv/config';
import { Command } from 'commander';
import { createApp } from './app.js';
import { initPhotosDir } from './photos.js';

const program = new Command();

program
  .name('inventory-service')
  .description('Сервіс інвентаризації')
  .requiredOption('-a, --address <address>', 'адреса, на якій слухає сервер')
  .requiredOption('-p, --port <port>', 'порт сервера')
  .requiredOption('-d, --photos-dir <path>', 'директорія для файлів фото')
  .parse();

const options = program.opts();

const port = Number(options.port);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  program.error('Порт має бути цілим числом від 1 до 65535');
}

await initPhotosDir(options.photosDir); // створює директорію, якщо її немає

const app = createApp();
app.listen(port, options.address, () => {
  console.log(`Сервер запущено: http://${options.address}:${port}`);
  console.log(`Фото зберігаються в: ${options.photosDir}`);
});