const db = require('../../config/database');

async function initializeDatabase() {
  await db.asyncExec(`
    CREATE TABLE IF NOT EXISTS sucursales (
      id_sucursal INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      ciudad TEXT NOT NULL,
      direccion TEXT NOT NULL,
      telefono TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS estados (
      id_estado INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      descripcion TEXT
    );

    CREATE TABLE IF NOT EXISTS usuarios (
      id_usuario INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      rol TEXT NOT NULL CHECK(rol IN ('admin','empleado')),
      id_sucursal INTEGER,
      activo INTEGER DEFAULT 1,
      fecha_creacion TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (id_sucursal) REFERENCES sucursales(id_sucursal)
    );

    CREATE TABLE IF NOT EXISTS envios (
      id_envio INTEGER PRIMARY KEY AUTOINCREMENT,
      codigo_rastreo TEXT UNIQUE NOT NULL,
      remitente_nombre TEXT NOT NULL,
      remitente_telefono TEXT NOT NULL,
      remitente_direccion TEXT NOT NULL,
      destinatario_nombre TEXT NOT NULL,
      destinatario_telefono TEXT NOT NULL,
      destinatario_direccion TEXT NOT NULL,
      peso REAL NOT NULL,
      tipo_servicio TEXT NOT NULL CHECK(tipo_servicio IN ('estandar','express','certificado')),
      id_sucursal_origen INTEGER NOT NULL,
      id_sucursal_destino INTEGER NOT NULL,
      id_estado INTEGER NOT NULL DEFAULT 1,
      fecha_registro TEXT DEFAULT (datetime('now')),
      fecha_estimada_entrega TEXT,
      observaciones TEXT,
      id_usuario_registro INTEGER,
      FOREIGN KEY (id_sucursal_origen) REFERENCES sucursales(id_sucursal),
      FOREIGN KEY (id_sucursal_destino) REFERENCES sucursales(id_sucursal),
      FOREIGN KEY (id_estado) REFERENCES estados(id_estado),
      FOREIGN KEY (id_usuario_registro) REFERENCES usuarios(id_usuario)
    );

    CREATE TABLE IF NOT EXISTS historial_estados (
      id_historial INTEGER PRIMARY KEY AUTOINCREMENT,
      id_envio INTEGER NOT NULL,
      id_estado INTEGER NOT NULL,
      fecha_hora TEXT DEFAULT (datetime('now')),
      observacion TEXT,
      id_usuario INTEGER,
      FOREIGN KEY (id_envio) REFERENCES envios(id_envio),
      FOREIGN KEY (id_estado) REFERENCES estados(id_estado),
      FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
    );
  `);
}

module.exports = { initializeDatabase };
