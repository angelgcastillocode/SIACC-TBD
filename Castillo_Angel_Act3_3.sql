-- ============================================================================
-- ACTIVIDAD 3.3: TRIGGERS PREVENTIVOS Y DE AUDITORÍA
-- Base de Datos: bd_asentamientos
-- Archivo: Castillo_Angel_Act3_3.sql
-- Estándar para MySQL Command Line Client (Consola oficial de MySQL)
-- ============================================================================

USE bd_asentamientos;


-- ============================================================================
-- PASO 0: ADECUACIÓN PREVIA DE COLUMNA EN `establecimiento`
-- NOTA: Ejecuta la sentencia ALTER TABLE únicamente si la columna `estatus`
-- aún no existe en la tabla `establecimiento`.
-- ============================================================================

ALTER TABLE establecimiento
    ADD COLUMN estatus VARCHAR(20) NOT NULL DEFAULT 'ALTA';

SET SQL_SAFE_UPDATES = 0;
UPDATE establecimiento
SET estatus = 'ALTA'
WHERE estatus IS NULL OR TRIM(estatus) = '';
SET SQL_SAFE_UPDATES = 1;


-- ============================================================================
-- EJERCICIO 1: PROTECCIÓN CONTRA CAMBIOS DE CLAVE ESTADÍSTICA (BEFORE UPDATE)
-- Tabla: establecimiento
-- Normaliza `clee` y `tipoUniEco` en mayúsculas y sin espacios extremos.
-- Bloquea con SQLSTATE '45000' si se intenta modificar o vaciar un `clee` previo.
-- ============================================================================

DROP TRIGGER IF EXISTS trg_establecimiento_bu_clee;

DELIMITER //
CREATE TRIGGER trg_establecimiento_bu_clee
BEFORE UPDATE ON establecimiento
FOR EACH ROW
BEGIN
    -- 1. Normalización de campos textuales
    IF NEW.clee IS NOT NULL THEN
        SET NEW.clee = UPPER(TRIM(NEW.clee));
    END IF;

    IF NEW.tipoUniEco IS NOT NULL THEN
        SET NEW.tipoUniEco = UPPER(TRIM(NEW.tipoUniEco));
    END IF;

    -- 2. Protección de clee si ya contenía un valor previo
    IF OLD.clee IS NOT NULL AND TRIM(OLD.clee) <> '' THEN
        IF NEW.clee IS NULL OR NEW.clee = '' OR NEW.clee <> UPPER(TRIM(OLD.clee)) THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Operación denegada: no se permite modificar ni vaciar la clave estadística (clee) una vez asignada.';
        END IF;
    END IF;
END //
DELIMITER ;

-- --- Pruebas del Ejercicio 1 ---

-- Inserción del registro de prueba con clee en NULL
INSERT INTO establecimiento (
    id_establecimiento, clee, nom_estab, raz_social, codigo_act, tipoUniEco, fecha_alta, estatus
) VALUES (
    999999, NULL, 'Establecimiento Prueba Act3_3', 'Prueba S.A.', '461110', '  fijo  ', '2026-11-24', 'ALTA'
);

-- Caso 1.1 (Permitido): Asignación inicial de clee y normalización de mayúsculas/espacios
UPDATE establecimiento
SET clee = '  30193000123456789abc  ',
    tipoUniEco = '  fijo  '
WHERE id_establecimiento = 999999;

-- Consulta de verificación de normalización
SELECT id_establecimiento, clee, tipoUniEco, estatus
FROM establecimiento
WHERE id_establecimiento = 999999;

-- Caso 1.2 (Permitido): Conservar el mismo clee al actualizar otros datos
UPDATE establecimiento
SET clee = '30193000123456789ABC',
    nom_estab = 'Establecimiento Prueba Modificado'
WHERE id_establecimiento = 999999;

-- Caso 1.3 (Bloqueado - Error 1644 / SQLSTATE 45000):
-- Pega manualmente la siguiente línea en la consola para tomar la captura del error:
-- UPDATE establecimiento SET clee = 'OTRA_CLAVE_DISTINTA' WHERE id_establecimiento = 999999;


-- ============================================================================
-- EJERCICIO 2: AUDITORÍA DE CAMBIOS DE ACTIVIDAD ECONÓMICA (AFTER UPDATE)
-- Tabla: establecimiento -> Bitacora_Cambio_Actividad
-- Registra en bitácora únicamente cuando exista un cambio real en `codigo_act`.
-- ============================================================================

CREATE TABLE IF NOT EXISTS Bitacora_Cambio_Actividad (
    id_bitacora         INT AUTO_INCREMENT PRIMARY KEY,
    id_establecimiento  INT NOT NULL,
    clee                VARCHAR(50) NULL,
    nom_estab           TEXT NULL,
    codigo_act_anterior VARCHAR(20) NULL,
    codigo_act_nuevo    VARCHAR(20) NULL,
    fecha_cambio        DATETIME NOT NULL,
    usuario_bd          VARCHAR(100) NOT NULL
);

DROP TRIGGER IF EXISTS trg_establecimiento_au_actividad;

DELIMITER //
CREATE TRIGGER trg_establecimiento_au_actividad
AFTER UPDATE ON establecimiento
FOR EACH ROW
BEGIN
    -- Detección null-safe de cambio real en codigo_act
    IF NOT (OLD.codigo_act <=> NEW.codigo_act) THEN
        INSERT INTO Bitacora_Cambio_Actividad (
            id_establecimiento,
            clee,
            nom_estab,
            codigo_act_anterior,
            codigo_act_nuevo,
            fecha_cambio,
            usuario_bd
        ) VALUES (
            NEW.id_establecimiento,
            NEW.clee,
            NEW.nom_estab,
            OLD.codigo_act,
            NEW.codigo_act,
            NOW(),
            CURRENT_USER()
        );
    END IF;
END //
DELIMITER ;

-- --- Pruebas del Ejercicio 2 ---

-- Caso 2.1: Actualización sin cambio de codigo_act (NO debe insertar en bitácora)
UPDATE establecimiento
SET raz_social = 'Prueba S.A. de C.V.'
WHERE id_establecimiento = 999999;

-- Caso 2.2: Cambio real de codigo_act (SÍ debe insertar en bitácora)
UPDATE establecimiento
SET codigo_act = '722511'
WHERE id_establecimiento = 999999;

-- Consulta de verificación en la bitácora de actividad
SELECT * FROM Bitacora_Cambio_Actividad
WHERE id_establecimiento = 999999;


-- ============================================================================
-- EJERCICIO 3: CAPITALIZACIÓN AUTOMÁTICA DE MUNICIPIO (BEFORE INSERT)
-- Tabla: municipio (Clave_Municipio, Nombre_Municipio, Clave_Entidad)
-- Limpia espacios extremos y formatea la primera letra en mayúscula y el resto en minúsculas.
-- ============================================================================

DROP TRIGGER IF EXISTS trg_municipio_bi_capitalizar;

DELIMITER //
CREATE TRIGGER trg_municipio_bi_capitalizar
BEFORE INSERT ON municipio
FOR EACH ROW
BEGIN
    IF NEW.Nombre_Municipio IS NOT NULL AND TRIM(NEW.Nombre_Municipio) <> '' THEN
        SET NEW.Nombre_Municipio = CONCAT(
            UPPER(LEFT(TRIM(NEW.Nombre_Municipio), 1)),
            LOWER(SUBSTRING(TRIM(NEW.Nombre_Municipio), 2))
        );
    END IF;
END //
DELIMITER ;

-- --- Pruebas del Ejercicio 3 ---

-- Inserción con espacios y capitalización irregular
INSERT INTO municipio (Clave_Municipio, Nombre_Municipio, Clave_Entidad)
VALUES (999999, '   xALAPA de ENRIQUEZ   ', 1);

-- Consulta de verificación de formateo en municipio
SELECT * FROM municipio
WHERE Clave_Municipio = 999999 AND Clave_Entidad = 1;


-- ============================================================================
-- EJERCICIO 4: BAJA LÓGICA Y BITÁCORA DE ESTABLECIMIENTOS
-- Tabla: establecimiento -> Bitacora_Establecimiento
-- Protege integridad de `direccion` y `detalle_vialidad` bloqueando DELETE físico.
-- Detecta cambio de 'ALTA' a 'BAJA' para registrar en la bitácora.
-- ============================================================================

CREATE TABLE IF NOT EXISTS Bitacora_Establecimiento (
    id_bitacora        INT AUTO_INCREMENT PRIMARY KEY,
    id_establecimiento INT NOT NULL,
    clee               VARCHAR(50) NULL,
    nom_estab          TEXT NULL,
    raz_social         TEXT NULL,
    codigo_act         VARCHAR(20) NULL,
    estatus_anterior   VARCHAR(20) NULL,
    estatus_nuevo      VARCHAR(20) NULL,
    fecha_movimiento   DATETIME NOT NULL,
    usuario_bd         VARCHAR(100) NOT NULL
);

DROP TRIGGER IF EXISTS trg_establecimiento_bd_baja_logica;

DELIMITER //
CREATE TRIGGER trg_establecimiento_bd_baja_logica
BEFORE DELETE ON establecimiento
FOR EACH ROW
BEGIN
    SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Borrado físico bloqueado para proteger direccion y detalle_vialidad. Realice una baja lógica actualizando estatus = ''BAJA''.';
END //
DELIMITER ;

DROP TRIGGER IF EXISTS trg_establecimiento_au_baja_logica;

DELIMITER //
CREATE TRIGGER trg_establecimiento_au_baja_logica
AFTER UPDATE ON establecimiento
FOR EACH ROW
BEGIN
    IF OLD.estatus = 'ALTA' AND NEW.estatus = 'BAJA' THEN
        INSERT INTO Bitacora_Establecimiento (
            id_establecimiento,
            clee,
            nom_estab,
            raz_social,
            codigo_act,
            estatus_anterior,
            estatus_nuevo,
            fecha_movimiento,
            usuario_bd
        ) VALUES (
            NEW.id_establecimiento,
            NEW.clee,
            NEW.nom_estab,
            NEW.raz_social,
            NEW.codigo_act,
            OLD.estatus,
            NEW.estatus,
            NOW(),
            CURRENT_USER()
        );
    END IF;
END //
DELIMITER ;

-- --- Pruebas del Ejercicio 4 ---

-- Caso 4.1 (Bloqueado - Error 1644 / SQLSTATE 45000):
-- Pega manualmente la siguiente línea en la consola para tomar la captura del error:
-- DELETE FROM establecimiento WHERE id_establecimiento = 999999;

-- Caso 4.2 (Permitido): Aplicación de baja lógica (estatus de 'ALTA' a 'BAJA')
UPDATE establecimiento
SET estatus = 'BAJA'
WHERE id_establecimiento = 999999;

-- Consulta de verificación en establecimiento
SELECT id_establecimiento, nom_estab, estatus
FROM establecimiento
WHERE id_establecimiento = 999999;

-- Consulta de verificación en la bitácora de establecimiento
SELECT * FROM Bitacora_Establecimiento
WHERE id_establecimiento = 999999;


-- ============================================================================
-- EJERCICIO 5: CAPITALIZACIÓN AUTOMÁTICA DE LOCALIDAD (BEFORE INSERT)
-- Tabla: localidad (Clave_Localidad, Nombre_Localidad, Clave_Municipio)
-- Limpia espacios extremos y formatea la primera letra en mayúscula y el resto en minúsculas.
-- ============================================================================

DROP TRIGGER IF EXISTS trg_localidad_bi_capitalizar;

DELIMITER //
CREATE TRIGGER trg_localidad_bi_capitalizar
BEFORE INSERT ON localidad
FOR EACH ROW
BEGIN
    IF NEW.Nombre_Localidad IS NOT NULL AND TRIM(NEW.Nombre_Localidad) <> '' THEN
        SET NEW.Nombre_Localidad = CONCAT(
            UPPER(LEFT(TRIM(NEW.Nombre_Localidad), 1)),
            LOWER(SUBSTRING(TRIM(NEW.Nombre_Localidad), 2))
        );
    END IF;
END //
DELIMITER ;

-- --- Pruebas del Ejercicio 5 ---

-- Inserción con espacios y mayúsculas desordenadas
INSERT INTO localidad (Clave_Localidad, Nombre_Localidad, Clave_Municipio)
VALUES (999999, '   cOaTePeC centro   ', 999999);

-- Consulta de verificación de formateo en localidad
SELECT * FROM localidad
WHERE Clave_Localidad = 999999 AND Clave_Municipio = 999999;


-- ============================================================================
-- LIMPIEZA FINAL DE REGISTROS DE PRUEBA (Catálogo 100% limpio)
-- Elimina los datos temporales con ID 999999.
-- Remueve temporalmente el trigger BEFORE DELETE para retirar el registro
-- de prueba de establecimiento y lo vuelve a crear inmediatamente.
-- ============================================================================

SET SQL_SAFE_UPDATES = 0;

DELETE FROM Bitacora_Cambio_Actividad WHERE id_establecimiento = 999999;
DELETE FROM Bitacora_Establecimiento WHERE id_establecimiento = 999999;
DELETE FROM localidad WHERE Clave_Localidad = 999999 AND Clave_Municipio = 999999;
DELETE FROM municipio WHERE Clave_Municipio = 999999 AND Clave_Entidad = 1;

DROP TRIGGER IF EXISTS trg_establecimiento_bd_baja_logica;

DELETE FROM establecimiento WHERE id_establecimiento = 999999;

SET SQL_SAFE_UPDATES = 1;

DELIMITER //
CREATE TRIGGER trg_establecimiento_bd_baja_logica
BEFORE DELETE ON establecimiento
FOR EACH ROW
BEGIN
    SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Borrado físico bloqueado para proteger direccion y detalle_vialidad. Realice una baja lógica actualizando estatus = ''BAJA''.';
END //
DELIMITER ;
