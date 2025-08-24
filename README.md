# Gestor de Tareas — Node.js + PostgreSQL + React (+ Expo Web opcional)

Aplicación full-stack con autenticación **JWT**, roles (**admin/user**), CRUD de tareas con **adjuntos**, **comentarios** y **notificaciones** al cambiar estado.

---

## 🧱 Stack
- **Backend**: Node.js (Express), PostgreSQL (**pg**), JWT, Joi, Multer, CORS.
- **Frontend Web**: React + Vite (fetch nativo).
- **Mobile (opcional)**: Expo (probado en **Web** por compatibilidad).
- **DB**: PostgreSQL 13+.

---

## ✨ Funcionalidades
- Registro / Login con JWT y **roles** (`admin`, `user`).
- Tareas con **título**, **descripción**, **estado** (`pendiente`, `en_progreso`, `completada`), **fecha de vencimiento** y **archivo adjunto**.
- **Comentarios** por tarea y **notificaciones** automáticas al cambiar el estado.
- **Panel Admin**: ve todas las tareas; **User**: solo las propias.
- **Filtros** por estado y fecha.
- Descarga de adjuntos desde **`/uploads`**.

---

## ✅ Requisitos
- **Node.js** 18+ (probado con 22.x)
- **PostgreSQL** 13+
- (Opcional) **Postman** o **Thunder Client** para probar el API

---

## ⚙️ Instalación (paso a paso)
> Orden recomendado: **Base de datos → Backend → Frontend → (opcional) Mobile/Expo Web**.

### 1) Base de datos
1. Crea una base llamada **`gestion_tareas`**.
2. Ejecuta el script **`db.sql`** (en la **raíz** del repo).  
   Crea tablas/índices y un **admin de prueba**:
   - **email**: `admin@test.com`
   - **clave**: `Admin123`

**psql (opcional)**
```bash
# crear BD (si no existe)
createdb gestion_tareas

# ejecutar script
psql -d gestion_tareas -f ./db.sql
