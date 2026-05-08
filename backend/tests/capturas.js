const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');

const BASE = 'http://localhost:3000';
const OUT  = path.join(__dirname, '../../docs/pantallas');
const ADMIN = { email: 'admin@ecobol.bo', password: 'admin123' };

if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

async function captura(page, nombre) {
  await page.screenshot({ path: path.join(OUT, `${nombre}.png`), fullPage: true });
  console.log(`  ✅ ${nombre}.png`);
}

async function esperar(ms) {
  return new Promise(r => setTimeout(r, ms));
}

(async () => {
  console.log('\n📸 ECOBOL — Generando capturas de pantalla...\n');

  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  // ── 1. Login ──────────────────────────────────────────────
  await page.goto(BASE, { waitUntil: 'networkidle0' });
  await captura(page, '01_login');

  // ── 2. Rastreo Público ────────────────────────────────────
  await page.click('a[onclick*="rastreo-publico"]');
  await esperar(400);
  await page.type('#rastreo-codigo', 'ECO-2024-000001');
  await page.click('button[onclick="rastrearPublico()"]');
  await esperar(1000);
  await captura(page, '02_rastreo_publico');

  // ── Login ─────────────────────────────────────────────────
  await page.click('a[onclick*="showPage(\'login\')"]');
  await esperar(300);
  await page.type('#login-email', ADMIN.email);
  await page.type('#login-password', ADMIN.password);
  await page.click('#form-login button[type="submit"]');
  await esperar(1500);

  // ── 3. Dashboard ──────────────────────────────────────────
  await captura(page, '03_dashboard');

  // ── 4. Gestión de Envíos ──────────────────────────────────
  await page.click('[data-page="envios"]');
  await esperar(1000);
  await captura(page, '04_envios');

  // ── 5. Nuevo Envío ────────────────────────────────────────
  await page.click('[data-page="nuevo-envio"]');
  await esperar(600);
  await captura(page, '05_nuevo_envio');

  // ── 6. Rastreo Interno ────────────────────────────────────
  await page.click('[data-page="rastreo"]');
  await esperar(400);
  await page.type('#rastreo-interno-codigo', 'ECO-2024-000002');
  await page.click('button[onclick="rastrearInterno()"]');
  await esperar(1000);
  await captura(page, '06_rastreo_interno');

  // ── 7. Gestión de Usuarios ────────────────────────────────
  await page.click('[data-page="usuarios"]');
  await esperar(1000);
  await captura(page, '07_usuarios');

  // ── 8. Sucursales ─────────────────────────────────────────
  await page.click('[data-page="sucursales"]');
  await esperar(600);
  await captura(page, '08_sucursales');

  // ── 9. Reportes ───────────────────────────────────────────
  await page.click('[data-page="reportes"]');
  await esperar(400);
  await page.click('button[onclick*="generarReporte(\'json\')"]');
  await esperar(1000);
  await captura(page, '09_reportes');

  await browser.close();

  console.log(`\n✅ 9 capturas guardadas en: docs/pantallas/\n`);
})().catch(err => {
  console.error('\n❌ Error:', err.message);
  console.error('   Asegurate de que el servidor esté corriendo: npm start\n');
  process.exit(1);
});
