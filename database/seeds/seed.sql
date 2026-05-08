-- ============================================================
-- ECOBOL - Script de datos de prueba (seed)
-- ============================================================

-- Sucursales
INSERT INTO sucursales (nombre, ciudad, direccion, telefono) VALUES
  ('Sucursal Central La Paz',  'La Paz',       'Av. Mariscal Santa Cruz 1234', '2-2201234'),
  ('Sucursal Cochabamba',      'Cochabamba',   'Av. Heroínas 456',             '4-4501234'),
  ('Sucursal Santa Cruz',      'Santa Cruz',   'Av. Cañoto 789',               '3-3301234'),
  ('Sucursal Oruro',           'Oruro',        'Calle Bolívar 321',            '2-5251234'),
  ('Sucursal Potosí',          'Potosí',       'Calle Matos 654',              '2-6221234'),
  ('Sucursal Tarija',          'Tarija',       'Av. Las Américas 987',         '4-6641234'),
  ('Sucursal Sucre',           'Sucre',        'Calle Arenales 147',           '4-6451234'),
  ('Sucursal Trinidad',        'Trinidad',     'Av. 6 de Agosto 258',          '3-4621234'),
  ('Sucursal Cobija',          'Cobija',       'Av. Internacional 369',        '3-8421234');

-- Estados del ciclo de vida
INSERT INTO estados (nombre, descripcion) VALUES
  ('Registrado',              'El envío ha sido registrado en el sistema'),
  ('En tránsito',             'El envío está en camino hacia su destino'),
  ('En sucursal de destino',  'El envío llegó a la sucursal de destino'),
  ('Entregado',               'El envío fue entregado al destinatario'),
  ('Devuelto',                'El envío fue devuelto al remitente');

-- Usuarios (contraseñas hasheadas con bcrypt, factor 10)
-- admin123   -> $2a$10$...
-- empleado123 -> $2a$10$...
INSERT INTO usuarios (nombre, email, password_hash, rol, id_sucursal) VALUES
  ('Administrador General', 'admin@ecobol.bo',        '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'admin',    1),
  ('Juan Pérez',            'juan.perez@ecobol.bo',   '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'empleado', 1),
  ('María López',           'maria.lopez@ecobol.bo',  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'empleado', 2),
  ('Carlos Mamani',         'carlos.mamani@ecobol.bo','$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'empleado', 3);

-- Envíos de prueba
INSERT INTO envios (codigo_rastreo, remitente_nombre, remitente_telefono, remitente_direccion,
  destinatario_nombre, destinatario_telefono, destinatario_direccion,
  peso, tipo_servicio, id_sucursal_origen, id_sucursal_destino, id_estado,
  fecha_estimada_entrega, id_usuario_registro) VALUES
  ('ECO-2024-000001','Ana Flores',     '71234567','Calle 1, La Paz',       'Pedro Quispe', '76543210','Av. Principal, Cochabamba',1.5,'estandar',   1,2,3, date('now','+7 days'),  2),
  ('ECO-2024-000002','Luis Torrez',    '72345678','Av. 2, Santa Cruz',     'Rosa Chávez',  '77654321','Calle Norte, Sucre',       3.2,'express',    3,7,4, date('now','+3 days'),  2),
  ('ECO-2024-000003','Carmen Vega',    '73456789','Zona Sur, La Paz',      'Mario Condori','78765432','Barrio Nuevo, Oruro',      0.8,'certificado',1,4,2, date('now','+10 days'), 2),
  ('ECO-2024-000004','Roberto Salinas','74567890','Av. Central, Tarija',   'Elena Poma',   '79876543','Calle 5, Potosí',          5.0,'estandar',   6,5,1, date('now','+7 days'),  2),
  ('ECO-2024-000005','Sofía Mendoza',  '75678901','Zona Norte, Cobija',    'Diego Huanca', '70987654','Av. Beni, Trinidad',       2.1,'express',    9,8,2, date('now','+3 days'),  2);

-- Historial de estados
INSERT INTO historial_estados (id_envio, id_estado, observacion, id_usuario) VALUES
  (1, 1, 'Envío registrado en el sistema', 2),
  (1, 2, 'Envío en camino',                2),
  (1, 3, 'Llegó a sucursal de destino',    3),
  (2, 1, 'Envío registrado en el sistema', 2),
  (2, 2, 'Envío en camino',                2),
  (2, 3, 'Llegó a sucursal de destino',    3),
  (2, 4, 'Entregado al destinatario',      3),
  (3, 1, 'Envío registrado en el sistema', 2),
  (3, 2, 'Envío en camino',                2),
  (4, 1, 'Envío registrado en el sistema', 2),
  (5, 1, 'Envío registrado en el sistema', 2),
  (5, 2, 'Envío en camino',                2);
