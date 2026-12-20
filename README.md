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

Las pruebas e2e no usan `.env`: sus valores están fijos en `backend/vitest.config.e2e.ts`.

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

Otros cambios:

- `package.json`: script `"postinstall": "prisma generate"`, para que `npm install` genere el cliente de Prisma, y `"engines": { "node": ">=22.18" }`.
- `.gitignore`: se ignora `backend/src/generated/`, porque es código generado.
- `.oxlintrc.json`: `ignorePatterns` excluye `src/generated/**` del linter.
| `prisma/seed/seed-password.ts` | Lee `SEED_PASSWORD` del entorno; el seed se detiene si falta o está vacía |
| `prisma/seed/seed-data.ts` | Tipos TypeScript del archivo `seed-datos.json` |
| `prisma/seed.ts` | Punto de entrada del seed: lee la contraseña, calcula el hash y llama a `runSeed` |
| `prisma/seed/run-seed.ts` | Carga los datos iniciales en una sola transacción; si un registro ya existe no lo modifica, así se puede repetir |
| `src/prisma/prisma.service.ts` y `prisma.module.ts` | Conexión del backend a la base: `PrismaService` (cliente de Prisma con el adaptador `PrismaPg` y `DATABASE_URL`) en un módulo global que cualquier módulo puede usar. La conexión se abre con la primera consulta |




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
| `npm run test:cov` | Pruebas unitarias con informe de cobertura |
| `npm run lint` | Revisión de estilo y errores con oxlint |
| `npm run build` | Compila el proyecto |

## Estado

- [x] Inicialización de backend y frontend (ambos levantan en local)
- [x] Tailwind CSS y shadcn/ui configurados en el frontend
- [x] Base del backend: configuración validada, prefijo `/api`, CORS, validación de datos, manejo de errores, registro y `/api/health`
- [ ] Base de datos (Prisma + Neon): esquema, migraciones y datos iniciales
- [ ] Cuentas, órdenes de trabajo, presupuestos y notificaciones
- [ ] Pruebas y despliegue en Vercel
