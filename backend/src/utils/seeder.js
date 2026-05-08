const db = require('../../config/database');
const bcrypt = require('bcryptjs');

async function seed() {
  const row = await db.asyncGet('SELECT COUNT(*) as c FROM sucursales');
  if (row.c > 0) { console.log('Seed omitido: ya hay datos.'); return; }

  const sucursales = [
    ['Sucursal Central La Paz', 'La Paz', 'Av. Mariscal Santa Cruz 1234', '2-2201234'],
    ['Sucursal Cochabamba', 'Cochabamba', 'Av. Heroínas 456', '4-4501234'],
    ['Sucursal Santa Cruz', 'Santa Cruz', 'Av. Cañoto 789', '3-3301234'],
    ['Sucursal Oruro', 'Oruro', 'Calle Bolívar 321', '2-5251234'],
    ['Sucursal Potosí', 'Potosí', 'Calle Matos 654', '2-6221234'],
    ['Sucursal Tarija', 'Tarija', 'Av. Las Américas 987', '4-6641234'],
    ['Sucursal Sucre', 'Sucre', 'Calle Arenales 147', '4-6451234'],
    ['Sucursal Trinidad', 'Trinidad', 'Av. 6 de Agosto 258', '3-4621234'],
    ['Sucursal Cobija', 'Cobija', 'Av. Internacional 369', '3-8421234'],
  ];
  for (const s of sucursales) {
    await db.asyncRun('INSERT INTO sucursales (nombre, ciudad, direccion, telefono) VALUES (?,?,?,?)', s);
  }

  const estados = [
    ['Registrado', 'El envío ha sido registrado en el sistema'],
    ['En tránsito', 'El envío está en camino hacia su destino'],
    ['En sucursal de destino', 'El envío llegó a la sucursal de destino'],
    ['Entregado', 'El envío fue entregado al destinatario'],
    ['Devuelto', 'El envío fue devuelto al remitente'],
  ];
  for (const e of estados) {
    await db.asyncRun('INSERT INTO estados (nombre, descripcion) VALUES (?,?)', e);
  }

  const adminHash = bcrypt.hashSync('admin123', 10);
  const empHash = bcrypt.hashSync('empleado123', 10);
  await db.asyncRun('INSERT INTO usuarios (nombre, email, password_hash, rol, id_sucursal) VALUES (?,?,?,?,?)', ['Administrador General', 'admin@ecobol.bo', adminHash, 'admin', 1]);
  await db.asyncRun('INSERT INTO usuarios (nombre, email, password_hash, rol, id_sucursal) VALUES (?,?,?,?,?)', ['Juan Pérez', 'juan.perez@ecobol.bo', empHash, 'empleado', 1]);
  await db.asyncRun('INSERT INTO usuarios (nombre, email, password_hash, rol, id_sucursal) VALUES (?,?,?,?,?)', ['María López', 'maria.lopez@ecobol.bo', empHash, 'empleado', 2]);
  await db.asyncRun('INSERT INTO usuarios (nombre, email, password_hash, rol, id_sucursal) VALUES (?,?,?,?,?)', ['Carlos Mamani', 'carlos.mamani@ecobol.bo', empHash, 'empleado', 3]);

  const envios = [
    ['ECO-2024-000001', 'Ana Flores', '71234567', 'Calle 1, La Paz', 'Pedro Quispe', '76543210', 'Av. Principal, Cochabamba', 1.5, 'estandar', 1, 2, 3],
    ['ECO-2024-000002', 'Luis Torrez', '72345678', 'Av. 2, Santa Cruz', 'Rosa Chávez', '77654321', 'Calle Norte, Sucre', 3.2, 'express', 3, 7, 4],
    ['ECO-2024-000003', 'Carmen Vega', '73456789', 'Zona Sur, La Paz', 'Mario Condori', '78765432', 'Barrio Nuevo, Oruro', 0.8, 'certificado', 1, 4, 2],
    ['ECO-2024-000004', 'Roberto Salinas', '74567890', 'Av. Central, Tarija', 'Elena Poma', '79876543', 'Calle 5, Potosí', 5.0, 'estandar', 6, 5, 1],
    ['ECO-2024-000005', 'Sofía Mendoza', '75678901', 'Zona Norte, Cobija', 'Diego Huanca', '70987654', 'Av. Beni, Trinidad', 2.1, 'express', 9, 8, 2],
  ];

  for (let i = 0; i < envios.length; i++) {
    const e = envios[i];
    const r = await db.asyncRun(`
      INSERT INTO envios (codigo_rastreo, remitente_nombre, remitente_telefono, remitente_direccion,
        destinatario_nombre, destinatario_telefono, destinatario_direccion,
        peso, tipo_servicio, id_sucursal_origen, id_sucursal_destino, id_estado,
        fecha_estimada_entrega, id_usuario_registro)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,date('now','+7 days'),2)
    `, e);
    const id = r.lastID;
    await db.asyncRun('INSERT INTO historial_estados (id_envio, id_estado, observacion, id_usuario) VALUES (?,1,?,2)', [id, 'Envío registrado en el sistema']);
    if (e[11] >= 2) await db.asyncRun('INSERT INTO historial_estados (id_envio, id_estado, observacion, id_usuario) VALUES (?,2,?,2)', [id, 'Envío en camino']);
    if (e[11] >= 3) await db.asyncRun('INSERT INTO historial_estados (id_envio, id_estado, observacion, id_usuario) VALUES (?,3,?,3)', [id, 'Llegó a sucursal de destino']);
    if (e[11] >= 4) await db.asyncRun('INSERT INTO historial_estados (id_envio, id_estado, observacion, id_usuario) VALUES (?,4,?,3)', [id, 'Entregado al destinatario']);
  }

  console.log('✅ Seed completado.');
}

module.exports = { seed };
