# MiAuto al Día

Plataforma web SaaS para **talleres mecánicos** que transparenta la reparación de vehículos: el taller registra la orden de trabajo, informa el avance por etapas con fotografías y envía un presupuesto por ítems que el cliente aprueba o rechaza en línea, ítem por ítem.

Proyecto de Título — Ingeniería en Informática, Iplacex.

## Perfiles

| Perfil | Qué hace |
| --- | --- |
| **Taller** | Registra clientes, vehículos y órdenes de trabajo; actualiza el estado con fotos; crea y envía presupuestos. |
| **Cliente** | Recibe la invitación por correo, revisa el avance de su vehículo y aprueba o rechaza cada ítem del presupuesto. |

Cada taller ve solo su información y cada cliente solo la suya. Taller piloto: TCcars (La Florida).

## Stack

| Capa | Tecnología |
| --- | --- |
| Frontend | React + Vite + TypeScript, React Router, Tailwind CSS, shadcn/ui |
| Backend | NestJS (TypeScript), API REST, JWT |
| Base de datos | PostgreSQL en Neon + Prisma |
| Fotografías | UploadThing |
| Correo | Resend |
| Hosting | Vercel (frontend y backend en proyectos separados) |
| Pruebas | Pruebas unitarias y de integración, Apache JMeter (rendimiento, carga y estrés) |

## Estructura del repositorio

```
/
├── backend/    # API REST (NestJS)
└── frontend/   # Aplicación web (React + Vite)
```

## Requisitos

- Node.js 22.18 o superior (probado con 22.24.0); lo exige Prisma 7 y está declarado en `backend/package.json` (`engines`)
- npm 10 o superior (probado con 11.6.2)

## Cómo se inicializó el proyecto

Comandos ejecutados desde la raíz del repositorio para crear cada parte:

```bash
# Backend: NestJS (versión instalada: @nestjs/core 12.6.3)
npx @nestjs/cli new backend --package-manager npm --skip-git

# Frontend: React + TypeScript con Vite (versiones instaladas: Vite 8.4.2, React 19.3.1)
npm create vite@latest frontend -- --template react-ts
cd frontend
npm install
```

### Ajustes posteriores a la creación del backend

`nest new` (NestJS 12) agrega por defecto el módulo de telemetría `@nestjs/observe`. Se quitó porque el proyecto no lo usa:

```bash
cd backend
npm uninstall @nestjs/observe
```

y se dejaron `src/app.module.ts` y `src/main.ts` sin `ObserveModule` ni `ObserveInstrument`.

También trae `@nestjs/mau`, la plataforma de despliegue de NestJS, que no se usa porque el backend se despliega en Vercel. Se quitó junto con el script `"deploy": "nest deploy"` de `package.json`:

```bash
cd backend
npm uninstall @nestjs/mau
```

Herramientas que traen por defecto NestJS 12 y create-vite 9, y que se mantienen:

- **Vitest** para las pruebas del backend (`npm test`, `npm run test:e2e`).
- **oxlint** como linter en backend y frontend (`npm run lint`). En ambos `.oxlintrc.json` se activaron las reglas `"typescript/no-explicit-any": "error"`, que prohíbe el tipo `any`, y `"no-console": "error"`, que prohíbe `console.log` (los registros del backend se hacen con el `Logger` de NestJS).

### Validación de datos (backend)

Para validar los datos de entrada con DTO (clases que describen los datos que acepta cada endpoint):

```bash
cd backend
npm install class-validator class-transformer
```

Versiones instaladas: class-validator 0.15.1 y class-transformer 0.5.1.

- **class-validator:** decoradores de validación sobre los campos del DTO (`@IsInt()`, `@Min(0)`, `@IsEmail()`, etc.).
- **class-transformer:** convierte el JSON recibido en una instancia del DTO y transforma tipos (por ejemplo, texto a número).
- NestJS los usa juntos a través de `ValidationPipe`.

### Configuración por variables de entorno (backend)

```bash
cd backend
npm install @nestjs/config
```

Versión instalada: @nestjs/config 12.1.1. Lee la configuración del backend desde un archivo `.env`.

El archivo `backend/.env.example` es la plantilla con todas las variables (sin valores secretos). Para trabajar en local se copia como `backend/.env`, que no se sube al repositorio:

```bash
cd backend
cp .env.example .env
```

| Variable | Obligatoria | Descripción |
| --- | --- | --- |
| `PORT` | No | Puerto HTTP del servidor (por defecto 3000) |
| `NODE_ENV` | Sí | `development`, `test` o `production` |
| `FRONTEND_URL` | Sí | Dirección del frontend autorizada para llamar a la API (en local, `http://localhost:5173`) |
| `DATABASE_URL` | Sí | Dirección de Neon **con** `-pooler`: la usa el backend para sus consultas |
| `DIRECT_URL` | Para migrar | La misma dirección **sin** `-pooler`: la usa Prisma para crear y modificar tablas |
| `SEED_PASSWORD` | Para el seed | Contraseña de los usuarios de demostración que crea el seed |
| `JWT_SECRET` | Sí | Clave con que se firman las sesiones: 32 caracteres o más y distinta en cada entorno. Se genera con `openssl rand -hex 32` |
| `RESEND_API_KEY` | Sí | Clave de [Resend](https://resend.com), el servicio que envía los correos |
| `MAIL_FROM` | Sí | Remitente de los correos. Sin dominio propio: `onboarding@resend.dev`, que solo envía al correo de la cuenta de Resend |

Si falta una variable obligatoria o no es válida, el backend no arranca e indica cuál es.

Las pruebas e2e no usan `.env`: sus valores están fijos en `backend/vitest.config.e2e.ts`.

### Sesiones y correos (backend)

```bash
cd backend
npm install @nestjs/jwt resend
```

Versiones instaladas: @nestjs/jwt 12.0.6 y resend 6.51.2.

- **@nestjs/jwt:** crea y revisa los tokens de sesión.
- **resend:** envía los correos de invitación y de recuperación de contraseña.

### Base de datos con Prisma (backend)

Comandos ejecutados dentro de `backend/`. Las versiones de Prisma se fijan exactas (`--save-exact`) para que todas las piezas usen la misma versión.

```bash
# 1. Paquetes que usa la aplicación
#    @prisma/client y @prisma/adapter-pg: cliente de Prisma y su conexión a PostgreSQL
#    pg: driver de PostgreSQL · dotenv: lee el .env · bcryptjs: cifra contraseñas
npm install --save-exact @prisma/client@7.10.1 @prisma/adapter-pg@7.10.1 pg dotenv bcryptjs
```

```bash
# 2. Herramientas de desarrollo
#    prisma: la CLI (migraciones, generate, seed) · tsx: ejecuta el seed en TypeScript
#    @types/pg: tipos de TypeScript del driver
npm install --save-exact -D prisma@7.10.1 tsx @types/pg
```

Versiones instaladas: Prisma 7.10.1, pg 8.23.1, dotenv 18.0.10, bcryptjs 3.0.3, tsx 4.23.16.

No se usó `npx prisma init`, porque además de la configuración crea archivos que el proyecto no necesita. Estos archivos se crearon a mano:

| Archivo | Para qué |
| --- | --- |
| `prisma7.config.ts` | Configuración de Prisma 7: carga el `.env`, indica el esquema, la carpeta de migraciones, el comando del seed y que la CLI se conecta por `DIRECT_URL` |
| `prisma/schema.prisma` | Esquema de la base de datos; el cliente se genera en `src/generated/prisma` |
| `prisma/seed-datos.json` | Datos iniciales: estados, regiones y comunas de Chile, marcas y modelos, taller TCcars y usuarios de demostración (sin contraseñas) |
| `prisma/seed/seed-password.ts` | Lee `SEED_PASSWORD` del entorno; el seed se detiene si falta o está vacía |
| `prisma/seed/seed-data.ts` | Tipos TypeScript del archivo `seed-datos.json` |
| `prisma/seed.ts` | Punto de entrada del seed: lee la contraseña, calcula el hash y llama a `runSeed` |
| `prisma/seed/run-seed.ts` | Carga los datos iniciales en una sola transacción; si un registro ya existe no lo modifica, así se puede repetir |
| `src/prisma/prisma.service.ts` y `prisma.module.ts` | Conexión del backend a la base: `PrismaService` (cliente de Prisma con el adaptador `PrismaPg` y `DATABASE_URL`) en un módulo global que cualquier módulo puede usar. La conexión se abre con la primera consulta |

Otros cambios:

- `package.json`: script `"postinstall": "prisma generate"`, para que `npm install` genere el cliente de Prisma, y `"engines": { "node": ">=22.18" }`.
- `.gitignore`: se ignora `backend/src/generated/`, porque es código generado.
- `.oxlintrc.json`: `ignorePatterns` excluye `src/generated/**` del linter.

Comprobar que la configuración es válida:

```bash
# 3. Revisa el esquema y la configuración
npx prisma validate

# 4. Genera el cliente tipado en src/generated/prisma
npx prisma generate
```

#### Esquema de las 17 tablas y migración inicial

El esquema (`prisma/schema.prisma`) tiene los 17 modelos y 8 enums del diccionario de datos: los modelos se escriben en inglés y se guardan en la base con los nombres en español (`@@map` y `@map`).

```bash
# 5. Ordena y revisa el esquema
npx prisma format
npx prisma validate

# 6. Escribe el SQL de la migración inicial SIN aplicarlo en la base
npx prisma migrate dev --create-only --name init
```

Resultado: `prisma/migrations/20261217194057_init/migration.sql` (17 tablas, 8 tipos enumerados, 13 claves únicas, 17 índices y 22 claves foráneas) y `prisma/migrations/migration_lock.toml`. Se genera sin aplicar porque las restricciones CHECK, que Prisma no puede expresar, se agregan a mano al final de ese archivo antes de crear las tablas.

#### Reglas de validez y creación de las tablas

Al final de `migration.sql` se agregaron a mano las 20 restricciones CHECK del diccionario de datos (`ALTER TABLE … ADD CONSTRAINT ck_… CHECK (…)`). Después se aplicó la migración:

```bash
# 7. Aplica la migración en la base: crea las 17 tablas con sus 20 reglas
npx prisma migrate dev

# 8. Regenera el cliente (Prisma 7 no lo hace solo después de migrar)
npx prisma generate

# 9. Comprueba que no quedan migraciones pendientes
npx prisma migrate status
```

Quien clone el repositorio y use una base nueva solo necesita `npx prisma migrate dev` (en desarrollo) o `npx prisma migrate deploy` (en producción): las migraciones guardadas recrean la base completa.

#### Pruebas contra la base de datos

```bash
# Ejecuta las pruebas *.db-spec.ts contra la base de desarrollo (necesita DATABASE_URL en .env)
npm run test:db
```

Cada prueba que escribe datos lo hace dentro de una transacción que se deshace al terminar, así la base de desarrollo no queda con datos de prueba.

#### Datos iniciales (seed)

Requiere `SEED_PASSWORD` en `backend/.env` (contraseña de los usuarios de demostración; nunca se escribe en el repositorio).

```bash
# 10. Carga los datos iniciales: 7 estados, 16 regiones, 346 comunas, 30 marcas, 221 modelos,
#     el taller TCcars, su diagnóstico y los usuarios de demostración (ejecuta tsx prisma/seed.ts)
npx prisma db seed

# 11. (Opcional) Ver las tablas con sus datos en el navegador: http://localhost:5555
npx prisma studio
```

El seed se puede repetir: lo que ya existe no se duplica ni se modifica.

#### Bases de desarrollo y producción

Se usan dos proyectos separados de Neon (plan gratuito, región São Paulo), cada uno con sus propias horas de cómputo:

| Base | Archivo con sus URL (ignorado por Git) | Se usa para |
| --- | --- | --- |
| Desarrollo | `backend/.env` | Trabajo diario y `npm run test:db` |
| Producción | `backend/.env.production` | El backend publicado; migraciones y seed se aplican a mano |

```bash
# 12. Guardar las URL actuales como producción (antes de cambiar .env)
cp .env .env.production

# 13. Con las URL del proyecto nuevo en .env: crear la base de desarrollo desde cero
npx prisma migrate status   # "not yet been applied": la base está vacía
npx prisma migrate deploy   # crea las 17 tablas y sus 20 reglas
npx prisma db seed          # carga los datos iniciales
npm run test:db             # las pruebas contra la base deben pasar

# 14. Revisar producción sin tocar .env (DOTENV_PATH indica a dotenv qué archivo leer)
DOTENV_PATH=.env.production npx prisma migrate status
DOTENV_PATH=.env.production npx prisma migrate deploy   # solo si hay migraciones pendientes
DOTENV_PATH=.env.production npx prisma db seed          # solo si faltan los datos iniciales
```

`npm run test:db` usa siempre `backend/.env`: nunca se ejecuta contra producción.


### Tailwind CSS y shadcn/ui (frontend)

Comandos ejecutados dentro de `frontend/`, siguiendo la guía oficial de shadcn/ui para Vite:

```bash
# 1. Tailwind CSS v4 y su plugin para Vite (versión instalada: 4.3.5)
npm install tailwindcss @tailwindcss/vite

# 2. Tipos de Node, necesarios para usar "path" en vite.config.ts
npm install -D @types/node
```

Cambios de configuración hechos a mano antes de inicializar shadcn/ui:

| Archivo | Cambio |
| --- | --- |
| `src/index.css` | Se reemplazó el CSS de ejemplo por `@import "tailwindcss";` |
| `vite.config.ts` | Se agregó el plugin `tailwindcss()` y el alias `@` → `./src` en `resolve.alias` |
| `tsconfig.json` y `tsconfig.app.json` | Se agregó `"paths": { "@/*": ["./src/*"] }` para que TypeScript entienda las rutas `@/...` |

La guía oficial también agrega `"baseUrl": "."`, pero se omitió porque TypeScript 7 (el que trae el proyecto) ya no admite esa opción; `paths` funciona sin ella. En `vite.config.ts` se usa `import.meta.dirname` en lugar de `__dirname`, porque el proyecto usa módulos ES.

```bash
# 3. Inicializar shadcn/ui (CLI 4.24.1): base Radix UI, preset Nova, sin monorepo ni RTL
npx shadcn@latest init -b radix -p nova --no-monorepo --no-rtl
```

Lo que hizo `shadcn init`:

- Creó `components.json` (configuración de shadcn: estilo `radix-nova`, color base `neutral`, variables CSS, íconos `lucide` y los alias `@/components`, `@/components/ui`, `@/lib`, `@/hooks`).
- Creó `src/lib/utils.ts` con la función `cn()`, que combina clases de Tailwind.
- Agregó a `src/index.css` el tema (colores claro y oscuro con variables CSS, radios de borde y la fuente Geist).
- Instaló las dependencias: `radix-ui`, `class-variance-authority`, `cn`, `lucide-react`, `tw-animate-css`, `@fontsource-variable/geist` y `shadcn`.

Para agregar un componente (por ejemplo, un botón) se usa:

```bash
npx shadcn@latest add button
```

El componente se copia en `src/components/ui/` y se importa con `import { Button } from "@/components/ui/button"`.

### Formularios y componentes base (frontend)

```bash
cd frontend
npm install react-hook-form zod @hookform/resolvers
npx shadcn@latest add button input label checkbox
```

Versiones instaladas: react-hook-form 7.94.0, zod 4.6.7 y @hookform/resolvers 7.0.27.

- **react-hook-form:** maneja los datos, los errores y el envío de cada formulario.
- **zod:** describe las reglas de cada campo.
- **@hookform/resolvers:** conecta los esquemas de Zod con React Hook Form.
- **shadcn/ui:** copia los 4 componentes en `src/components/ui/`.

### Rutas, pruebas y formato (frontend)

Comandos ejecutados dentro de `frontend/`:

```bash
# 1. Rutas de la aplicación (versión instalada: react-router 8.5.5)
npm install react-router

# 2. Pruebas y formato (versiones instaladas: vitest 5.1.2, jsdom 31.3.0,
#    @testing-library/react 16.3.3, @testing-library/jest-dom 8.0.0,
#    @testing-library/user-event 14.6.15, @vitest/coverage-v8 5.1.2, prettier 3.10.3)
npm install -D vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event @vitest/coverage-v8 prettier
```

| Archivo | Cambio |
| --- | --- |
| `vite.config.ts` | `defineConfig` se importa de `vitest/config` y se agrega el bloque `test`: entorno `jsdom` (navegador simulado), `globals`, `setupFiles` y los archivos de prueba `src/**/*.test.{ts,tsx}` |
| `vite.config.ts` (`test.css`) | Vitest entrega vacíos los archivos CSS; con `css: { include: [/index\.css/] }` sí lee `index.css`, que necesita la prueba de contraste |
| `src/test/setup.ts` | Carga las comprobaciones de jest-dom (`toBeInTheDocument`, etc.) antes de cada prueba |
| `tsconfig.app.json` | Agrega `vitest/globals` a `types` |
| `.prettierrc` | Misma configuración que el backend (comillas simples y coma final) |
| `package.json` | Scripts `test`, `test:watch`, `test:cov` y `format` |
| `index.html` | `lang="es"` y título "MiAuto al Día" |
| `src/main.tsx` y `src/App.tsx` | Sin el contenido de ejemplo de la plantilla de Vite |

Se eliminaron los archivos de ejemplo de la plantilla: `src/App.css`, `src/assets/` y `public/icons.svg`.

## Cómo ejecutarlo en local

Clonar el repositorio e instalar las dependencias de cada parte:

```bash
cd backend && npm install
cd ../frontend && npm install
```

Levantar cada parte en una terminal distinta:

```bash
# Backend: http://localhost:3000
cd backend
npm run start:dev
```

```bash
# Frontend: http://localhost:5173
cd frontend
npm run dev
```

Antes de levantar el backend hay que crear su `.env` a partir de la plantilla (ver *Configuración por variables de entorno*). Si falta una variable obligatoria, el servidor no arranca e indica cuál falta.

### Comprobar que el backend funciona

Todas las rutas de la API llevan el prefijo `/api`. Con el backend levantado:

```bash
curl http://localhost:3000/api/health
```

Respuesta esperada (código 200):

```json
{ "status": "ok" }
```

Cualquier ruta que no exista responde 404 con el formato único de error: `statusCode`, `message`, `error`, `path` y `timestamp`.

### Pruebas y calidad del backend

Dentro de `backend/`:

| Comando | Qué hace |
| --- | --- |
| `npm test` | Pruebas unitarias |
| `npm run test:e2e` | Pruebas de integración (levantan la aplicación y envían peticiones HTTP reales) |
| `npm run test:db` | Pruebas contra la base de desarrollo; necesita `DATABASE_URL` en `backend/.env` (tarda cerca de 2 minutos) |
| `npm run test:cov` | Pruebas unitarias con informe de cobertura |
| `npm run lint` | Revisión de estilo y errores con oxlint |
| `npm run build` | Compila el proyecto |

### Levantar el frontend conectado al backend

Dentro de `frontend/`, la primera vez:

```bash
cp .env.example .env
```

En `frontend/.env`, escribir la dirección del backend local (sin barra final):

```
VITE_API_URL=http://localhost:3000
```

Con el backend levantado (`npm run start:dev` en `backend/`), iniciar el frontend:

```bash
npm run dev
```

Abrir `http://localhost:5173`. Sin sesión, la raíz lleva a `/iniciar-sesion`, y el pie muestra "Servidor: conectado". El backend solo acepta peticiones desde `FRONTEND_URL` (`http://localhost:5173` en desarrollo).

| Dirección | Qué se ve |
| --- | --- |
| `/` | Redirige según la sesión: al inicio de sesión o al panel del perfil |
| `/iniciar-sesion` | Inicio de sesión |
| `/recuperar-contrasena` | Pedir un enlace para recuperar la contraseña |
| `/nueva-contrasena` | Crear la contraseña nueva desde el enlace del correo |
| `/activar-cuenta` | El cliente crea su contraseña desde la invitación |
| `/perfil` | Datos y contraseña del usuario (con sesión) |
| `/taller` | Panel del taller: órdenes abiertas (solo perfil TALLER) |
| `/taller/clientes` | Lista de clientes con búsqueda (solo perfil TALLER) |
| `/taller/clientes/nuevo` | Registrar un cliente (solo perfil TALLER) |
| `/taller/clientes/:id` | Ficha de un cliente: editar, reenviar la invitación y ver sus vehículos (solo perfil TALLER) |
| `/taller/clientes/:id/vehiculos/nuevo` | Registrar un vehículo del cliente (solo perfil TALLER) |
| `/taller/vehiculos` | Lista de vehículos con búsqueda (solo perfil TALLER) |
| `/taller/vehiculos/:id` | Ver y editar un vehículo, y ver sus órdenes (solo perfil TALLER) |
| `/taller/vehiculos/:id/ordenes/nueva` | Registrar una orden de trabajo (solo perfil TALLER) |
| `/taller/ordenes/:id` | Ver, corregir e imprimir una orden (solo perfil TALLER) |
| `/taller/diagnosticos` | Tipos de diagnóstico: lista, desactivar y reactivar (solo perfil TALLER) |
| `/taller/diagnosticos/nuevo` | Crear un tipo de diagnóstico (solo perfil TALLER) |
| `/taller/diagnosticos/:id` | Editar un tipo de diagnóstico (solo perfil TALLER) |
| `/cliente` | Mis vehículos (solo perfil CLIENTE) |
| cualquier otra | Página no encontrada |

`frontend/vercel.json` hace que Vercel entregue `index.html` en cualquier dirección, para que recargar en `/taller` no dé 404.

### Pruebas y calidad del frontend

Dentro de `frontend/`:

| Comando | Qué hace |
| --- | --- |
| `npm test` | Pruebas de componentes, formularios, sesión, rutas y contraste del borde de foco, con Vitest y Testing Library |
| `npm run test:watch` | Las mismas pruebas, repitiéndose al guardar |
| `npm run test:cov` | Pruebas con informe de cobertura |
| `npm run lint` | Revisión con oxlint |
| `npm run format` | Formatea el código con Prettier |
| `npm run build` | Revisa tipos y compila en `dist/` |
| `npm run preview` | Sirve lo compilado para probarlo antes de publicar |

## Despliegue en Vercel

Dos proyectos de Vercel desde este mismo repositorio, uno por carpeta. Un push a `main` publica producción; un push a otra rama crea una vista previa (Preview) protegida.

### Backend

| Ajuste | Valor |
| --- | --- |
| Root Directory | `backend` |
| Application Preset | NestJS (Vercel avisa "Possible configuration mismatch" porque ve `vite`, que solo usa Vitest; se deja NestJS) |
| Build e Install | Los que vienen por defecto (`npm install` ejecuta `prisma generate`; `npm run build` ejecuta `nest build`) |
| Variables | `DATABASE_URL` y `DIRECT_URL` (base de producción), `NODE_ENV=production`, `FRONTEND_URL` (dirección del frontend publicado), `JWT_SECRET` (distinta a la de desarrollo), `RESEND_API_KEY` y `MAIL_FROM` |

No se cargan `PORT` (Vercel usa el suyo) ni `SEED_PASSWORD`. La publicación no aplica migraciones; se aplican a mano desde `backend/`:

```bash
DOTENV_PATH=.env.production npx prisma migrate deploy
```

Comprobar el backend publicado:

```bash
curl https://mi-auto-al-dia-backend.vercel.app/api/health
```

Respuesta esperada: `{"status":"ok"}`.

### Frontend

| Ajuste | Valor |
| --- | --- |
| Root Directory | `frontend` |
| Application Preset | Vite |
| Variables | `VITE_API_URL=https://mi-auto-al-dia-backend.vercel.app` (sin barra final) |

Después de publicar el frontend, en el proyecto del backend `FRONTEND_URL` debe valer `https://mi-auto-al-dia-frontend.vercel.app` (sin barra final). Cambiar una variable en Vercel no afecta lo ya publicado: hay que volver a publicar (Deployments → ⋯ → Redeploy).

Comprobar que el backend acepta al frontend publicado:

```bash
curl -i -H "Origin: https://mi-auto-al-dia-frontend.vercel.app" https://mi-auto-al-dia-backend.vercel.app/api/health
```

La respuesta debe traer `access-control-allow-origin` con la dirección del frontend. Con cualquier otro origen, ese encabezado no aparece.

## Estado

- [x] Inicialización de backend y frontend (ambos levantan en local)
- [x] Tailwind CSS y shadcn/ui configurados en el frontend
- [x] Base del backend: configuración validada, prefijo `/api`, CORS, validación de datos, manejo de errores, registro y `/api/health`
- [x] Base de datos (Prisma + Neon): esquema, migraciones y datos iniciales; bases de desarrollo y producción separadas
- [x] Cuentas y clientes: inicio de sesión, recuperación de contraseña, perfil y clientes con invitación por correo; publicado
- [x] Vehículos de los clientes y tipos de diagnóstico del taller
- [x] Órdenes de trabajo: registro, corrección, panel y comprobante impreso
- [ ] Estados con fotografías, presupuestos y notificaciones
- [x] Frontend base con rutas por perfil; frontend y backend publicados en Vercel
- [ ] Plan de pruebas (manuales, rendimiento, carga y estrés)
