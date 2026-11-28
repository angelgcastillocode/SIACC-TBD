# Guion Técnico de Video Demostrativo — Proyecto Integrador Final **SIACC**

> **Materia:** Taller de Bases de Datos  
> **Sistema:** SIACC — *Sistema Integral de Automatización y Consulta Comercial*  
> **Duración total objetivo:** **6 minutos 20 segundos** *(dentro del rango estricto de 5:30 a 6:45 min; máximo permitido: 7:00 min)*  
> **Modalidad de producción:** Grabación de pantalla en vivo por **Angel** (`http://127.0.0.1:5000` + VS Code / MySQL Workbench) y audios individuales de cada integrante para ensamble y sincronización por **Yaxiri**.

---

## Mapa General de Tiempos y Reparto (5 Integrantes)

| Bloque | Tiempo | Duración | Integrante | Tema / Módulos |
| :--- | :---: | :---: | :--- | :--- |
| **Bloque 1** | `0:00 - 1:15` | 1 min 15 s | **Angel Gabriel Castillo Castillo (Angel)** | Introducción, arquitectura Flask → MySQL 8.0+ (9 tablas, sin DML directo) y **Módulo 1: Geografía y Territorio (`BETWEEN`)** |
| **Bloque 2** | `1:15 - 2:30` | 1 min 15 s | **Fernanda Jakciri López Cruz (Yaxiri)** | **Módulo 2: Infraestructura Urbana** (`tipo_de_vialidad` y `asentamiento` vía Stored Procedures) |
| **Bloque 3** | `2:30 - 3:40` | 1 min 10 s | **José de Jesús Hernández Hernández (Jesús)** | **Módulo 3: Clasificación Económica** (`actividad`, transacciones, duplicados y blindaje `1451`) |
| **Bloque 4** | `3:40 - 4:55` | 1 min 15 s | **Yéshua Flores Gerón (Yeshua)** | **Módulo 4: Establecimientos Comerciales** (`vw_establecimientos_detalle`, `JOIN`, alta/edición/baja transaccional) |
| **Bloque 5** | `4:55 - 6:20` | 1 min 25 s | **Ari** | **Roles DCL, Triggers en vivo, Bitácora de Auditoría, revisión de código SQL y Cierre** |

> **Consejo de grabación de voz:** Leer a un ritmo calmado y claro (~135–145 palabras por minuto). Dejar 1 segundo de silencio al inicio y al final de cada audio para facilitar el corte a Yaxiri.

---

## Escena 1 — Introducción, Arquitectura y Módulo 1 (Geografía y Territorio)

- **Bloque / Tiempo estimado:** `0:00 - 1:15` *(1 min 15 s)*
- **Quién habla:** **Angel Gabriel Castillo Castillo (Angel)**

### Diálogo exacto para leer en el audio

> «Hola, somos el equipo del proyecto **SIACC**, el Sistema Integral de Automatización y Consulta Comercial, desarrollado para la materia de Taller de Bases de Datos.
>
> Nuestro sistema se conecta desde un backend modular en **Python y Flask** hacia **MySQL 8** sobre la base de datos **`bd_asentamientos`**, derivada del esquema **`BD_denueComercioxMayor24`** con sus **9 tablas relacionales**: `entidad`, `municipio`, `localidad`, `tipo_de_vialidad`, `asentamiento`, `actividad`, `establecimiento`, `direccion` y `detalle_vialidad`, además de nuestra tabla `bitacora_auditoria`.
>
> Una regla clave de nuestra arquitectura en `config/database.py` es que **Python nunca ejecuta `INSERT`, `UPDATE` ni `DELETE` directos**: toda escritura pasa exclusivamente por **Stored Procedures** transaccionales, utilizando pools de conexión independientes por rol mediante la cabecera HTTP `X-SIACC-Role`.
>
> Aquí en el **Módulo 1, Geografía y Territorio**, consultamos entidades, municipios y localidades, y aplicamos filtros de rango con el operador **`BETWEEN`** mediante el procedimiento **`sp_consultar_territorio_rango`**. Al elegir la entidad 30, Veracruz, y un rango de claves municipales del 1 al 15 —o del 80 al 95 para ubicar Xalapa—, el procedimiento hace `INNER JOIN` con `municipio` y `LEFT JOIN` con `localidad`, devolviendo al instante el conteo exacto de localidades por demarcación. Ahora los dejo con Yaxiri para el Módulo 2.»

### Guía de grabación en pantalla para Angel (`0:00 - 1:15`)

1. **`0:00 - 0:20` (Inicio y estado del sistema):**
   - Abre el navegador en `http://127.0.0.1:5000` en la vista por defecto **`1. Geografía y Territorio`**.
   - Verifica que en la barra superior aparezca el indicador verde **`Sistema en línea`** y selecciona en **`Perfil activo`** la opción **`Lector / Consulta`** (para demostrar que el Módulo 1 opera incluso con permisos mínimos de lectura).
   - Señala con el cursor los 4 KPIs superiores (*Entidades Federativas*, *Municipios*, *Localidades*, *Municipios en Rango*).
2. **`0:20 - 0:45` (Mención rápida de arquitectura — opcional en pantalla):**
   - Mantén la vista en el navegador o haz un cambio breve de 4 segundos a VS Code mostrando `config/database.py` (líneas 31-36 con `ROLE_USERS` y línea 167 con `call_procedure`) y regresa al navegador.
3. **`0:45 - 1:05` (Consulta `BETWEEN` en vivo):**
   - En la tarjeta **`Consulta Territorial por Rango Municipal`**, verifica que **`Entidad Federativa (opcional)`** tenga `30 · Veracruz de Ignacio de la Llave`.
   - Cambia **`Clave Inicial`** a `80` y **`Clave Final`** a `95`, y presiona el botón azul **`Consultar Rango`**.
   - **Qué esperar en pantalla:** Aparece el toast/alerta verde **`Consulta completada`** con el mensaje *«16 municipio(s) entre 80 y 95.»* y la tabla muestra los municipios (incluyendo `87 · Xalapa`) con su columna **`Total Localidades`**.
4. **`1:05 - 1:15` (Exploración de localidades y transición):**
   - Haz clic en **`Ver localidades`** en la fila de `87 · Xalapa` para que cambie automáticamente a la pestaña **`Localidades`** filtrada por municipio `87`.
   - Antes de cerrar el bloque, cambia **`Perfil activo`** a **`Administrador`** y haz clic en **`2. Infraestructura Urbana`** en el menú lateral.

---

## Escena 2 — Módulo 2: Infraestructura Urbana (Tipos de Vialidad y Asentamientos)

- **Bloque / Tiempo estimado:** `1:15 - 2:30` *(1 min 15 s)*
- **Quién habla:** **Fernanda Jakciri López Cruz (Yaxiri)**

### Diálogo exacto para leer en el audio

> «Gracias, Angel. Yo les presentaré el **Módulo 2, Infraestructura Urbana**, encargado de administrar los catálogos de **`tipo_de_vialidad`** y **`asentamiento`** con sus códigos postales.
>
> En la pestaña **Tipos de Vialidad**, al dar de alta una nueva clasificación, el backend invoca el procedimiento almacenado **`sp_gestionar_vialidad_asentamiento`** con la operación `ALTA_VIALIDAD`, el cual abre una transacción con `START TRANSACTION`, verifica que el identificador no esté duplicado y confirma con `COMMIT`.
>
> Después podemos editar su descripción desde el botón **Editar**, ejecutando **`sp_actualizar_tipo_vialidad`**, que valida que no exista otra vialidad con el mismo nombre y normaliza el texto. Y al dar clic en **Eliminar**, corre **`sp_eliminar_tipo_vialidad`**, el cual cuenta con blindaje de integridad referencial —manejador de error **`1451`** y validación contra `detalle_vialidad`— para impedir borrar vialidades en uso; si está libre, la elimina y dispara el trigger **`trg_tipo_vialidad_after_delete`**.
>
> Lo mismo ocurre en la pestaña **Asentamientos y Códigos Postales**: registramos un asentamiento vinculado a Veracruz mediante `ALTA_ASENTAMIENTO` validando que exista la llave foránea en `entidad`, actualizamos su código postal con **`sp_actualizar_asentamiento`**, y realizamos su baja controlada con **`sp_eliminar_asentamiento`**, disparando **`trg_asentamiento_after_delete`**. Paso la palabra a Jesús para el Módulo 3.»

### Guía de grabación en pantalla para Angel (`1:15 - 2:30`)

> **Perfil activo requerido:** `Administrador` (para que el botón **`Eliminar`** esté habilitado).

1. **`1:15 - 1:45` (CRUD de Tipos de Vialidad):**
   - En **`2. Infraestructura Urbana`**, pestaña **`1. Tipos de Vialidad`**:
   - En el formulario **`Nuevo Tipo de Vialidad`**, escribe:
     - **ID de Vialidad:** `9901`
     - **Descripción de Vialidad:** `Corredor Industrial Demo`
   - Presiona **`Registrar Vialidad`**.
   - **Qué esperar:** Toast verde **`Registro de tipo de vialidad`** (*«Tipo de vialidad registrado correctamente (ID: 9901).»*).
   - En el buscador **`Filtrar vialidades...`**, escribe `Corredor` para aislar la fila `#9901`.
   - Haz clic en **`Editar`**, cambia la descripción a `Corredor Logístico Demo` y presiona **`Guardar Cambios`**.
   - **Qué esperar:** Toast verde **`Actualización de vialidad`** y la fila aparece en mayúsculas (`CORREDOR LOGÍSTICO DEMO`).
   - Haz clic en **`Eliminar`** → en el modal **`Confirmar baja de tipo de vialidad`** presiona **`Confirmar Eliminación`**.
   - **Qué esperar:** Toast verde **`Baja de tipo de vialidad`** (*«Tipo de vialidad 9901 (...) eliminado correctamente.»*). Limpia el buscador.
2. **`1:45 - 2:30` (CRUD de Asentamientos y Códigos Postales):**
   - Haz clic en la subpestaña **`2. Asentamientos y Códigos Postales`**.
   - En el formulario **`Nuevo Asentamiento`**, escribe:
     - **ID de Asentamiento:** `990101`
     - **Nombre del Asentamiento:** `Parque Comercial Demo`
     - **Código Postal:** `91190`
     - **Entidad Federativa:** `30 · Veracruz de Ignacio de la Llave`
   - Presiona **`Registrar Asentamiento`**.
   - **Qué esperar:** Toast verde **`Registro de asentamiento`**.
   - En **`Buscar asentamiento`**, escribe `Parque Comercial Demo` para ubicar el registro `#990101`.
   - Haz clic en **`Editar`**, cambia el **Código Postal** a `91194` y presiona **`Guardar Cambios`**.
   - **Qué esperar:** Toast verde **`Actualización de asentamiento`** y la tabla muestra `91194`.
   - Haz clic en **`Eliminar`** → presiona **`Confirmar Eliminación`**.
   - **Qué esperar:** Toast verde **`Baja de asentamiento`**.
   - Al terminar, haz clic en **`3. Clasificación Económica`** en el menú lateral.

---

## Escena 3 — Módulo 3: Clasificación Económica (Actividades y Transacciones)

- **Bloque / Tiempo estimado:** `2:30 - 3:40` *(1 min 10 s)*
- **Quién habla:** **José de Jesús Hernández Hernández (Jesús)**

### Diálogo exacto para leer en el audio

> «Gracias, Yaxiri. En el **Módulo 3, Clasificación Económica**, administramos el catálogo de giros comerciales de la tabla **`actividad`**, cuyo catálogo base comprende del 1 al 71.
>
> Al registrar un nuevo giro desde el formulario, el endpoint `/api/actividades` llama exclusivamente al procedimiento almacenado **`sp_insertar_actividad_segura`**. Dentro de una transacción con `START TRANSACTION`, este procedimiento verifica que el código `id_actividad` sea positivo y que no exista ni el mismo código ni la misma descripción; si detecta un duplicado, ejecuta `ROLLBACK` y rechaza el alta. Si todo es válido, inserta el registro y aplica `COMMIT`.
>
> Cuando actualizamos la descripción con el botón **Editar**, se invoca **`sp_actualizar_actividad`**, protegiendo nuevamente la unicidad del catálogo dentro de una transacción.
>
> Finalmente, para las bajas usamos **`sp_eliminar_actividad`**, que integra un `DECLARE EXIT HANDLER FOR 1451` y valida contra la tabla `establecimiento`. Como vemos en pantalla, si intentamos borrar la actividad número 1, que ya tiene establecimientos asociados, MySQL ejecuta `ROLLBACK` y bloquea la eliminación. En cambio, al eliminar nuestra actividad de prueba sin dependencias, el `COMMIT` se completa y se dispara el trigger **`trg_actividad_after_delete`**. Ahora continúa Yeshua con el Módulo 4.»

### Guía de grabación en pantalla para Angel (`2:30 - 3:40`)

> **Perfil activo requerido:** `Administrador`.

1. **`2:30 - 2:55` (Alta segura en `actividad`):**
   - En **`3. Clasificación Económica`**, llena el formulario **`Nuevo Giro Económico`**:
     - **Código de Actividad:** `9901`
     - **Descripción de la Actividad:** `Comercio al por mayor de equipo solar demo`
   - Presiona **`Guardar Actividad`**.
   - **Qué esperar:** Toast verde **`Registro de actividad económica`** (*«Actividad 9901 registrada correctamente.»*) y el KPI *Giros Económicos Registrados* aumenta en 1.
2. **`2:55 - 3:12` (Edición de actividad):**
   - En **`Buscar por descripción`**, escribe `equipo solar` para ubicar la fila `#9901`.
   - Haz clic en **`Editar`**, cambia la descripción a `Comercio al por mayor de paneles solares demo` y presiona **`Guardar Cambios`**.
   - **Qué esperar:** Toast verde **`Actualización de actividad económica`** y la tabla se actualiza.
3. **`3:12 - 3:28` (Prueba de blindaje referencial / error `1451`):**
   - Borra el texto del buscador para ver la actividad **`#1`** en la primera fila.
   - Haz clic en **`Eliminar`** en la fila `#1` → presiona **`Confirmar Eliminación`**.
   - **Qué esperar:** Alerta roja dentro del modal y toast rojo **`Baja de actividad económica`**: *«No se puede eliminar esta actividad (#1 - ...) porque tiene establecimientos registrados.»*
   - Presiona **`Cancelar`** para cerrar el modal.
4. **`3:28 - 3:40` (Baja controlada exitosa del registro de prueba):**
   - Filtra nuevamente por `paneles solares`, haz clic en **`Eliminar`** en la fila `#9901` y presiona **`Confirmar Eliminación`**.
   - **Qué esperar:** Toast verde **`Baja de actividad económica`** (*«Actividad 9901 (...) eliminada correctamente.»*).
   - Haz clic en **`4. Establecimientos`** en el menú lateral.

---

## Escena 4 — Módulo 4: Establecimientos Comerciales y Direcciones

- **Bloque / Tiempo estimado:** `3:40 - 4:55` *(1 min 15 s)*
- **Quién habla:** **Yéshua Flores Gerón (Yeshua)**

### Diálogo exacto para leer en el audio

> «Gracias, Jesús. El **Módulo 4, Establecimientos Comerciales**, es el núcleo operativo de SIACC, ya que integra las tablas `establecimiento`, `direccion` y `detalle_vialidad` con todos los catálogos anteriores.
>
> Todas las consultas y filtros por entidad, municipio, actividad o nombre se alimentan de nuestra vista **`vw_establecimientos_detalle`**, que realiza `INNER JOIN` entre `establecimiento`, `direccion`, `municipio` y `entidad`, más `LEFT JOIN` con `actividad` y `asentamiento`.
>
> Al pulsar **Registrar Establecimiento**, ejecutamos **`sp_registrar_establecimiento_completo`**. Este procedimiento transaccional valida todas las llaves foráneas antes de escribir —actividad, entidad, municipio, asentamiento y tipo de vialidad— y, si todas existen, inserta de forma atómica en `establecimiento`, `direccion` y `detalle_vialidad`. Si algo falla, un `EXIT HANDLER` revierte todo con `ROLLBACK`. Además, el alta dispara automáticamente **`trg_establecimiento_after_insert`**.
>
> Desde la tabla podemos abrir su **Ficha** para consultar el expediente completo, sus domicilios y hasta 4 vialidades de acceso mediante `sp_agregar_detalle_vialidad`. Al **Editar**, ejecutamos **`sp_actualizar_establecimiento`**, que actualiza establecimiento y dirección y dispara **`trg_establecimiento_after_update`**. Y al **Eliminar**, **`sp_eliminar_establecimiento`** borra en orden seguro `detalle_vialidad`, `direccion` y `establecimiento`, disparando **`trg_establecimiento_after_delete`**. Los dejo con Ari para ver la auditoría y los roles en vivo.»

### Guía de grabación en pantalla para Angel (`3:40 - 4:55`)

> **Perfil activo requerido:** `Administrador`.

1. **`3:40 - 3:55` (Consulta sobre `vw_establecimientos_detalle`):**
   - En **`4. Establecimientos`**, muestra la tabla cargada del directorio y aplica un filtro rápido en **`Entidad`** (`30 · Veracruz de Ignacio de la Llave`) y presiona **`Filtrar`** para que se vea la consulta con `JOIN` operando en vivo.
2. **`3:55 - 4:25` (Alta transaccional completa):**
   - Presiona el botón verde **`Registrar Establecimiento`**.
   - Llena los campos del modal:
     - **ID de Establecimiento:** `9901001` *(deja ID de Dirección vacío para que tome `9901001`)*
     - **Clave Estadística (CLEE):** `3008743111009901`
     - **Nombre Comercial:** `Distribuidora SIACC Demo`
     - **Razón Social:** `SIACC Comercial S.A. de C.V.`
     - **Actividad Económica:** selecciona la opción `1 · ...`
     - **Personal Ocupado:** `11 a 30 personas`
     - **Tipo de Unidad Económica:** `Fijo`
     - **Teléfono:** `2288123456`
     - **Correo Electrónico:** `contacto@siacc-demo.mx`
     - **Entidad Federativa:** `30 · Veracruz de Ignacio de la Llave` *(ya viene preseleccionada)*
     - **Municipio:** `87 · Xalapa`
     - **Asentamiento:** selecciona el primero disponible en el desplegable de Veracruz (o filtra `Centro`)
     - **Número Exterior:** `142-A`
     - **Código Postal:** `91000`
     - **Tipo de Vialidad:** selecciona el primero (ej. `AVENIDA` o `CALLE`)
     - **Nombre de la Vialidad:** `Av. Lázaro Cárdenas`
   - Presiona **`Guardar Establecimiento`**.
   - **Qué esperar:** Toast verde **`Registro de establecimiento`** y banner verde superior con botones **`Ver Ficha #9901001`**, **`Filtrar por nombre`** y **`Ver en Bitácora`**.
3. **`4:25 - 4:38` (Ficha y edición):**
   - Haz clic en **`Ver Ficha #9901001`** para mostrar 4 segundos el expediente, domicilio y vialidad de acceso; luego haz clic en **`Cerrar`**.
   - Haz clic en **`Filtrar por nombre`** en el banner para aislar la fila `#9901001`.
   - En esa fila, haz clic en **`Editar`**, cambia **Nombre Comercial** a `Distribuidora SIACC Veracruz` y **Teléfono** a `2288999999`, y presiona **`Guardar Cambios`**.
   - **Qué esperar:** Toast verde **`Actualización de establecimiento`** y la fila muestra el nuevo nombre.
4. **`4:38 - 4:55` (Baja controlada en cascada):**
   - En la barra de búsqueda **`Buscar`**, escribe `Distribuidora SIACC` (si se limpió el filtro) para ver `#9901001`.
   - Haz clic en **`Eliminar`** → en el modal **`Confirmar baja de establecimiento`** presiona **`Confirmar Eliminación`**.
   - **Qué esperar:** Toast verde **`Baja de establecimiento`** (*«Establecimiento 9901001 y sus registros dependientes eliminados correctamente.»*).

---

## Escena 5 — Roles DCL, Triggers, Bitácora en Vivo, Código SQL y Cierre

- **Bloque / Tiempo estimado:** `4:55 - 6:20` *(1 min 25 s)*
- **Quién habla:** **Ari**

### Diálogo exacto para leer en el audio

> «Gracias, Yeshua. Para cerrar, veamos la capa de seguridad **DCL** y nuestra **Bitácora de Auditoría** en tiempo real.
>
> En `database/siacc_roles.sql` definimos tres roles reales de MySQL 8: **`rol_consulta`** para `siacc_lector`, **`rol_operador`** para `siacc_capturista` y **`rol_admin`** para `siacc_admin`. Si cambiamos el selector **Perfil activo** a **Operador / Capturista** e intentamos abrir la **Bitácora de Auditoría**, MySQL rechaza la consulta con error de privilegios y el sistema muestra el aviso de permiso insuficiente, porque solo el administrador puede auditar y ejecutar bajas.
>
> Al volver al perfil **Administrador**, vemos automáticamente registrados en **`bitacora_auditoria`** todos los movimientos que acabamos de hacer en esta demostración: el **Alta**, la **Edición** y la **Baja** del establecimiento `9901001`, así como las bajas de `actividad`, `asentamiento` y `tipo_de_vialidad`, indicando el usuario real de base de datos `siacc_admin` y la fecha exacta. Al abrir **Ver detalle** en la edición, comparamos campo por campo el JSON de **`Valor Anterior`** contra **`Valor Nuevo`**, evidenciando el cambio de nombre y teléfono.
>
> Si pasamos brevemente al archivo **`database/siacc_procedural.sql`**, aquí vemos la implementación real de **`trg_establecimiento_after_update`** en `AFTER UPDATE ON establecimiento`, guardando `OLD` y `NEW` con `JSON_OBJECT`, `USER()` y `NOW()`; y más abajo, **`sp_registrar_establecimiento_completo`**, con su bloque `START TRANSACTION`, validaciones de llaves foráneas, `ROLLBACK` ante error y `COMMIT`.
>
> Con esto demostramos el funcionamiento integral de **SIACC**: lógica procedural transaccional, auditoría automática por triggers, control de roles DCL y los cuatro módulos operando en vivo sobre MySQL. Muchas gracias por su atención.»

### Guía de grabación en pantalla para Angel (`4:55 - 6:20`)

1. **`4:55 - 5:18` (Demostración de bloqueo DCL en vivo):**
   - En la barra superior, cambia **`Perfil activo`** de `Administrador` a **`Operador / Capturista`**.
   - Haz clic en **`Bitácora de Auditoría`** en el menú lateral (o en el botón **`Bitácora`** de la barra superior).
   - **Qué esperar:** Toast rojo **`Permiso insuficiente`** (*«El perfil «Operador / Capturista» no tiene permisos para ejecutar esta acción.»*) y el panel muestra **`Acceso restringido o sin datos`**.
2. **`5:18 - 5:50` (Bitácora en vivo y comparador `OLD` vs `NEW`):**
   - Cambia **`Perfil activo`** de regreso a **`Administrador`**. La bitácora recarga automáticamente.
   - Señala con el cursor los 6 movimientos recién generados en la parte superior de la tabla:
     - `Baja`, `Edición` y `Alta` en **Establecimientos** (`#9901001`) con actor `Administrador (siacc_admin)`.
     - `Baja` en **Actividades económicas** (`#9901`), **Asentamientos** (`#990101`) y **Tipos de vialidad** (`#9901`).
   - En la fila de **`Edición`** de `#9901001`, haz clic en **`Ver detalle`**.
   - **Qué esperar:** Se abre el modal **`Comparativo de Campos`** resaltando en amarillo/ámbar **`Modificado`** los campos `nom_estab` (`Distribuidora SIACC Demo` → `Distribuidora SIACC Veracruz`) y `telefono` (`2288123456` → `2288999999`).
   - Deja el modal visible unos 6 segundos y haz clic en **`Cerrar`**.
3. **`5:50 - 6:12` (Vista breve de código real en VS Code / MySQL Workbench):**
   - Cambia de ventana a **VS Code** con el archivo `database/siacc_procedural.sql` ya abierto:
     - Muestra primero **`trg_establecimiento_after_update`** (líneas **125–170**), señalando `AFTER UPDATE ON establecimiento`, `JSON_OBJECT` con `OLD` y `NEW`, `USER()` y `NOW()`.
     - Haz scroll o usa `Ctrl+G` a la línea **1155** para mostrar **`sp_registrar_establecimiento_completo`** (líneas **1155–1205** y **1355–1366**), señalando `DECLARE EXIT HANDLER FOR SQLEXCEPTION`, `START TRANSACTION`, validaciones y `COMMIT`.
4. **`6:12 - 6:20` (Cierre visual):**
   - Regresa a la ventana del navegador en `http://127.0.0.1:5000` mostrando la interfaz limpia de SIACC con la **Bitácora de Auditoría** y el indicador **`Sistema en línea`** mientras Ari concluye.

---

## Checklist Rápido para Grabación (Antes y Después de dar REC)

### 1. Preparación previa (antes de grabar)
- [ ] Confirmar que el servicio de **MySQL 8.0+** está encendido y tiene cargados `esquema_siacc.sql`, `database/siacc_procedural.sql` y `database/siacc_roles.sql`.
- [ ] Levantar el servidor Flask desde la raíz del proyecto:
  ```powershell
  python app.py
  ```
- [ ] Abrir `http://127.0.0.1:5000` en el navegador (zoom al `100%`, ocultar barra de marcadores para una captura más limpia) y verificar el badge verde **`Sistema en línea`**.
- [ ] Tener abierto **VS Code** en segundo plano con `database/siacc_procedural.sql` (listo en la línea 125) y `config/database.py` (opcional, línea 31).
- [ ] Confirmar que los IDs de prueba (`9901`, `990101`, `9901001`) no existan previamente en la BD (ver script de limpieza abajo).

### 2. Hoja de datos de prueba exactos (para copiar y pegar rápido)

| Módulo | Campo | Valor de prueba (Alta) | Valor editado (Update) |
| :--- | :--- | :--- | :--- |
| **Módulo 1** | Entidad / Rango `BETWEEN` | `30 · Veracruz`, Clave Inicial `80`, Clave Final `95` | *(Solo consulta)* |
| **Módulo 2 (Vialidad)** | ID / Descripción | `9901` / `Corredor Industrial Demo` | `Corredor Logístico Demo` |
| **Módulo 2 (Asentamiento)** | ID / Nombre / CP / Entidad | `990101` / `Parque Comercial Demo` / `91190` / `30 · Veracruz` | CP → `91194` |
| **Módulo 3 (Actividad)** | Código / Descripción | `9901` / `Comercio al por mayor de equipo solar demo` | `Comercio al por mayor de paneles solares demo` |
| **Módulo 3 (Blindaje 1451)** | Código en uso | Intentar eliminar actividad `#1` (debe rechazar) | *(No se elimina)* |
| **Módulo 4 (Establecimiento)** | ID Estab. / CLEE | `9901001` / `3008743111009901` | — |
| **Módulo 4 (Establecimiento)** | Nombre / Razón Social | `Distribuidora SIACC Demo` / `SIACC Comercial S.A. de C.V.` | Nombre → `Distribuidora SIACC Veracruz` |
| **Módulo 4 (Establecimiento)** | Teléfono / Correo | `2288123456` / `contacto@siacc-demo.mx` | Teléfono → `2288999999` |
| **Módulo 4 (Domicilio)** | Entidad / Mun. / Ext / CP / Vialidad | `30 · Veracruz` / `87 · Xalapa` / `142-A` / `91000` / `Av. Lázaro Cárdenas` | *(Se elimina en bloque 4)* |

### 3. Limpieza de la base de datos (si repites tomas o al terminar)
Durante el video todos los registros de prueba se eliminan desde la propia interfaz. Si necesitas repetir una toma a medias o limpiar los registros de prueba de `bitacora_auditoria` al finalizar, ejecuta en MySQL Workbench:

```sql
USE bd_asentamientos;

-- Limpieza segura de registros de prueba (solo si alguna toma quedó incompleta)
CALL sp_eliminar_establecimiento(9901001);
DELETE FROM actividad        WHERE id_actividad     = 9901;
DELETE FROM asentamiento     WHERE id_asentamiento  = 990101;
DELETE FROM tipo_de_vialidad WHERE id_tipo_vialidad = 9901;

-- Opcional: limpiar únicamente los registros de auditoría generados por los IDs de la demo
DELETE FROM bitacora_auditoria
WHERE id_registro IN ('9901001', '990101', '9901');
```
