# Gesvent — Sistema de Gestión de Eventos

Aplicación móvil para la gestión integral de eventos sociales e institucionales. Construida con React Native (Expo) en el frontend y Node.js + Express + MySQL en el backend, todo orquestado con Docker Compose.

---

## Tabla de Contenidos

1. [Requisitos previos](#1-requisitos-previos)
2. [Estructura del proyecto](#2-estructura-del-proyecto)
3. [Configuración del entorno](#3-configuración-del-entorno)
4. [Levantar el backend (Docker)](#4-levantar-el-backend-docker)
5. [Levantar el frontend (Expo)](#5-levantar-el-frontend-expo)
6. [Usuarios de prueba (seeds)](#6-usuarios-de-prueba-seeds)
7. [Roles y permisos](#7-roles-y-permisos)
8. [Módulos de la aplicación](#8-módulos-de-la-aplicación)
9. [API — Referencia de endpoints](#9-api--referencia-de-endpoints)
10. [Base de datos](#10-base-de-datos)
11. [Servicios de desarrollo](#11-servicios-de-desarrollo)
12. [Comandos útiles](#12-comandos-útiles)
13. [Solución de problemas](#13-solución-de-problemas)

---

## 1. Requisitos previos

Asegúrate de tener instalado lo siguiente antes de comenzar:

| Herramienta | Versión mínima | Verificar |
|---|---|---|
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) | 24.x | `docker --version` |
| [Docker Compose](https://docs.docker.com/compose/) | 2.x (incluido en Docker Desktop) | `docker compose version` |
| [Node.js](https://nodejs.org/) | 18.x | `node --version` |
| [npm](https://www.npmjs.com/) | 9.x | `npm --version` |

**Para correr en dispositivo físico o simulador:**
- iOS: macOS con Xcode instalado, o app [Expo Go](https://apps.apple.com/app/expo-go/id982107779)
- Android: Android Studio con emulador, o app [Expo Go](https://play.google.com/store/apps/details?id=host.exp.exponent)

---

## 2. Estructura del proyecto

```
Gesvent/
├── docker-compose.yml          # Orquestación de servicios
├── database/
│   └── init.sql                # Schema inicial de MySQL (se ejecuta automáticamente)
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   ├── .env                    # Variables de entorno del backend
│   └── src/
│       ├── app.js              # Punto de entrada Express
│       ├── config/             # Configuración de base de datos
│       ├── middleware/         # Auth JWT, manejo de errores
│       ├── modules/            # Módulos por funcionalidad (eventos, tareas, etc.)
│       ├── routes/             # Enrutador principal API v1
│       ├── seeds/              # Datos iniciales (admin + usuarios demo)
│       └── services/           # Servicios externos (correo)
└── frontend/
    ├── app.json
    ├── package.json
    ├── .env                    # Variables de entorno del frontend
    └── app/
        ├── _layout.jsx         # Layout raíz (carga de fuentes)
        ├── index.jsx           # Redirección inicial
        ├── (auth)/             # Pantallas de autenticación
        └── (app)/              # Pantallas principales (protegidas)
```

---

## 3. Configuración del entorno

### Backend — `backend/.env`

El archivo ya existe con valores por defecto para desarrollo. Si necesitas recrearlo:

```env
NODE_ENV=development
PORT=3000

# Base de datos (deben coincidir con docker-compose.yml)
DB_HOST=db
DB_PORT=3306
DB_NAME=gesvent
DB_USER=gesvent_user
DB_PASSWORD=gesvent_pass
DB_ROOT_PASSWORD=rootpassword

# JWT
JWT_SECRET=gesvent_dev_secret_change_in_prod
JWT_EXPIRES_IN=7d
```

> **Importante en producción:** Cambia `JWT_SECRET` por una cadena larga y aleatoria.

### Frontend — `frontend/.env`

```env
# iOS Simulator / navegador web
EXPO_PUBLIC_API_URL=http://localhost:3000/api/v1

# Android Emulator (descomentar si usas Android)
# EXPO_PUBLIC_API_URL=http://10.0.2.2:3000/api/v1

# Dispositivo físico en la misma red WiFi (usar IP de tu máquina)
# EXPO_PUBLIC_API_URL=http://192.168.x.x:3000/api/v1
```

> **Android Emulator:** No puede acceder a `localhost` del host. Usa `10.0.2.2` en su lugar.
>
> **Dispositivo físico:** Usa la IP local de tu computadora (puedes verla con `ipconfig` en Windows o `ifconfig` en macOS/Linux).

---

## 4. Levantar el backend (Docker)

Todos los servicios del backend (API, base de datos, correo) se levantan con un solo comando desde la **raíz del proyecto**.

### Primera vez

```bash
# Desde /Gesvent (raíz del proyecto)
docker compose up -d --build
```

Esto realiza automáticamente:
1. Construye la imagen del backend Node.js
2. Levanta MySQL 8.0 en `localhost:3306`
3. Ejecuta `database/init.sql` → crea todas las tablas
4. Levanta el servidor API en `localhost:3000` con nodemon (recarga automática)
5. Levanta Mailpit para pruebas de correo en `localhost:8025`
6. Ejecuta los seeds → crea el admin y usuarios demo

### Verificar que todo está corriendo

```bash
docker compose ps
```

Deberías ver tres servicios activos:

```
NAME              STATUS
gesvent_db        Up (healthy)
gesvent_backend   Up
gesvent_mail      Up
```

### Verificar la API

```bash
curl http://localhost:3000/health
# {"status":"ok"}

curl http://localhost:3000/api/v1
# {"api":"Gesvent API","version":"v1","status":"online"}
```

### Detener los servicios

```bash
docker compose down
```

### Detener y eliminar datos (reset completo)

```bash
docker compose down -v
# El flag -v elimina el volumen de MySQL
# El próximo arranque recrea todo desde cero (tablas + seeds)
```

### Ver logs del backend en tiempo real

```bash
docker logs gesvent_backend -f
```

---

## 5. Levantar el frontend (Expo)

```bash
cd frontend
npm install           # Solo necesario la primera vez
npx expo start
```

Esto abre el Metro Bundler con un código QR y las siguientes opciones:

| Tecla | Acción | Requisito |
|---|---|---|
| `i` | Abrir en iOS Simulator | macOS + Xcode |
| `a` | Abrir en Android Emulator | Android Studio |
| `w` | Abrir en navegador web | — |
| Escanear QR | Abrir en dispositivo físico | App Expo Go instalada |

### Limpiar caché si hay problemas de carga

```bash
npx expo start --clear
```

---

## 6. Usuarios de prueba (seeds)

Los siguientes usuarios se crean automáticamente al iniciar el backend. Son **idempotentes**: si el backend se reinicia, no se duplican.

| Nombre | Email | Contraseña | Rol |
|---|---|---|---|
| Administrador UABC | `admin@uabc.com` | `12345678` | `admin` |
| Carlos Mendoza | `coordinador@uabc.com` | `12345678` | `coordinator` |
| Ana García | `ana@uabc.com` | `12345678` | `organizer` |
| Luis Hernández | `luis@uabc.com` | `12345678` | `organizer` |

Las contraseñas se almacenan **hasheadas con bcrypt**. Los valores en texto plano solo existen aquí y en los archivos seed.

---

## 7. Roles y permisos

| Funcionalidad | Organizer | Coordinator | Admin |
|---|---|---|---|
| Crear cuenta propia | ✓ | ✓ | ✓ |
| Crear y gestionar eventos propios | ✓ | ✓ | ✓ |
| Tareas, invitados, proveedores, inventario, presupuesto | ✓ | ✓ | ✓ |
| Modo operativo de sus eventos | ✓ | ✓ | ✓ |
| Recuperar contraseña por correo | ✓ | ✓ | ✓ |
| Eliminar cuenta propia | ✓ | ✓ | ✓ |
| Ver lista de todos los usuarios | ✗ | ✗ | ✓ |
| Cambiar rol de otros usuarios | ✗ | ✗ | ✓ |

> Cada usuario solo puede ver y modificar **sus propios registros** (filtrado por `user_id` en el backend).

---

## 8. Módulos de la aplicación

### Autenticación

| Pantalla | Descripción |
|---|---|
| Iniciar sesión | Email + contraseña → devuelve JWT |
| Crear cuenta | Registro con nombre, email y contraseña (mínimo 8 caracteres). Rol por defecto: `organizer` |
| Olvidé mi contraseña | Envía un código de 6 dígitos al correo del usuario |
| Restablecer contraseña | Ingresa el código recibido y define la nueva contraseña |

### Pantallas principales

| Módulo | Descripción |
|---|---|
| **Dashboard** | Resumen del sistema: evento activo con porcentaje de confirmación, tareas pendientes, accesos rápidos a módulos y modo operativo |
| **Mi Cuenta** | Información del usuario, cerrar sesión y eliminar cuenta |
| **Eventos** | Crear, editar y eliminar eventos. Campos: título, descripción, fecha, hora, lugar, capacidad y estado (borrador / activo / completado / cancelado) |
| **Tareas** | Tareas por evento con título, descripción, responsable, fecha límite, prioridad (baja / media / alta) y estado (pendiente / en progreso / completada) |
| **Invitados** | Lista de invitados por evento. Confirmar, rechazar o editar asistencia. Resumen de totales por estado |
| **Proveedores** | Proveedores de servicios con tipo de servicio, contacto, teléfono, email, estado de contrato y pagos |
| **Inventario** | Artículos y equipo con cantidad, unidad y estado (disponible / en uso / mantenimiento) |
| **Presupuesto** | Ingresos y egresos por evento con categoría, monto, estado y fecha. Resumen de balance |
| **Modo Operativo** | Vista en tiempo real del evento activo: estadísticas de tareas, invitados y presupuesto. Registro y gestión de incidencias con nivel de severidad |
| **Notificaciones** | Centro de notificaciones del usuario con marcado de leídas |
| **Admin — Usuarios** | (Solo admin) Ver todos los usuarios y cambiar su rol |

### Barra de navegación inferior

| Tab | Destino |
|---|---|
| Inicio | Dashboard |
| Eventos | Lista de eventos |
| Invitados | Lista de invitados |
| Proveedores | Lista de proveedores |
| Más | Módulos secundarios (tareas, inventario, presupuesto, operativo, notificaciones) |

---

## 9. API — Referencia de endpoints

**Base URL:** `http://localhost:3000/api/v1`

Todos los endpoints (excepto `/health` y `/auth/*`) requieren el header:
```
Authorization: Bearer <token_jwt>
```

### Auth

| Método | Endpoint | Body | Descripción |
|---|---|---|---|
| POST | `/auth/register` | `name, email, password` | Registrar nuevo usuario |
| POST | `/auth/login` | `email, password` | Iniciar sesión → devuelve `{ user, token }` |
| POST | `/auth/forgot-password` | `email` | Enviar código de recuperación al correo |
| POST | `/auth/reset-password` | `token, newPassword` | Cambiar contraseña con el código recibido |

### Usuarios

| Método | Endpoint | Descripción | Rol |
|---|---|---|---|
| DELETE | `/users/me` | Eliminar cuenta propia | Cualquiera |
| GET | `/users` | Listar todos los usuarios | Admin |
| PATCH | `/users/:id/role` | `{ role }` — Cambiar rol | Admin |

### Eventos

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/events` | Listar eventos del usuario |
| POST | `/events` | Crear evento |
| GET | `/events/:id` | Obtener evento por ID |
| PUT | `/events/:id` | Actualizar evento |
| DELETE | `/events/:id` | Eliminar evento |

### Tareas

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/tasks?event_id=&status=` | Listar tareas (filtros opcionales) |
| POST | `/tasks` | Crear tarea |
| GET | `/tasks/:id` | Obtener tarea |
| PUT | `/tasks/:id` | Actualizar tarea |
| PATCH | `/tasks/:id/status` | Cambiar solo el estado |
| DELETE | `/tasks/:id` | Eliminar tarea |

### Invitados

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/guests?event_id=&status=` | Listar invitados + resumen de estados |
| POST | `/guests` | Agregar invitado |
| GET | `/guests/:id` | Obtener invitado |
| PUT | `/guests/:id` | Actualizar invitado |
| PATCH | `/guests/:id/status` | Cambiar estado de confirmación |
| DELETE | `/guests/:id` | Eliminar invitado |

### Proveedores

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/providers?event_id=` | Listar proveedores |
| POST | `/providers` | Agregar proveedor |
| GET | `/providers/:id` | Obtener proveedor |
| PUT | `/providers/:id` | Actualizar proveedor |
| DELETE | `/providers/:id` | Eliminar proveedor |

### Inventario

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/inventory?status=` | Listar artículos |
| POST | `/inventory` | Crear artículo |
| GET | `/inventory/:id` | Obtener artículo |
| PUT | `/inventory/:id` | Actualizar artículo |
| DELETE | `/inventory/:id` | Eliminar artículo |

### Presupuesto

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/budget?event_id=&type=` | Listar registros + resumen (ingresos, egresos, balance) |
| POST | `/budget` | Crear registro |
| GET | `/budget/:id` | Obtener registro |
| PUT | `/budget/:id` | Actualizar registro |
| DELETE | `/budget/:id` | Eliminar registro |

### Modo Operativo

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/operative/:event_id` | Resumen operativo del evento (estadísticas + incidencias) |
| POST | `/operative/:event_id/incidents` | Crear incidencia |
| PATCH | `/operative/incidents/:id` | Actualizar estado de incidencia |
| DELETE | `/operative/incidents/:id` | Eliminar incidencia |

### Notificaciones

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/notifications` | Listar notificaciones del usuario |
| PATCH | `/notifications/:id/read` | Marcar como leída |
| PATCH | `/notifications/read-all` | Marcar todas como leídas |
| DELETE | `/notifications/:id` | Eliminar notificación |

### Health

| Método | Endpoint | Descripción | Auth |
|---|---|---|---|
| GET | `/health` | Estado del servidor | No |

---

## 10. Base de datos

### Tablas del schema

| Tabla | Descripción |
|---|---|
| `users` | Cuentas de usuario con rol |
| `password_reset_tokens` | Tokens de recuperación de contraseña |
| `events` | Eventos creados por cada usuario |
| `tasks` | Tareas asociadas a eventos |
| `guests` | Invitados por evento con estado de confirmación (pending / confirmed / rejected) |
| `providers` | Proveedores con contrato (pending / signed / cancelled) y pago (pending / partial / paid) |
| `inventory` | Artículos con cantidad, unidad y estado |
| `event_inventory` | Asignación de artículos de inventario a eventos |
| `budget` | Registros de ingresos y egresos por evento |
| `incidents` | Incidencias operativas con severidad (low / medium / high / critical) |
| `notifications` | Notificaciones por usuario |
| `push_tokens` | Tokens de push notifications móviles |

### Acceso directo a MySQL

```bash
docker exec -it gesvent_db mysql -ugesvent_user -pgesvent_pass gesvent
```

Consultas útiles:

```sql
-- Ver todos los usuarios
SELECT id, name, email, role FROM users;

-- Ver eventos
SELECT id, title, status, event_date FROM events;

-- Ver invitados de un evento
SELECT name, email, status FROM guests WHERE event_id = 1;
```

### Conexión con cliente externo (TablePlus, DBeaver, etc.)

| Parámetro | Valor |
|---|---|
| Host | `localhost` |
| Puerto | `3306` |
| Base de datos | `gesvent` |
| Usuario | `gesvent_user` |
| Contraseña | `gesvent_pass` |

---

## 11. Servicios de desarrollo

### API Backend

- **URL:** `http://localhost:3000`
- **Health:** `http://localhost:3000/health`
- **Recarga automática:** nodemon detecta cambios en `backend/src/` sin necesidad de reiniciar Docker

### Mailpit — Bandeja de correo de prueba

Mailpit intercepta todos los correos que envía el backend sin enviarlos realmente a internet. Útil para probar el flujo de recuperación de contraseña.

- **Web UI:** `http://localhost:8025`
- **SMTP:** `localhost:1025`

**Flujo de prueba para recuperar contraseña:**
1. En la app, toca "¿Olvidaste tu contraseña?" e ingresa el email de un usuario seed
2. Abre `http://localhost:8025` en tu navegador
3. Aparecerá el correo con el código de 6 dígitos
4. Ingresa el código en la app junto con la nueva contraseña

---

## 12. Comandos útiles

### Docker

```bash
# Estado de los contenedores
docker compose ps

# Logs del backend en tiempo real
docker logs gesvent_backend -f

# Logs de la base de datos
docker logs gesvent_db -f

# Reiniciar solo el backend
docker compose restart backend

# Reconstruir el backend (necesario si cambiaste package.json)
docker compose up -d --build backend

# Terminal dentro del contenedor backend
docker exec -it gesvent_backend sh

# Detener todo
docker compose down

# Reset completo (borra la base de datos)
docker compose down -v && docker compose up -d --build
```

### Frontend

```bash
cd frontend

# Instalar dependencias
npm install

# Iniciar Metro Bundler
npx expo start

# Con caché limpio
npx expo start --clear

# Directo a iOS Simulator
npx expo start --ios

# Directo a Android Emulator
npx expo start --android
```

### Base de datos

```bash
# Acceder a MySQL
docker exec -it gesvent_db mysql -ugesvent_user -pgesvent_pass gesvent

# Verificar tablas creadas
SHOW TABLES;

# Ver usuarios registrados
SELECT id, name, email, role FROM users ORDER BY id;

# Contar registros por módulo
SELECT 'events' AS modulo, COUNT(*) AS total FROM events
UNION SELECT 'guests', COUNT(*) FROM guests
UNION SELECT 'tasks', COUNT(*) FROM tasks;
```

---

## 13. Solución de problemas

### El backend no arranca o dice "DB connection failed"

MySQL tarda unos segundos en estar listo. El backend tiene un healthcheck pero si arranca antes de que la DB esté disponible, nodemon lo reiniciará automáticamente. Espera 15-30 segundos.

```bash
docker logs gesvent_db --tail=20
# Busca la línea: "ready for connections"
```

### Error: `Cannot find module 'X'` en el backend

Un paquete npm no está en la imagen de Docker. Reconstruye:

```bash
docker compose up -d --build backend
```

### El frontend no conecta con la API (Network Error)

1. Verifica que el backend está corriendo: `docker compose ps`
2. Revisa `frontend/.env` → `EXPO_PUBLIC_API_URL`
3. **Android Emulator:** usa `http://10.0.2.2:3000/api/v1`
4. **Dispositivo físico:** usa la IP de tu máquina (`http://192.168.x.x:3000/api/v1`)
5. Asegúrate de que el dispositivo y la computadora estén en la **misma red WiFi**

### La app muestra pantalla en blanco al iniciar

```bash
npx expo start --clear    # Limpia el caché de Metro Bundler
```

### Error 422 al guardar un formulario

Revisa que:
- Los campos de email tengan formato válido (`usuario@dominio.com`)
- Los campos de teléfono tengan entre 7 y 20 dígitos
- Los montos sean números válidos mayores a 0
- Los campos obligatorios (marcados con `*`) no estén vacíos

### Reset completo del entorno de desarrollo

```bash
# 1. Detener y borrar todo (incluyendo base de datos)
docker compose down -v

# 2. Limpiar caché de imágenes Docker (opcional)
docker system prune -f

# 3. Reconstruir e iniciar
docker compose up -d --build

# 4. Reinstalar dependencias del frontend
cd frontend
rm -rf node_modules
npm install
npx expo start --clear
```

---

## Stack tecnológico

| Capa | Tecnología | Versión |
|---|---|---|
| Mobile App | React Native + Expo | SDK 51 |
| Navegación | Expo Router (file-based) | ~3.5 |
| HTTP Client | Axios | ^1.7 |
| Almacenamiento seguro | Expo SecureStore | ~13.0 |
| Tipografía | Plus Jakarta Sans | — |
| Iconos | Expo Vector Icons (Ionicons) | — |
| Pickers | @react-native-community/datetimepicker | 8.0.1 |
| Backend | Node.js + Express | 20 / ^4.19 |
| Validación | express-validator | ^7.1 |
| Auth | jsonwebtoken + bcryptjs | ^9.0 / ^2.4 |
| Base de datos | MySQL | 8.0 |
| Driver DB | mysql2 | ^3.9 |
| Correo | Nodemailer + Mailpit (dev) | ^6.9 |
| Contenedores | Docker + Docker Compose | — |
