const API = 'http://localhost:3000/api';
let token = localStorage.getItem('ecobol_token');
let currentUser = JSON.parse(localStorage.getItem('ecobol_user') || 'null');
let currentPage = 1;
let sucursalesCache = [];
let estadosCache = [];

// ===== HTTP HELPER =====
async function api(method, path, body) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }
  };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(API + path, opts);
  if (res.status === 401) { logout(); return; }
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('text/csv')) return res;
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Error en la solicitud');
  return data;
}

// ===== NAVIGATION =====
function showPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const el = document.getElementById(`page-${name}`);
  if (el) el.classList.add('active');
  if (name === 'rastreo-publico') document.getElementById('rastreo-resultado').classList.add('hidden');
}

function showMainPage(name) {
  document.querySelectorAll('.main-page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const el = document.getElementById(`page-${name}`);
  if (el) el.classList.add('active');
  const nav = document.querySelector(`[data-page="${name}"]`);
  if (nav) nav.classList.add('active');

  if (name === 'dashboard') loadDashboard();
  if (name === 'envios') { currentPage = 1; cargarEnvios(); }
  if (name === 'nuevo-envio') initFormEnvio();
  if (name === 'usuarios') cargarUsuarios();
  if (name === 'sucursales') cargarSucursalesPage();
  if (name === 'reportes') initReportes();
}

// ===== AUTH =====
document.getElementById('form-login').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  const errEl = document.getElementById('login-error');
  errEl.classList.add('hidden');
  try {
    const data = await api('POST', '/auth/login', { email, password });
    token = data.token;
    currentUser = data.usuario;
    localStorage.setItem('ecobol_token', token);
    localStorage.setItem('ecobol_user', JSON.stringify(currentUser));
    initApp();
  } catch (err) {
    errEl.textContent = err.message;
    errEl.classList.remove('hidden');
  }
});

function initApp() {
  showPage('main');
  document.getElementById('layout-main').classList.remove('hidden');
  document.getElementById('sidebar-username').textContent = currentUser.nombre;
  document.getElementById('user-role-badge').textContent = currentUser.rol === 'admin' ? 'Administrador' : 'Empleado';

  if (currentUser.rol === 'admin') {
    document.querySelectorAll('.admin-only').forEach(el => el.classList.remove('hidden'));
  }

  loadCaches().then(() => showMainPage('dashboard'));
}

async function loadCaches() {
  [sucursalesCache, estadosCache] = await Promise.all([
    api('GET', '/sucursales'),
    api('GET', '/sucursales/estados')
  ]);
}

function logout() {
  token = null; currentUser = null;
  localStorage.removeItem('ecobol_token');
  localStorage.removeItem('ecobol_user');
  document.getElementById('layout-main').classList.add('hidden');
  showPage('login');
}

// ===== DASHBOARD =====
async function loadDashboard() {
  try {
    const d = await api('GET', '/dashboard/stats');

    const statsGrid = document.getElementById('stats-grid');
    statsGrid.innerHTML = `
      <div class="stat-card">
        <span class="stat-icon">📦</span>
        <span class="stat-value">${d.totalEnvios}</span>
        <span class="stat-label">Total Envíos</span>
      </div>
      <div class="stat-card success">
        <span class="stat-icon">✅</span>
        <span class="stat-value">${d.entregados}</span>
        <span class="stat-label">Entregados</span>
      </div>
      <div class="stat-card">
        <span class="stat-icon">🚚</span>
        <span class="stat-value">${d.enTransito}</span>
        <span class="stat-label">En Tránsito</span>
      </div>
      <div class="stat-card danger">
        <span class="stat-icon">⚠️</span>
        <span class="stat-value">${d.retrasados}</span>
        <span class="stat-label">Retrasados</span>
      </div>
    `;

    renderBarChart('chart-estados', d.porEstado, 'nombre', 'cantidad');
    renderBarChart('chart-sucursales', d.porSucursal, 'ciudad', 'cantidad');

    const tbody = document.getElementById('tabla-ultimos');
    tbody.innerHTML = `
      <thead><tr><th>Código</th><th>Remitente</th><th>Destinatario</th><th>Estado</th><th>Fecha</th></tr></thead>
      <tbody>${d.ultimosEnvios.map(e => `
        <tr>
          <td><code>${e.codigo_rastreo}</code></td>
          <td>${e.remitente_nombre}</td>
          <td>${e.destinatario_nombre}</td>
          <td>${badgeEstado(e.estado)}</td>
          <td>${formatDate(e.fecha_registro)}</td>
        </tr>`).join('')}
      </tbody>
    `;
  } catch (err) { showToast('Error cargando dashboard: ' + err.message, true); }
}

function renderBarChart(containerId, data, labelKey, valueKey) {
  const container = document.getElementById(containerId);
  if (!data || !data.length) { container.innerHTML = '<p class="text-muted text-center">Sin datos</p>'; return; }
  const max = Math.max(...data.map(d => d[valueKey]));
  container.innerHTML = data.map(d => `
    <div class="bar-row">
      <span class="bar-label" title="${d[labelKey]}">${d[labelKey]}</span>
      <div class="bar-track">
        <div class="bar-fill" style="width:${max ? (d[valueKey]/max*100) : 0}%">
          <span>${d[valueKey]}</span>
        </div>
      </div>
    </div>
  `).join('');
}

// ===== ENVÍOS =====
async function cargarEnvios() {
  const estado = document.getElementById('filtro-estado').value;
  const sucursal = document.getElementById('filtro-sucursal').value;
  const desde = document.getElementById('filtro-desde').value;
  const hasta = document.getElementById('filtro-hasta').value;

  let qs = `?page=${currentPage}&limit=15`;
  if (estado) qs += `&estado=${estado}`;
  if (sucursal) qs += `&sucursal=${sucursal}`;
  if (desde) qs += `&desde=${desde}`;
  if (hasta) qs += `&hasta=${hasta}`;

  try {
    const data = await api('GET', `/envios${qs}`);
    const tbody = document.getElementById('tbody-envios');
    tbody.innerHTML = data.data.map(e => `
      <tr>
        <td><code style="font-size:11px">${e.codigo_rastreo}</code></td>
        <td>${e.remitente_nombre}</td>
        <td>${e.destinatario_nombre}</td>
        <td>${e.ciudad_origen}</td>
        <td>${e.ciudad_destino}</td>
        <td>${badgeEstado(e.estado_nombre, e.id_estado)}</td>
        <td>${formatDate(e.fecha_registro)}</td>
        <td>
          <button onclick="verDetalleEnvio(${e.id_envio})" class="btn btn-outline btn-sm">Ver</button>
          <button onclick="modalActualizarEstado(${e.id_envio}, '${e.codigo_rastreo}')" class="btn btn-primary btn-sm">Estado</button>
          ${currentUser.rol === 'admin' ? `<button onclick="eliminarEnvio(${e.id_envio})" class="btn btn-danger btn-sm">✕</button>` : ''}
        </td>
      </tr>
    `).join('') || '<tr><td colspan="8" class="text-center text-muted" style="padding:20px">No hay envíos</td></tr>';

    renderPaginacion(data.total, data.limit, data.page);
    poblarFiltros();
  } catch (err) { showToast('Error: ' + err.message, true); }
}

function poblarFiltros() {
  const selEstado = document.getElementById('filtro-estado');
  const selSucursal = document.getElementById('filtro-sucursal');
  if (selEstado.options.length <= 1) {
    estadosCache.forEach(e => {
      const opt = new Option(e.nombre, e.id_estado);
      selEstado.add(opt);
    });
  }
  if (selSucursal.options.length <= 1) {
    sucursalesCache.forEach(s => {
      const opt = new Option(s.ciudad, s.id_sucursal);
      selSucursal.add(opt);
    });
  }
}

function limpiarFiltros() {
  document.getElementById('filtro-estado').value = '';
  document.getElementById('filtro-sucursal').value = '';
  document.getElementById('filtro-desde').value = '';
  document.getElementById('filtro-hasta').value = '';
  currentPage = 1;
  cargarEnvios();
}

function renderPaginacion(total, limit, page) {
  const pages = Math.ceil(total / limit);
  const container = document.getElementById('paginacion');
  if (pages <= 1) { container.innerHTML = ''; return; }
  let html = '';
  for (let i = 1; i <= pages; i++) {
    html += `<button class="${i === page ? 'active' : ''}" onclick="goPage(${i})">${i}</button>`;
  }
  container.innerHTML = html;
}

function goPage(p) { currentPage = p; cargarEnvios(); }

async function verDetalleEnvio(id) {
  try {
    const { envio, historial } = await api('GET', `/envios/${id}`);
    document.getElementById('modal-title').textContent = `Envío ${envio.codigo_rastreo}`;
    document.getElementById('modal-body').innerHTML = `
      <div class="detail-grid">
        <div class="detail-item"><label>Estado</label><span>${badgeEstado(envio.estado_nombre, envio.id_estado)}</span></div>
        <div class="detail-item"><label>Tipo de Servicio</label><span>${envio.tipo_servicio}</span></div>
        <div class="detail-item"><label>Remitente</label><span>${envio.remitente_nombre}</span></div>
        <div class="detail-item"><label>Tel. Remitente</label><span>${envio.remitente_telefono}</span></div>
        <div class="detail-item"><label>Destinatario</label><span>${envio.destinatario_nombre}</span></div>
        <div class="detail-item"><label>Tel. Destinatario</label><span>${envio.destinatario_telefono}</span></div>
        <div class="detail-item"><label>Origen</label><span>${envio.sucursal_origen} (${envio.ciudad_origen})</span></div>
        <div class="detail-item"><label>Destino</label><span>${envio.sucursal_destino} (${envio.ciudad_destino})</span></div>
        <div class="detail-item"><label>Peso</label><span>${envio.peso} kg</span></div>
        <div class="detail-item"><label>Fecha Estimada</label><span>${envio.fecha_estimada_entrega || 'N/A'}</span></div>
        ${envio.observaciones ? `<div class="detail-item" style="grid-column:1/-1"><label>Observaciones</label><span>${envio.observaciones}</span></div>` : ''}
      </div>
      <h4 style="margin-bottom:12px">Historial de Estados</h4>
      <div class="timeline">
        ${historial.map(h => `
          <div class="timeline-item">
            <div class="timeline-date">${formatDate(h.fecha_hora)}</div>
            <div class="timeline-estado">${h.estado_nombre}</div>
            ${h.observacion ? `<div class="timeline-obs">${h.observacion}</div>` : ''}
          </div>
        `).join('')}
      </div>
    `;
    openModal();
  } catch (err) { showToast('Error: ' + err.message, true); }
}

function modalActualizarEstado(id, codigo) {
  document.getElementById('modal-title').textContent = `Actualizar Estado - ${codigo}`;
  document.getElementById('modal-body').innerHTML = `
    <div class="form-group" style="margin-bottom:16px">
      <label>Nuevo Estado *</label>
      <select id="nuevo-estado" class="form-group">
        ${estadosCache.map(e => `<option value="${e.id_estado}">${e.nombre}</option>`).join('')}
      </select>
    </div>
    <div class="form-group" style="margin-bottom:16px">
      <label>Observación</label>
      <textarea id="nueva-obs" rows="3" placeholder="Descripción del cambio de estado..." style="width:100%;padding:8px;border:1px solid #d1d5db;border-radius:8px"></textarea>
    </div>
    <div class="form-actions">
      <button onclick="closeModal()" class="btn btn-outline">Cancelar</button>
      <button onclick="submitActualizarEstado(${id})" class="btn btn-primary">Actualizar</button>
    </div>
  `;
  openModal();
}

async function submitActualizarEstado(id) {
  const id_estado = document.getElementById('nuevo-estado').value;
  const observacion = document.getElementById('nueva-obs').value;
  try {
    await api('PUT', `/envios/${id}/estado`, { id_estado: Number(id_estado), observacion });
    closeModal();
    showToast('Estado actualizado correctamente');
    cargarEnvios();
  } catch (err) { showToast('Error: ' + err.message, true); }
}

async function eliminarEnvio(id) {
  if (!confirm('¿Eliminar este envío? Esta acción no se puede deshacer.')) return;
  try {
    await api('DELETE', `/envios/${id}`);
    showToast('Envío eliminado');
    cargarEnvios();
  } catch (err) { showToast('Error: ' + err.message, true); }
}

// ===== NUEVO ENVÍO =====
function initFormEnvio() {
  const selOrigen = document.getElementById('sel-origen');
  const selDestino = document.getElementById('sel-destino');
  if (selOrigen.options.length <= 1) {
    sucursalesCache.forEach(s => {
      selOrigen.add(new Option(`${s.ciudad} - ${s.nombre}`, s.id_sucursal));
      selDestino.add(new Option(`${s.ciudad} - ${s.nombre}`, s.id_sucursal));
    });
  }
  document.getElementById('form-envio').reset();
  document.getElementById('envio-success').classList.add('hidden');
  document.getElementById('envio-error').classList.add('hidden');
}

async function submitEnvio(e) {
  e.preventDefault();
  const form = e.target;
  const data = Object.fromEntries(new FormData(form));
  data.peso = parseFloat(data.peso);
  data.id_sucursal_origen = parseInt(data.id_sucursal_origen);
  data.id_sucursal_destino = parseInt(data.id_sucursal_destino);

  const errEl = document.getElementById('envio-error');
  const sucEl = document.getElementById('envio-success');
  errEl.classList.add('hidden');
  sucEl.classList.add('hidden');

  if (data.id_sucursal_origen === data.id_sucursal_destino) {
    errEl.textContent = 'La sucursal de origen y destino no pueden ser la misma';
    errEl.classList.remove('hidden');
    return;
  }

  try {
    const res = await api('POST', '/envios', data);
    sucEl.textContent = `✅ Envío registrado exitosamente. Código de rastreo: ${res.codigo_rastreo}`;
    sucEl.classList.remove('hidden');
    form.reset();
    showToast(`Código: ${res.codigo_rastreo}`);
  } catch (err) {
    errEl.textContent = err.message;
    errEl.classList.remove('hidden');
  }
}

// ===== RASTREO PÚBLICO =====
async function rastrearPublico() {
  const codigo = document.getElementById('rastreo-codigo').value.trim().toUpperCase();
  const resultEl = document.getElementById('rastreo-resultado');
  if (!codigo) return;
  try {
    const { envio, historial } = await api('GET', `/envios/rastrear/${codigo}`);
    resultEl.innerHTML = renderRastreoResult(envio, historial);
    resultEl.classList.remove('hidden');
  } catch {
    resultEl.innerHTML = `<div class="alert alert-error" style="margin-top:16px">❌ Código de rastreo no encontrado. Verifica e intenta nuevamente.</div>`;
    resultEl.classList.remove('hidden');
  }
}

async function rastrearInterno() {
  const codigo = document.getElementById('rastreo-interno-codigo').value.trim().toUpperCase();
  const resultEl = document.getElementById('rastreo-interno-resultado');
  if (!codigo) return;
  try {
    const { envio, historial } = await api('GET', `/envios/rastrear/${codigo}`);
    resultEl.innerHTML = renderRastreoResult(envio, historial);
    resultEl.classList.remove('hidden');
  } catch {
    resultEl.innerHTML = `<div class="alert alert-error" style="margin-top:16px">❌ Código no encontrado.</div>`;
    resultEl.classList.remove('hidden');
  }
}

function renderRastreoResult(envio, historial) {
  const pasos = ['Registrado', 'En tránsito', 'En sucursal de destino', 'Entregado'];
  const estadoActual = envio.id_estado;
  return `
    <div style="margin-top:24px;text-align:left">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;flex-wrap:wrap;gap:8px">
        <div>
          <strong style="font-size:1.1rem">${envio.codigo_rastreo}</strong>
          <div style="color:#6b7280;font-size:13px">Registrado: ${formatDate(envio.fecha_registro)}</div>
        </div>
        ${badgeEstado(envio.estado_nombre, envio.id_estado)}
      </div>
      <div style="display:flex;justify-content:space-between;margin-bottom:24px;overflow-x:auto;gap:4px">
        ${pasos.map((p, i) => `
          <div style="flex:1;text-align:center;min-width:80px">
            <div style="width:32px;height:32px;border-radius:50%;margin:0 auto 6px;display:flex;align-items:center;justify-content:center;font-size:14px;
              background:${estadoActual > i ? '#057a55' : estadoActual === i+1 ? '#1a56db' : '#e5e7eb'};
              color:${estadoActual >= i+1 ? 'white' : '#6b7280'}">
              ${estadoActual > i ? '✓' : i+1}
            </div>
            <div style="font-size:11px;color:${estadoActual >= i+1 ? '#111827' : '#9ca3af'}">${p}</div>
          </div>
        `).join('')}
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px">
        <div><label style="font-size:11px;color:#6b7280;text-transform:uppercase">De</label><div>${envio.remitente_nombre}</div><div style="font-size:12px;color:#6b7280">${envio.ciudad_origen}</div></div>
        <div><label style="font-size:11px;color:#6b7280;text-transform:uppercase">Para</label><div>${envio.destinatario_nombre}</div><div style="font-size:12px;color:#6b7280">${envio.ciudad_destino}</div></div>
      </div>
      <div class="timeline">
        ${historial.map(h => `
          <div class="timeline-item">
            <div class="timeline-date">${formatDate(h.fecha_hora)}</div>
            <div class="timeline-estado">${h.estado_nombre}</div>
            ${h.observacion ? `<div class="timeline-obs">${h.observacion}</div>` : ''}
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

// ===== USUARIOS =====
async function cargarUsuarios() {
  try {
    const usuarios = await api('GET', '/usuarios');
    document.getElementById('tbody-usuarios').innerHTML = usuarios.map(u => `
      <tr>
        <td>${u.nombre}</td>
        <td>${u.email}</td>
        <td><span class="badge-estado ${u.rol === 'admin' ? 'estado-3' : 'estado-1'}">${u.rol}</span></td>
        <td>${u.sucursal || '-'}</td>
        <td><span class="badge-estado ${u.activo ? 'estado-4' : 'estado-5'}">${u.activo ? 'Activo' : 'Inactivo'}</span></td>
        <td>
          <button onclick="toggleUsuario(${u.id_usuario}, ${u.activo})" class="btn btn-outline btn-sm">
            ${u.activo ? 'Desactivar' : 'Activar'}
          </button>
        </td>
      </tr>
    `).join('');

    const sel = document.getElementById('sel-sucursal-usuario');
    if (sel.options.length <= 1) {
      sucursalesCache.forEach(s => sel.add(new Option(`${s.ciudad} - ${s.nombre}`, s.id_sucursal)));
    }
  } catch (err) { showToast('Error: ' + err.message, true); }
}

function toggleFormUsuario() {
  document.getElementById('form-usuario-container').classList.toggle('hidden');
}

async function submitUsuario(e) {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  if (data.id_sucursal) data.id_sucursal = parseInt(data.id_sucursal);
  const errEl = document.getElementById('usuario-error');
  errEl.classList.add('hidden');
  try {
    await api('POST', '/usuarios', data);
    showToast('Usuario creado exitosamente');
    e.target.reset();
    toggleFormUsuario();
    cargarUsuarios();
  } catch (err) {
    errEl.textContent = err.message;
    errEl.classList.remove('hidden');
  }
}

async function toggleUsuario(id, activo) {
  try {
    await api('PUT', `/usuarios/${id}`, { activo: activo ? 0 : 1 });
    showToast('Usuario actualizado');
    cargarUsuarios();
  } catch (err) { showToast('Error: ' + err.message, true); }
}

// ===== SUCURSALES =====
function cargarSucursalesPage() {
  const grid = document.getElementById('sucursales-grid');
  grid.innerHTML = sucursalesCache.map(s => `
    <div class="sucursal-card">
      <h4>🏢 ${s.nombre}</h4>
      <p>📍 ${s.ciudad}</p>
      <p>🏠 ${s.direccion}</p>
      <p>📞 ${s.telefono}</p>
    </div>
  `).join('');
}

// ===== REPORTES =====
function initReportes() {
  const sel = document.getElementById('rep-sucursal');
  if (sel.options.length <= 1) {
    sucursalesCache.forEach(s => sel.add(new Option(`${s.ciudad} - ${s.nombre}`, s.id_sucursal)));
  }
}

async function generarReporte(formato) {
  const desde = document.getElementById('rep-desde').value;
  const hasta = document.getElementById('rep-hasta').value;
  const sucursal = document.getElementById('rep-sucursal').value;

  let qs = `?formato=${formato}`;
  if (desde) qs += `&desde=${desde}`;
  if (hasta) qs += `&hasta=${hasta}`;
  if (sucursal) qs += `&id_sucursal=${sucursal}`;

  if (formato === 'csv') {
    const res = await fetch(`${API}/dashboard/reporte${qs}`, { headers: { Authorization: `Bearer ${token}` } });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'reporte_ecobol.csv'; a.click();
    URL.revokeObjectURL(url);
    return;
  }

  if (formato === 'pdf') {
    const url = `${API}/dashboard/reporte${qs}`;
    const win = window.open('', '_blank');
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    const html = await res.text();
    win.document.write(html);
    win.document.close();
    return;
  }

  try {
    const data = await api('GET', `/dashboard/reporte${qs}`);
    const container = document.getElementById('reporte-resultado');
    document.getElementById('tbody-reporte').innerHTML = data.map(r => `
      <tr>
        <td><code style="font-size:11px">${r.codigo_rastreo}</code></td>
        <td>${r.remitente_nombre}</td>
        <td>${r.destinatario_nombre}</td>
        <td>${r.peso} kg</td>
        <td>${r.tipo_servicio}</td>
        <td>${r.origen}</td>
        <td>${r.destino}</td>
        <td>${badgeEstado(r.estado)}</td>
        <td>${formatDate(r.fecha_registro)}</td>
      </tr>
    `).join('') || '<tr><td colspan="9" class="text-center text-muted" style="padding:20px">Sin resultados</td></tr>';
    container.classList.remove('hidden');
  } catch (err) { showToast('Error: ' + err.message, true); }
}

// ===== MODAL =====
function openModal() { document.getElementById('modal-overlay').classList.remove('hidden'); }
function closeModal() { document.getElementById('modal-overlay').classList.add('hidden'); }

// ===== UTILS =====
function badgeEstado(nombre, id) {
  const clases = { 'Registrado': 'estado-1', 'En tránsito': 'estado-2', 'En sucursal de destino': 'estado-3', 'Entregado': 'estado-4', 'Devuelto': 'estado-5' };
  const cls = clases[nombre] || (id ? `estado-${id}` : 'estado-1');
  return `<span class="badge-estado ${cls}">${nombre || '-'}</span>`;
}

function formatDate(str) {
  if (!str) return '-';
  return new Date(str).toLocaleString('es-BO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

let toastTimer;
function showToast(msg, isError = false) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.style.background = isError ? '#c81e1e' : '#111827';
  t.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add('hidden'), 3000);
}

// ===== INIT =====
if (token && currentUser) {
  initApp();
} else {
  showPage('login');
}
