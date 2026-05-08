const assert = require('assert');
const http = require('http');

const BASE = 'http://localhost:3000/api';
let adminToken = '';
let empleadoToken = '';
let envioId = '';
let codigoRastreo = '';

// ── Utilidad HTTP ──────────────────────────────────────────────────────────────
function request(method, path, body, token) {
  return new Promise((resolve, reject) => {
    const url = new URL(BASE + path);
    const payload = body ? JSON.stringify(body) : null;
    const opts = {
      hostname: url.hostname,
      port: url.port || 3000,
      path: url.pathname + url.search,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
      },
    };
    const req = http.request(opts, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
        catch { resolve({ status: res.statusCode, body: data }); }
      });
    });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

// ── Tests ──────────────────────────────────────────────────────────────────────
const tests = [];
function test(name, fn) { tests.push({ name, fn }); }

// AUTH
test('POST /auth/login - credenciales incorrectas devuelve 401', async () => {
  const r = await request('POST', '/auth/login', { email: 'x@x.com', password: 'wrong' });
  assert.strictEqual(r.status, 401);
});

test('POST /auth/login - admin obtiene token', async () => {
  const r = await request('POST', '/auth/login', { email: 'admin@ecobol.bo', password: 'admin123' });
  assert.strictEqual(r.status, 200);
  assert.ok(r.body.token, 'Debe retornar token');
  assert.strictEqual(r.body.usuario.rol, 'admin');
  adminToken = r.body.token;
});

test('POST /auth/login - empleado obtiene token', async () => {
  const r = await request('POST', '/auth/login', { email: 'juan.perez@ecobol.bo', password: 'empleado123' });
  assert.strictEqual(r.status, 200);
  assert.ok(r.body.token);
  empleadoToken = r.body.token;
});

test('GET /auth/perfil - sin token devuelve 401', async () => {
  const r = await request('GET', '/auth/perfil', null, null);
  assert.strictEqual(r.status, 401);
});

test('GET /auth/perfil - con token retorna perfil', async () => {
  const r = await request('GET', '/auth/perfil', null, adminToken);
  assert.strictEqual(r.status, 200);
  assert.ok(r.body.email);
});

// SUCURSALES
test('GET /sucursales - retorna lista pública', async () => {
  const r = await request('GET', '/sucursales');
  assert.strictEqual(r.status, 200);
  assert.ok(Array.isArray(r.body));
  assert.ok(r.body.length >= 9, 'Debe haber al menos 9 sucursales');
});

test('GET /sucursales/estados - retorna estados', async () => {
  const r = await request('GET', '/sucursales/estados');
  assert.strictEqual(r.status, 200);
  assert.ok(Array.isArray(r.body));
  assert.ok(r.body.length >= 5);
});

// ENVÍOS
test('POST /envios - empleado registra envío', async () => {
  const r = await request('POST', '/envios', {
    remitente_nombre: 'Test Remitente',
    remitente_telefono: '71111111',
    remitente_direccion: 'Calle Test 1',
    destinatario_nombre: 'Test Destinatario',
    destinatario_telefono: '72222222',
    destinatario_direccion: 'Av. Test 2',
    peso: 1.5,
    tipo_servicio: 'express',
    id_sucursal_origen: 1,
    id_sucursal_destino: 2,
  }, empleadoToken);
  assert.strictEqual(r.status, 201);
  assert.ok(r.body.codigo_rastreo, 'Debe retornar código de rastreo');
  codigoRastreo = r.body.codigo_rastreo;
  envioId = r.body.id_envio;
});

test('POST /envios - sin token devuelve 401', async () => {
  const r = await request('POST', '/envios', { remitente_nombre: 'X' }, null);
  assert.strictEqual(r.status, 401);
});

test('POST /envios - campos faltantes devuelve 400', async () => {
  const r = await request('POST', '/envios', { remitente_nombre: 'Solo nombre' }, empleadoToken);
  assert.strictEqual(r.status, 400);
});

test('GET /envios/rastrear/:codigo - rastreo público funciona', async () => {
  const r = await request('GET', `/envios/rastrear/${codigoRastreo}`);
  assert.strictEqual(r.status, 200);
  assert.ok(r.body.envio);
  assert.ok(Array.isArray(r.body.historial));
});

test('GET /envios/rastrear/:codigo - código inexistente devuelve 404', async () => {
  const r = await request('GET', '/envios/rastrear/ECO-0000-999999');
  assert.strictEqual(r.status, 404);
});

test('GET /envios - autenticado retorna lista paginada', async () => {
  const r = await request('GET', '/envios', null, empleadoToken);
  assert.strictEqual(r.status, 200);
  assert.ok(typeof r.body.total === 'number');
  assert.ok(Array.isArray(r.body.data));
});

test('GET /envios/:id - retorna detalle con historial', async () => {
  const r = await request('GET', `/envios/${envioId}`, null, adminToken);
  assert.strictEqual(r.status, 200);
  assert.ok(r.body.envio);
  assert.ok(Array.isArray(r.body.historial));
});

test('PUT /envios/:id/estado - actualiza estado correctamente', async () => {
  const r = await request('PUT', `/envios/${envioId}/estado`, { id_estado: 2, observacion: 'En camino' }, empleadoToken);
  assert.strictEqual(r.status, 200);
});

// DASHBOARD
test('GET /dashboard/stats - retorna estadísticas', async () => {
  const r = await request('GET', '/dashboard/stats', null, adminToken);
  assert.strictEqual(r.status, 200);
  assert.ok(typeof r.body.totalEnvios === 'number');
  assert.ok(Array.isArray(r.body.porEstado));
  assert.ok(Array.isArray(r.body.porSucursal));
});

test('GET /dashboard/reporte - retorna datos de reporte', async () => {
  const r = await request('GET', '/dashboard/reporte', null, adminToken);
  assert.strictEqual(r.status, 200);
  assert.ok(Array.isArray(r.body));
});

test('GET /dashboard/stats - sin token devuelve 401', async () => {
  const r = await request('GET', '/dashboard/stats');
  assert.strictEqual(r.status, 401);
});

// USUARIOS
test('GET /usuarios - empleado no puede listar usuarios (403)', async () => {
  const r = await request('GET', '/usuarios', null, empleadoToken);
  assert.strictEqual(r.status, 403);
});

test('GET /usuarios - admin puede listar usuarios', async () => {
  const r = await request('GET', '/usuarios', null, adminToken);
  assert.strictEqual(r.status, 200);
  assert.ok(Array.isArray(r.body));
});

test('POST /usuarios - admin crea usuario', async () => {
  const r = await request('POST', '/usuarios', {
    nombre: 'Usuario Test',
    email: `test_${Date.now()}@ecobol.bo`,
    password: 'test1234',
    rol: 'empleado',
    id_sucursal: 1,
  }, adminToken);
  assert.strictEqual(r.status, 201);
});

test('DELETE /envios/:id - empleado no puede eliminar (403)', async () => {
  const r = await request('DELETE', `/envios/${envioId}`, null, empleadoToken);
  assert.strictEqual(r.status, 403);
});

test('DELETE /envios/:id - admin puede eliminar', async () => {
  const r = await request('DELETE', `/envios/${envioId}`, null, adminToken);
  assert.strictEqual(r.status, 200);
});

// ── Runner ─────────────────────────────────────────────────────────────────────
(async () => {
  console.log('\n🧪 ECOBOL - Suite de Tests\n' + '─'.repeat(50));
  let passed = 0, failed = 0;
  for (const t of tests) {
    try {
      await t.fn();
      console.log(`  ✅ ${t.name}`);
      passed++;
    } catch (err) {
      console.log(`  ❌ ${t.name}`);
      console.log(`     → ${err.message}`);
      failed++;
    }
  }
  console.log('─'.repeat(50));
  console.log(`\n  Resultado: ${passed} pasaron, ${failed} fallaron\n`);
  process.exit(failed > 0 ? 1 : 0);
})();
