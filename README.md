# ECOBOL - Sistema de Gestión de Envíos Postales

Sistema web para la gestión y rastreo de envíos postales de ECOBOL (Empresa de Correos de Bolivia).

## Tecnologías

- **Backend:** Node.js + Express
- **Base de datos:** SQLite (archivo local, sin instalación)
- **Frontend:** HTML + CSS + JavaScript puro
- **Autenticación:** JWT

## Instalación y Ejecución

### Requisitos
- Node.js v18 o superior
- npm

### Pasos

```bash
# 1. Ir a la carpeta del backend
cd backend

# 2. Instalar dependencias
npm install

# 3. Iniciar el servidor (incluye seed automático)
npm start
```

### Acceder al sistema

Abrir el navegador en: **http://localhost:3000**

### Credenciales de prueba

| Usuario | Email | Contraseña | Rol |
|---------|-------|------------|-----|
| Administrador | admin@ecobol.bo | admin123 | Administrador |
| Juan Pérez | juan.perez@ecobol.bo | empleado123 | Empleado |
| María López | maria.lopez@ecobol.bo | empleado123 | Empleado |

## Funcionalidades

### Pantallas disponibles (9 pantallas)
1. **Login** - Autenticación con email y contraseña
2. **Rastreo Público** - Consulta de estado sin iniciar sesión
3. **Dashboard** - Estadísticas en tiempo real, gráficos por estado y sucursal
4. **Gestión de Envíos** - Listado con filtros, paginación y acciones
5. **Nuevo Envío** - Formulario de registro con validaciones
6. **Rastreo Interno** - Búsqueda por código (empleados)
7. **Gestión de Usuarios** - CRUD de usuarios (solo admin)
8. **Sucursales** - Vista de las 9 sucursales nacionales
9. **Reportes** - Filtros por fecha/sucursal, exportación CSV

### API REST (12 endpoints)

| Método | Endpoint | Descripción | Acceso |
|--------|----------|-------------|--------|
| POST | /api/auth/login | Iniciar sesión | Público |
| GET | /api/auth/perfil | Perfil del usuario | Autenticado |
| GET | /api/envios/rastrear/:codigo | Rastrear envío | Público |
| GET | /api/envios | Listar envíos | Autenticado |
| GET | /api/envios/:id | Detalle de envío | Autenticado |
| POST | /api/envios | Registrar envío | Autenticado |
| PUT | /api/envios/:id/estado | Actualizar estado | Autenticado |
| DELETE | /api/envios/:id | Eliminar envío | Admin |
| GET | /api/sucursales | Listar sucursales | Público |
| GET | /api/usuarios | Listar usuarios | Admin |
| POST | /api/usuarios | Crear usuario | Admin |
| GET | /api/dashboard/stats | Estadísticas | Autenticado |
| GET | /api/dashboard/reporte | Reporte exportable | Autenticado |

## Estructura de Base de Datos

5 tablas relacionadas:
- `sucursales` - 9 sucursales nacionales
- `estados` - Estados del ciclo de vida del envío
- `usuarios` - Empleados y administradores
- `envios` - Registro principal de envíos
- `historial_estados` - Trazabilidad completa de cambios

## Roles y Permisos

- **Administrador:** Acceso total (CRUD usuarios, eliminar envíos, reportes)
- **Empleado:** Registrar envíos, actualizar estados, rastrear

---
*Universidad Privada Franz Tamayo | Ingeniería de Software II*
