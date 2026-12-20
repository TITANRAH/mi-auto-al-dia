-- CreateEnum
CREATE TYPE "rol_usuario" AS ENUM ('TALLER', 'CLIENTE');

-- CreateEnum
CREATE TYPE "estado_usuario" AS ENUM ('INVITADO', 'ACTIVO', 'INACTIVO');

-- CreateEnum
CREATE TYPE "tipo_token" AS ENUM ('INVITACION', 'RECUPERACION');

-- CreateEnum
CREATE TYPE "estado_suscripcion" AS ENUM ('ACTIVA', 'SUSPENDIDA', 'TERMINADA');

-- CreateEnum
CREATE TYPE "tipo_presupuesto" AS ENUM ('PRINCIPAL', 'ADICIONAL');

-- CreateEnum
CREATE TYPE "estado_presupuesto" AS ENUM ('BORRADOR', 'ENVIADO', 'RESPONDIDO', 'ANULADO');

-- CreateEnum
CREATE TYPE "tipo_item" AS ENUM ('REPUESTO', 'MANO_OBRA');

-- CreateEnum
CREATE TYPE "decision_item" AS ENUM ('PENDIENTE', 'APROBADO', 'RECHAZADO');

-- CreateTable
CREATE TABLE "region" (
    "id_region" SMALLSERIAL NOT NULL,
    "nombre" VARCHAR(60) NOT NULL,

    CONSTRAINT "region_pkey" PRIMARY KEY ("id_region")
);

-- CreateTable
CREATE TABLE "comuna" (
    "id_comuna" SERIAL NOT NULL,
    "id_region" SMALLINT NOT NULL,
    "nombre" VARCHAR(60) NOT NULL,

    CONSTRAINT "comuna_pkey" PRIMARY KEY ("id_comuna")
);

-- CreateTable
CREATE TABLE "taller" (
    "id_taller" SERIAL NOT NULL,
    "id_comuna" INTEGER NOT NULL,
    "nombre" VARCHAR(100) NOT NULL,
    "rut" VARCHAR(12) NOT NULL,
    "direccion" VARCHAR(150) NOT NULL,
    "telefono" VARCHAR(15) NOT NULL,
    "correo" VARCHAR(120) NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "fecha_creacion" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "taller_pkey" PRIMARY KEY ("id_taller")
);

-- CreateTable
CREATE TABLE "suscripcion" (
    "id_suscripcion" SERIAL NOT NULL,
    "id_taller" INTEGER NOT NULL,
    "plan" VARCHAR(30) NOT NULL,
    "valor_mensual" INTEGER NOT NULL,
    "fecha_inicio" DATE NOT NULL,
    "fecha_termino" DATE,
    "estado" "estado_suscripcion" NOT NULL DEFAULT 'ACTIVA',

    CONSTRAINT "suscripcion_pkey" PRIMARY KEY ("id_suscripcion")
);

-- CreateTable
CREATE TABLE "usuario" (
    "id_usuario" SERIAL NOT NULL,
    "id_taller" INTEGER,
    "correo" VARCHAR(120) NOT NULL,
    "hash_contrasena" VARCHAR(100),
    "nombre" VARCHAR(100) NOT NULL,
    "telefono" VARCHAR(15),
    "rol" "rol_usuario" NOT NULL,
    "estado" "estado_usuario" NOT NULL DEFAULT 'INVITADO',
    "fecha_creacion" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "usuario_pkey" PRIMARY KEY ("id_usuario")
);

-- CreateTable
CREATE TABLE "taller_cliente" (
    "id_taller" INTEGER NOT NULL,
    "id_cliente" INTEGER NOT NULL,
    "fecha_registro" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "taller_cliente_pkey" PRIMARY KEY ("id_taller","id_cliente")
);

-- CreateTable
CREATE TABLE "token_acceso" (
    "id_token" SERIAL NOT NULL,
    "id_usuario" INTEGER NOT NULL,
    "tipo" "tipo_token" NOT NULL,
    "token_hash" CHAR(64) NOT NULL,
    "expira_en" TIMESTAMPTZ NOT NULL,
    "usado_en" TIMESTAMPTZ,

    CONSTRAINT "token_acceso_pkey" PRIMARY KEY ("id_token")
);

-- CreateTable
CREATE TABLE "tipo_diagnostico" (
    "id_tipo_diagnostico" SERIAL NOT NULL,
    "id_taller" INTEGER NOT NULL,
    "nombre" VARCHAR(80) NOT NULL,
    "precio" INTEGER NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "tipo_diagnostico_pkey" PRIMARY KEY ("id_tipo_diagnostico")
);

-- CreateTable
CREATE TABLE "marca" (
    "id_marca" SERIAL NOT NULL,
    "nombre" VARCHAR(40) NOT NULL,

    CONSTRAINT "marca_pkey" PRIMARY KEY ("id_marca")
);

-- CreateTable
CREATE TABLE "modelo" (
    "id_modelo" SERIAL NOT NULL,
    "id_marca" INTEGER NOT NULL,
    "nombre" VARCHAR(60) NOT NULL,

    CONSTRAINT "modelo_pkey" PRIMARY KEY ("id_modelo")
);

-- CreateTable
CREATE TABLE "vehiculo" (
    "id_vehiculo" SERIAL NOT NULL,
    "id_cliente" INTEGER NOT NULL,
    "id_modelo" INTEGER NOT NULL,
    "patente" VARCHAR(8) NOT NULL,
    "anio" SMALLINT NOT NULL,
    "color" VARCHAR(30),

    CONSTRAINT "vehiculo_pkey" PRIMARY KEY ("id_vehiculo")
);

-- CreateTable
CREATE TABLE "estado_orden" (
    "id_estado" SMALLINT NOT NULL,
    "nombre" VARCHAR(30) NOT NULL,
    "posicion" SMALLINT NOT NULL,

    CONSTRAINT "estado_orden_pkey" PRIMARY KEY ("id_estado")
);

-- CreateTable
CREATE TABLE "orden_trabajo" (
    "id_orden" SERIAL NOT NULL,
    "id_taller" INTEGER NOT NULL,
    "id_vehiculo" INTEGER NOT NULL,
    "id_tipo_diagnostico" INTEGER NOT NULL,
    "id_estado_actual" SMALLINT NOT NULL,
    "kilometraje" INTEGER NOT NULL,
    "problema_informado" TEXT NOT NULL,
    "observaciones_recepcion" TEXT,
    "valor_diagnostico" INTEGER NOT NULL,
    "fecha_ingreso" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_entrega" TIMESTAMPTZ,

    CONSTRAINT "orden_trabajo_pkey" PRIMARY KEY ("id_orden")
);

-- CreateTable
CREATE TABLE "historial_estado" (
    "id_historial" SERIAL NOT NULL,
    "id_orden" INTEGER NOT NULL,
    "id_estado" SMALLINT NOT NULL,
    "id_usuario" INTEGER NOT NULL,
    "fecha_hora" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "comentario" VARCHAR(500),

    CONSTRAINT "historial_estado_pkey" PRIMARY KEY ("id_historial")
);

-- CreateTable
CREATE TABLE "fotografia" (
    "id_foto" SERIAL NOT NULL,
    "id_orden" INTEGER NOT NULL,
    "id_historial" INTEGER,
    "url" VARCHAR(500) NOT NULL,
    "clave_archivo" VARCHAR(100) NOT NULL,
    "descripcion" VARCHAR(200),
    "fecha_subida" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fotografia_pkey" PRIMARY KEY ("id_foto")
);

-- CreateTable
CREATE TABLE "presupuesto" (
    "id_presupuesto" SERIAL NOT NULL,
    "id_orden" INTEGER NOT NULL,
    "numero" SMALLINT NOT NULL,
    "tipo" "tipo_presupuesto" NOT NULL,
    "estado" "estado_presupuesto" NOT NULL DEFAULT 'BORRADOR',
    "fecha_creacion" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_envio" TIMESTAMPTZ,
    "fecha_ultimo_aviso" TIMESTAMPTZ,
    "fecha_anulacion" TIMESTAMPTZ,

    CONSTRAINT "presupuesto_pkey" PRIMARY KEY ("id_presupuesto")
);

-- CreateTable
CREATE TABLE "item_presupuesto" (
    "id_item" SERIAL NOT NULL,
    "id_presupuesto" INTEGER NOT NULL,
    "descripcion" VARCHAR(200) NOT NULL,
    "tipo_item" "tipo_item" NOT NULL,
    "valor" INTEGER NOT NULL,
    "decision" "decision_item" NOT NULL DEFAULT 'PENDIENTE',
    "fecha_decision" TIMESTAMPTZ,
    "motivo_rechazo" VARCHAR(300),

    CONSTRAINT "item_presupuesto_pkey" PRIMARY KEY ("id_item")
);

-- CreateIndex
CREATE UNIQUE INDEX "region_nombre_key" ON "region"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "comuna_id_region_nombre_key" ON "comuna"("id_region", "nombre");

-- CreateIndex
CREATE UNIQUE INDEX "taller_rut_key" ON "taller"("rut");

-- CreateIndex
CREATE INDEX "taller_id_comuna_idx" ON "taller"("id_comuna");

-- CreateIndex
CREATE INDEX "suscripcion_id_taller_idx" ON "suscripcion"("id_taller");

-- CreateIndex
CREATE UNIQUE INDEX "usuario_correo_key" ON "usuario"("correo");

-- CreateIndex
CREATE INDEX "usuario_id_taller_idx" ON "usuario"("id_taller");

-- CreateIndex
CREATE INDEX "taller_cliente_id_cliente_idx" ON "taller_cliente"("id_cliente");

-- CreateIndex
CREATE UNIQUE INDEX "token_acceso_token_hash_key" ON "token_acceso"("token_hash");

-- CreateIndex
CREATE INDEX "token_acceso_id_usuario_idx" ON "token_acceso"("id_usuario");

-- CreateIndex
CREATE UNIQUE INDEX "tipo_diagnostico_id_taller_nombre_key" ON "tipo_diagnostico"("id_taller", "nombre");

-- CreateIndex
CREATE UNIQUE INDEX "marca_nombre_key" ON "marca"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "modelo_id_marca_nombre_key" ON "modelo"("id_marca", "nombre");

-- CreateIndex
CREATE UNIQUE INDEX "vehiculo_patente_key" ON "vehiculo"("patente");

-- CreateIndex
CREATE INDEX "vehiculo_id_cliente_idx" ON "vehiculo"("id_cliente");

-- CreateIndex
CREATE INDEX "vehiculo_id_modelo_idx" ON "vehiculo"("id_modelo");

-- CreateIndex
CREATE UNIQUE INDEX "estado_orden_nombre_key" ON "estado_orden"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "estado_orden_posicion_key" ON "estado_orden"("posicion");

-- CreateIndex
CREATE INDEX "orden_trabajo_id_taller_id_estado_actual_idx" ON "orden_trabajo"("id_taller", "id_estado_actual");

-- CreateIndex
CREATE INDEX "orden_trabajo_id_vehiculo_idx" ON "orden_trabajo"("id_vehiculo");

-- CreateIndex
CREATE INDEX "orden_trabajo_id_tipo_diagnostico_idx" ON "orden_trabajo"("id_tipo_diagnostico");

-- CreateIndex
CREATE INDEX "orden_trabajo_id_estado_actual_idx" ON "orden_trabajo"("id_estado_actual");

-- CreateIndex
CREATE INDEX "historial_estado_id_orden_fecha_hora_idx" ON "historial_estado"("id_orden", "fecha_hora");

-- CreateIndex
CREATE INDEX "historial_estado_id_estado_idx" ON "historial_estado"("id_estado");

-- CreateIndex
CREATE INDEX "historial_estado_id_usuario_idx" ON "historial_estado"("id_usuario");

-- CreateIndex
CREATE UNIQUE INDEX "fotografia_clave_archivo_key" ON "fotografia"("clave_archivo");

-- CreateIndex
CREATE INDEX "fotografia_id_orden_idx" ON "fotografia"("id_orden");

-- CreateIndex
CREATE INDEX "fotografia_id_historial_idx" ON "fotografia"("id_historial");

-- CreateIndex
CREATE UNIQUE INDEX "presupuesto_id_orden_numero_key" ON "presupuesto"("id_orden", "numero");

-- CreateIndex
CREATE INDEX "item_presupuesto_id_presupuesto_idx" ON "item_presupuesto"("id_presupuesto");

-- AddForeignKey
ALTER TABLE "comuna" ADD CONSTRAINT "comuna_id_region_fkey" FOREIGN KEY ("id_region") REFERENCES "region"("id_region") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "taller" ADD CONSTRAINT "taller_id_comuna_fkey" FOREIGN KEY ("id_comuna") REFERENCES "comuna"("id_comuna") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "suscripcion" ADD CONSTRAINT "suscripcion_id_taller_fkey" FOREIGN KEY ("id_taller") REFERENCES "taller"("id_taller") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "usuario" ADD CONSTRAINT "usuario_id_taller_fkey" FOREIGN KEY ("id_taller") REFERENCES "taller"("id_taller") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "taller_cliente" ADD CONSTRAINT "taller_cliente_id_taller_fkey" FOREIGN KEY ("id_taller") REFERENCES "taller"("id_taller") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "taller_cliente" ADD CONSTRAINT "taller_cliente_id_cliente_fkey" FOREIGN KEY ("id_cliente") REFERENCES "usuario"("id_usuario") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "token_acceso" ADD CONSTRAINT "token_acceso_id_usuario_fkey" FOREIGN KEY ("id_usuario") REFERENCES "usuario"("id_usuario") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tipo_diagnostico" ADD CONSTRAINT "tipo_diagnostico_id_taller_fkey" FOREIGN KEY ("id_taller") REFERENCES "taller"("id_taller") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "modelo" ADD CONSTRAINT "modelo_id_marca_fkey" FOREIGN KEY ("id_marca") REFERENCES "marca"("id_marca") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vehiculo" ADD CONSTRAINT "vehiculo_id_cliente_fkey" FOREIGN KEY ("id_cliente") REFERENCES "usuario"("id_usuario") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vehiculo" ADD CONSTRAINT "vehiculo_id_modelo_fkey" FOREIGN KEY ("id_modelo") REFERENCES "modelo"("id_modelo") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orden_trabajo" ADD CONSTRAINT "orden_trabajo_id_taller_fkey" FOREIGN KEY ("id_taller") REFERENCES "taller"("id_taller") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orden_trabajo" ADD CONSTRAINT "orden_trabajo_id_vehiculo_fkey" FOREIGN KEY ("id_vehiculo") REFERENCES "vehiculo"("id_vehiculo") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orden_trabajo" ADD CONSTRAINT "orden_trabajo_id_tipo_diagnostico_fkey" FOREIGN KEY ("id_tipo_diagnostico") REFERENCES "tipo_diagnostico"("id_tipo_diagnostico") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orden_trabajo" ADD CONSTRAINT "orden_trabajo_id_estado_actual_fkey" FOREIGN KEY ("id_estado_actual") REFERENCES "estado_orden"("id_estado") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historial_estado" ADD CONSTRAINT "historial_estado_id_orden_fkey" FOREIGN KEY ("id_orden") REFERENCES "orden_trabajo"("id_orden") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historial_estado" ADD CONSTRAINT "historial_estado_id_estado_fkey" FOREIGN KEY ("id_estado") REFERENCES "estado_orden"("id_estado") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historial_estado" ADD CONSTRAINT "historial_estado_id_usuario_fkey" FOREIGN KEY ("id_usuario") REFERENCES "usuario"("id_usuario") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fotografia" ADD CONSTRAINT "fotografia_id_orden_fkey" FOREIGN KEY ("id_orden") REFERENCES "orden_trabajo"("id_orden") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fotografia" ADD CONSTRAINT "fotografia_id_historial_fkey" FOREIGN KEY ("id_historial") REFERENCES "historial_estado"("id_historial") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "presupuesto" ADD CONSTRAINT "presupuesto_id_orden_fkey" FOREIGN KEY ("id_orden") REFERENCES "orden_trabajo"("id_orden") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "item_presupuesto" ADD CONSTRAINT "item_presupuesto_id_presupuesto_fkey" FOREIGN KEY ("id_presupuesto") REFERENCES "presupuesto"("id_presupuesto") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddCheckConstraint
ALTER TABLE "usuario" ADD CONSTRAINT "ck_usuario_rol_taller" CHECK ((rol = 'TALLER' AND id_taller IS NOT NULL) OR (rol = 'CLIENTE' AND id_taller IS NULL));
ALTER TABLE "usuario" ADD CONSTRAINT "ck_usuario_contrasena" CHECK (estado = 'INVITADO' OR hash_contrasena IS NOT NULL);
ALTER TABLE "usuario" ADD CONSTRAINT "ck_usuario_correo" CHECK (correo = lower(correo) AND correo ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$');
ALTER TABLE "taller" ADD CONSTRAINT "ck_taller_rut" CHECK (rut ~ '^[0-9]{7,8}-[0-9K]$');
ALTER TABLE "vehiculo" ADD CONSTRAINT "ck_vehiculo_patente" CHECK (patente ~ '^([A-Z]{4}[0-9]{2}|[A-Z]{2}[0-9]{4})$');
ALTER TABLE "vehiculo" ADD CONSTRAINT "ck_vehiculo_anio" CHECK (anio BETWEEN 1950 AND 2100);
ALTER TABLE "orden_trabajo" ADD CONSTRAINT "ck_orden_km" CHECK (kilometraje >= 0);
ALTER TABLE "orden_trabajo" ADD CONSTRAINT "ck_orden_valor_diag" CHECK (valor_diagnostico >= 0);
ALTER TABLE "orden_trabajo" ADD CONSTRAINT "ck_orden_fechas" CHECK (fecha_entrega IS NULL OR fecha_entrega >= fecha_ingreso);
ALTER TABLE "item_presupuesto" ADD CONSTRAINT "ck_item_valor" CHECK (valor > 0);
ALTER TABLE "item_presupuesto" ADD CONSTRAINT "ck_item_decision" CHECK ((decision = 'PENDIENTE' AND fecha_decision IS NULL) OR (decision <> 'PENDIENTE' AND fecha_decision IS NOT NULL));
ALTER TABLE "item_presupuesto" ADD CONSTRAINT "ck_item_motivo" CHECK (motivo_rechazo IS NULL OR decision = 'RECHAZADO');
ALTER TABLE "presupuesto" ADD CONSTRAINT "ck_presupuesto_envio" CHECK (estado = 'BORRADOR' OR fecha_envio IS NOT NULL);
ALTER TABLE "presupuesto" ADD CONSTRAINT "ck_presupuesto_anul" CHECK ((estado = 'ANULADO') = (fecha_anulacion IS NOT NULL));
ALTER TABLE "suscripcion" ADD CONSTRAINT "ck_suscripcion_fechas" CHECK (fecha_termino IS NULL OR fecha_termino >= fecha_inicio);
ALTER TABLE "suscripcion" ADD CONSTRAINT "ck_suscripcion_valor" CHECK (valor_mensual >= 0);
ALTER TABLE "tipo_diagnostico" ADD CONSTRAINT "ck_tipo_diagnostico_precio" CHECK (precio >= 0);
ALTER TABLE "token_acceso" ADD CONSTRAINT "ck_token_uso" CHECK (usado_en IS NULL OR usado_en <= expira_en);
ALTER TABLE "estado_orden" ADD CONSTRAINT "ck_estado_posicion" CHECK (posicion BETWEEN 1 AND 7);
ALTER TABLE "presupuesto" ADD CONSTRAINT "ck_presupuesto_numero" CHECK (numero >= 1);
