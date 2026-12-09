-- CreateEnum
CREATE TYPE "RolUsuario" AS ENUM ('TUTOR', 'COORDINADOR');

-- CreateEnum
CREATE TYPE "NivelRiesgo" AS ENUM ('FUERA_DE_RIESGO', 'RIESGO_MEDIO', 'RIESGO_ALTO');

-- CreateEnum
CREATE TYPE "EstadoAlerta" AS ENUM ('NUEVA', 'EN_SEGUIMIENTO', 'ATENDIDA');

-- CreateEnum
CREATE TYPE "TipoIntervencion" AS ENUM ('CONVERSACION', 'CANALIZACION', 'SEGUIMIENTO_TAREAS', 'OTRO');

-- CreateEnum
CREATE TYPE "EstadoIntervencion" AS ENUM ('PENDIENTE', 'EN_SEGUIMIENTO', 'CERRADA');

-- CreateTable
CREATE TABLE "usuarios" (
    "id" UUID NOT NULL,
    "nombre" VARCHAR(80) NOT NULL,
    "apellidos" VARCHAR(120) NOT NULL,
    "correo" VARCHAR(160) NOT NULL,
    "password_hash" TEXT NOT NULL,
    "rol" "RolUsuario" NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sesiones" (
    "id" UUID NOT NULL,
    "usuario_id" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expira_en" TIMESTAMP(3) NOT NULL,
    "revocada" BOOLEAN NOT NULL DEFAULT false,
    "creada_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sesiones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "estudiantes" (
    "id" UUID NOT NULL,
    "tutor_id" UUID NOT NULL,
    "nombres" VARCHAR(80) NOT NULL,
    "apellidos" VARCHAR(120) NOT NULL,
    "numero_control" VARCHAR(20) NOT NULL,
    "correo_institucional" VARCHAR(160) NOT NULL,
    "cuatrimestre" SMALLINT NOT NULL,
    "grupo" VARCHAR(20) NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "estudiantes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "registros_semanales" (
    "id" UUID NOT NULL,
    "estudiante_id" UUID NOT NULL,
    "semana" SMALLINT NOT NULL,
    "asistencia_pct" DOUBLE PRECISION,
    "entregas_pct" DOUBLE PRECISION,
    "promedio_pct" DOUBLE PRECISION,
    "parciales_reprobados" SMALLINT,
    "semanas_sin_entregar" SMALLINT,
    "porcentaje_global" DOUBLE PRECISION,
    "nivel_riesgo" "NivelRiesgo",
    "derecho_evaluacion" BOOLEAN,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "registros_semanales_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "alertas" (
    "id" UUID NOT NULL,
    "estudiante_id" UUID NOT NULL,
    "tutor_id" UUID NOT NULL,
    "semana" SMALLINT NOT NULL,
    "nivel_riesgo" "NivelRiesgo" NOT NULL,
    "porcentaje_global" DOUBLE PRECISION NOT NULL,
    "factores_json" JSONB NOT NULL,
    "logica_json" JSONB NOT NULL,
    "version_modelo" VARCHAR(40) NOT NULL,
    "sin_derecho_evaluacion" BOOLEAN NOT NULL,
    "estado" "EstadoAlerta" NOT NULL DEFAULT 'NUEVA',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "alertas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "intervenciones" (
    "id" UUID NOT NULL,
    "estudiante_id" UUID NOT NULL,
    "tutor_id" UUID NOT NULL,
    "alerta_id" UUID,
    "tipo" "TipoIntervencion" NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL,
    "nota" TEXT NOT NULL,
    "estado" "EstadoIntervencion" NOT NULL DEFAULT 'PENDIENTE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "intervenciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bitacora_actividad" (
    "id" UUID NOT NULL,
    "usuario_id" UUID,
    "estudiante_id" UUID,
    "accion" VARCHAR(60) NOT NULL,
    "detalle_json" JSONB,
    "umbral_aplicado" DOUBLE PRECISION,
    "version_modelo" VARCHAR(40),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bitacora_actividad_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_correo_key" ON "usuarios"("correo");

-- CreateIndex
CREATE INDEX "usuarios_rol_activo_idx" ON "usuarios"("rol", "activo");

-- CreateIndex
CREATE UNIQUE INDEX "sesiones_token_hash_key" ON "sesiones"("token_hash");

-- CreateIndex
CREATE INDEX "sesiones_usuario_id_revocada_idx" ON "sesiones"("usuario_id", "revocada");

-- CreateIndex
CREATE UNIQUE INDEX "estudiantes_numero_control_key" ON "estudiantes"("numero_control");

-- CreateIndex
CREATE UNIQUE INDEX "estudiantes_correo_institucional_key" ON "estudiantes"("correo_institucional");

-- CreateIndex
CREATE INDEX "estudiantes_tutor_id_activo_idx" ON "estudiantes"("tutor_id", "activo");

-- CreateIndex
CREATE UNIQUE INDEX "registros_semanales_estudiante_id_semana_key" ON "registros_semanales"("estudiante_id", "semana");

-- CreateIndex
CREATE INDEX "alertas_tutor_id_estado_idx" ON "alertas"("tutor_id", "estado");

-- CreateIndex
CREATE INDEX "alertas_estudiante_id_semana_idx" ON "alertas"("estudiante_id", "semana");

-- CreateIndex
CREATE INDEX "intervenciones_tutor_id_estado_idx" ON "intervenciones"("tutor_id", "estado");

-- CreateIndex
CREATE INDEX "intervenciones_estudiante_id_idx" ON "intervenciones"("estudiante_id");

-- CreateIndex
CREATE INDEX "bitacora_actividad_usuario_id_created_at_idx" ON "bitacora_actividad"("usuario_id", "created_at");

-- CreateIndex
CREATE INDEX "bitacora_actividad_estudiante_id_created_at_idx" ON "bitacora_actividad"("estudiante_id", "created_at");

-- CreateIndex
CREATE INDEX "bitacora_actividad_accion_idx" ON "bitacora_actividad"("accion");

-- AddForeignKey
ALTER TABLE "sesiones" ADD CONSTRAINT "sesiones_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "estudiantes" ADD CONSTRAINT "estudiantes_tutor_id_fkey" FOREIGN KEY ("tutor_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registros_semanales" ADD CONSTRAINT "registros_semanales_estudiante_id_fkey" FOREIGN KEY ("estudiante_id") REFERENCES "estudiantes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alertas" ADD CONSTRAINT "alertas_estudiante_id_fkey" FOREIGN KEY ("estudiante_id") REFERENCES "estudiantes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alertas" ADD CONSTRAINT "alertas_tutor_id_fkey" FOREIGN KEY ("tutor_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "intervenciones" ADD CONSTRAINT "intervenciones_estudiante_id_fkey" FOREIGN KEY ("estudiante_id") REFERENCES "estudiantes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "intervenciones" ADD CONSTRAINT "intervenciones_tutor_id_fkey" FOREIGN KEY ("tutor_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "intervenciones" ADD CONSTRAINT "intervenciones_alerta_id_fkey" FOREIGN KEY ("alerta_id") REFERENCES "alertas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bitacora_actividad" ADD CONSTRAINT "bitacora_actividad_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bitacora_actividad" ADD CONSTRAINT "bitacora_actividad_estudiante_id_fkey" FOREIGN KEY ("estudiante_id") REFERENCES "estudiantes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- Restricciones del Caso C (agente 03a). Prisma no las expresa en el esquema.
-- ---------------------------------------------------------------------------

-- Cuatrimestres cubiertos: 1.º a 3.º
ALTER TABLE "estudiantes" ADD CONSTRAINT "estudiantes_cuatrimestre_check" CHECK ("cuatrimestre" BETWEEN 1 AND 3);

-- Semanas 1 a 6 y porcentajes 0–100 % (NULL = "Sin dato", nunca 0 %)
ALTER TABLE "registros_semanales"
  ADD CONSTRAINT "registros_semana_check" CHECK ("semana" BETWEEN 1 AND 6),
  ADD CONSTRAINT "registros_asistencia_check" CHECK ("asistencia_pct" IS NULL OR "asistencia_pct" BETWEEN 0 AND 100),
  ADD CONSTRAINT "registros_entregas_check" CHECK ("entregas_pct" IS NULL OR "entregas_pct" BETWEEN 0 AND 100),
  ADD CONSTRAINT "registros_promedio_check" CHECK ("promedio_pct" IS NULL OR "promedio_pct" BETWEEN 0 AND 100),
  ADD CONSTRAINT "registros_global_check" CHECK ("porcentaje_global" IS NULL OR "porcentaje_global" BETWEEN 0 AND 100),
  ADD CONSTRAINT "registros_reprobados_check" CHECK ("parciales_reprobados" IS NULL OR "parciales_reprobados" >= 0),
  ADD CONSTRAINT "registros_sin_entregar_check" CHECK ("semanas_sin_entregar" IS NULL OR "semanas_sin_entregar" >= 0);

ALTER TABLE "alertas"
  ADD CONSTRAINT "alertas_semana_check" CHECK ("semana" BETWEEN 1 AND 6),
  ADD CONSTRAINT "alertas_global_check" CHECK ("porcentaje_global" BETWEEN 0 AND 100);

-- Bitácora RF4: solo inserción
CREATE FUNCTION "bitacora_solo_insercion"() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'La bitácora de actividad es de solo inserción';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "bitacora_sin_cambios"
  BEFORE UPDATE OR DELETE ON "bitacora_actividad"
  FOR EACH ROW EXECUTE FUNCTION "bitacora_solo_insercion"();
