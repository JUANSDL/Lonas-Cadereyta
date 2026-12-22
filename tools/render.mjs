// Genera las imágenes del catálogo en public/img a partir de los modelos 3D.
// Uso: npm run renders            (todas)
//      npm run renders -- hero    (solo las que contengan "hero")
import { writeFile } from 'node:fs/promises';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';

const only = process.argv.slice(2);
const server = await createServer({ server: { port: 5199 }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const open = async () => {
    const page = await browser.newPage();
    page.on('pageerror', (e) => console.error('ERROR', e.message));
    await page.goto(`${server.resolvedUrls.local[0]}tools/render.html`);
    await page.waitForFunction(() => window.shotNames);
    return page;
  };
  const first = await open();
  const queue = (await first.evaluate(() => window.shotNames)).filter((n) => !only.length || only.some((o) => n.includes(o)));
  // Tres pestañas a la vez: más rápido sin saturar la tarjeta gráfica.
  const work = async (page) => {
    for (let name; (name = queue.shift()); ) {
      const data = Buffer.from((await page.evaluate((n) => window.takeShot(n), name)).split(',')[1], 'base64');
      await writeFile(`public/img/${name}.webp`, data);
      console.log(name, `${Math.round(data.length / 1024)} KB`);
    }
  };
  const extra = await Promise.all(Array.from({ length: Math.min(2, queue.length - 1) }, open));
  await Promise.all([first, ...extra].map(work));
} finally {
  await browser.close();
  await server.close();
}
