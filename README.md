# Appliance Card

Tarjeta personalizada de Home Assistant para **controlar y monitorizar electrodomésticos** conectados a un enchufe inteligente (Shelly Plug S) con selector de programa, programación automática, consumos y editor de duraciones integrado. Incluye presets para **lavadora**, **lavavajillas** y **secadora**, además de un modo **Personalizado** para cualquier otro electrodoméstico y programas adicionales ilimitados.

- Elemento personalizado: `custom:appliance-card`
- Un único bundle: `dist/appliance-card.js` (incluye editor visual, estilos y traducciones; los iconos son MDI estándar de Home Assistant)
- Sin dependencias externas en tiempo de ejecución
- Idiomas: español, inglés y catalán (detección automática desde Home Assistant)

| Claro | Oscuro |
| --- | --- |
| ![Vista clara](docs/preview-light.png) | ![Vista oscura](docs/preview-dark.png) |

| Apagada (temporizador a 0) | Lavavajillas programada (Horaria) | Editor de duraciones |
| --- | --- | --- |
| ![Apagada](docs/preview-off.png) | ![Programada](docs/preview-scheduled.png) | ![Duraciones](docs/preview-durations.png) |

Preset Secadora (color ámbar), color personalizado y editor visual:

| Secadora (preset ámbar) | Color personalizado (rosa) | Editor visual (selector de color) |
| --- | --- | --- |
| ![Secadora](docs/preview-secadora.png) | ![Color personalizado](docs/preview-color.png) | ![Editor](docs/preview-editor.png) |

Secciones plegables (el estado se recuerda por usuario en todos sus dispositivos):

| Plegada (claro) | Plegada (oscuro) |
| --- | --- |
| ![Secciones plegadas](docs/preview-collapsed.png) | ![Secciones plegadas en tema oscuro](docs/preview-collapsed-dark.png) |

## Características

- **Cabecera** con logo degradado, título, subtítulo `Programa · duración` y píldora de estado (En marcha, Programada, En pausa, Apagada, No disponible).
- **Gauge central informativo** (no abre ninguna entidad) con anillo grande y texto proporcionado:
  - En marcha con temporizador: cuenta atrás del tiempo restante (actualización cada segundo), anillo de progreso y hora de fin (hoy/mañana).
  - En pausa: tiempo restante congelado.
  - Apagada o en marcha sin temporizador: muestra `0h 00m` / `Restante`; la cuenta atrás solo aparece cuando el temporizador está en marcha.
  - Programada: mejor hora (Hoy / Mañana) o próxima hora fija (Horas), calculando si es hoy o mañana.
  - La duración del programa seleccionado se sigue mostrando en la cabecera y en el selector de programa.
- **Selector de programa** segmentado con la duración de cada programa y una **píldora «Editar»** (icono de lápiz) que abre el editor de duraciones.
- **Editor de duraciones integrado**:
  - Se abre en un panel superpuesto dentro de la propia tarjeta, sin salir del dashboard.
  - Una fila por programa (`Normal`, `Express`, ...) con dos steppers: minutos (`− / +` de 1 en 1) y segundos (`− / +` de 5 en 5), además de edición numérica directa.
  - Los valores se ajustan automáticamente a los atributos `min`, `max` y `step` reales de cada `input_number`.
  - **Guardar** escribe únicamente las entidades modificadas con `input_number.set_value`; **Cancelar**, el fondo o `Escape` cierran descartando los cambios.
  - Los cambios afectan a los próximos inicios o selecciones de programa; el temporizador en curso no se modifica.
  - Mientras el panel está abierto, la tarjeta no se vuelve a renderizar aunque `hass` cambie: se conservan el foco y los valores en edición.
  - Se puede ocultar con `show_durations: false`.
- **Sección CONTROLES** (independiente de PROGRAMA, porque son controles manuales):
  - **Enchufe**: tile a ancho completo con estado, potencia instantánea y mini-interruptor; llamada optimista con `switch.turn_on` / `switch.turn_off`.
  - **Botón SwitchBot opcional** (`entities.boton`): una pulsación por toque que llama a `switch.turn_on` y **se ilumina temporalmente** (~2,5 s) al pulsarlo. Se muestra a ancho completo **debajo del enchufe**; si no se asigna entidad, no aparece, y si la entidad no está disponible, queda deshabilitado.
- **Programación** dividida en dos bloques diferenciados:
  - **Programación mejores horas** (icono de billete): tiles `Hoy` y `Mañana`, que activan/desactivan sus `input_boolean` para que la automatización elija la mejor hora.
  - **Programación horaria** (icono de reloj): tile `Horaria` y tile **Hora de encendido**, con la hora en grande junto al icono, el texto `(para programación horaria)` debajo del título y apertura del diálogo nativo de Home Assistant (`hass-more-info`) para cambiar la hora de inicio del `input_datetime`.
- **Secciones plegables con estado recordado por usuario**: pulsa la cabecera de **PROGRAMA**, **CONTROLES**, **PROGRAMACIÓN** o **CONSUMO** para plegarla o desplegarla. La cabecera sigue el mismo diseño que Ecowater Card / Air Purifier Card: título a la izquierda y, a la derecha, el botón chevron (28 px, fondo suave, `aria-expanded`) junto a una **píldora informativa** que aparece al plegar la sección: programa y duración en PROGRAMA, estado del enchufe y potencia en CONTROLES, programación activa o «Sin programación» en PROGRAMACIÓN y consumo de hoy (o la métrica disponible) en CONSUMO. Las acciones de la cabecera (como **Editar** en PROGRAMA) quedan junto al chevron. El estado se guarda al instante en el perfil de Home Assistant del usuario (`frontend/set_user_data` con la clave `appliance-card-sections:<clave>`) y en una caché de `localStorage` para aplicarlo sin parpadeo al recargar; se mantiene al cambiar de vista, al refrescar y entre el navegador y la app móvil. Orden de prioridad: último estado guardado por el usuario → `*_collapsed` de la configuración → desplegadas. Cada tarjeta usa por defecto su propia clave derivada del preset, la entidad principal **y la ruta de la vista actual** (`appliance-card-sections:<preset>:<entidad>:<ruta>`), así que plegar la lavadora en una vista no afecta a la misma lavadora en otra vista ni al lavavajillas: puedes tener una vista con secciones desplegadas para configurar y otra con secciones plegadas para solo consultar. Si quieres que varias tarjetas o vistas compartan estado, usa el mismo `storage_key` en todas ellas.
- **Presets integrados**: `lavadora` (azul, `mdi:washing-machine`), `lavavajillas` (verde azulado, `mdi:dishwasher`) y `secadora` (ámbar, `mdi:tumble-dryer`), cada uno con sus entidades y color propios, más `custom` (Personalizado, violeta) para cualquier otro electrodoméstico.
- **Color de acento configurable**: cada preset trae su color y se puede cambiar por cualquiera de los **12 colores** de la paleta (`color:` en YAML o selector de muestras en el editor) para que varios electrodomésticos no repitan color.
- **Consumo**: métricas 2×2 (potencia, consumo diario, consumo mensual y ciclos del mes) con apertura del historial al pulsar.
- **Actualización optimista** con timeout de seguridad (8 s), aviso descartable si falla una llamada (9 s) y confirmación «Duraciones guardadas» (2,6 s).
- **Diseño responsive** con *container queries* y soporte de tema claro/oscuro mediante las variables de Home Assistant.
- **Editor visual**: tipo de electrodoméstico (Lavadora, Lavavajillas, Secadora o Personalizado), título, icono, idioma, secciones visibles y todas las entidades agrupadas y plegables con autocompletado, estado actual y botón de restablecer. En modo **Personalizado** incluye un generador que rellena todas las entidades a partir de un prefijo (por ejemplo `horno`), y en **Otros programas** permite añadir nuevos programas con sus duraciones.
- **Programas ilimitados**: los programas salen de las opciones de `input_select.<prefijo>_programa`; añadir una opción nueva (por ejemplo `Delicados`) crea automáticamente su tile y, con sus dos `input_number` de duración, también su fila en el editor de duraciones.

## Instalación

### HACS (repositorio personalizado)

1. En Home Assistant, abre **HACS → ⋮ → Repositorios personalizados**.
2. Añade `https://github.com/figorr/appliance-card` como **Lovelace** (Panel / Dashboard).
3. Busca **Appliance Card**, instálala y recarga la interfaz.
4. Añade la tarjeta a tu dashboard (HACS registra el recurso automáticamente).

### Manual

1. Copia `dist/appliance-card.js` a `/config/www/appliance-card/`.
2. En **Ajustes → Paneles → Recursos**, añade:
   - URL: `/local/appliance-card/appliance-card.js?v=1`
   - Tipo: **JavaScript moderno (módulo)**
3. Recarga la interfaz (Ctrl/Cmd + Mayús + R).
4. Añade la tarjeta con `type: custom:appliance-card`.

## Uso

Configuración mínima (preset `lavadora` por defecto):

```yaml
type: custom:appliance-card
```

Lavavajillas:

```yaml
type: custom:appliance-card
preset: lavavajillas
```

Secadora (preset ámbar con `mdi:tumble-dryer` y entidades `*.secadora`):

```yaml
type: custom:appliance-card
preset: secadora
```

Con el botón SwitchBot asignado también al lavavajillas o a la secadora:

```yaml
type: custom:appliance-card
preset: secadora
entities:
  boton: switch.boton_secadora
```

Personalizado (sin valores por defecto; todas las entidades son explícitas):

```yaml
type: custom:appliance-card
preset: custom
title: Horno
icon: mdi:stove
entities:
  power: switch.horno
  timer: timer.horno_tiempo
  programa: input_select.horno_programa
  duracion_normal_min: input_number.horno_normal_duracion_min
  duracion_normal_seg: input_number.horno_normal_duracion_seg
```

### ¿Cómo añado otro electrodoméstico (horno, freidora, …)?

Los presets `lavadora`, `lavavajillas` y `secadora` son atajos cerrados con los IDs concretos de este patrón de nombres (`switch.<prefijo>`, `timer.<prefijo>_tiempo`, …); no hay un registro dinámico de tipos. Para cualquier otro electrodoméstico se usa **Personalizado** (`preset: custom`), que no impone valores por defecto y permite configurar título, icono, color y todas las entidades.

Para que no haya que escribirlas a mano, el editor visual incluye **Crear desde un prefijo** (solo visible en modo Personalizado): escribe el prefijo (por ejemplo `horno`) y pulsa **Rellenar entidades**; la tarjeta genera el mismo patrón de nombres que usan los presets:

| Campo | Valor generado para `horno` |
| --- | --- |
| `power` | `switch.horno` |
| `timer` | `timer.horno_tiempo` |
| `programa` | `input_select.horno_programa` |
| `auto_hoy` / `auto_manana` / `auto_horas` | `input_boolean.horno_auto_hoy` / `_auto_manana` / `_horas` |
| `hora` | `input_datetime.horno_horas` |
| `potencia` / `consumo_hoy` / `consumo_mes` | `sensor.horno_power` / `_consumo_diario` / `_consumo_mensual` |
| `ciclos_mes` | `counter.numero_hornos_mes` |
| `duracion_normal_min` / `_seg` y `duracion_express_min` / `_seg` | `input_number.horno_normal_duracion_min` / `_seg` y `input_number.horno_express_duracion_min` / `_seg` |

El botón SwitchBot no se rellena automáticamente (es opcional; si ya había uno asignado, se conserva). Si el título está vacío se propone el prefijo con la inicial en mayúsculas. Después puedes revisar y ajustar cualquier campo, cambiar el icono (por ejemplo `mdi:stove`) y elegir un color de acento distinto del violeta por defecto de Personalizado (por ejemplo `color: orange` o `color: pink`). Las entidades deben existir en Home Assistant con esos nombres o con los helpers equivalentes; la tarjeta solo las lee y escribe, no crea helpers ni automatizaciones.

Para que no se repitan colores entre electrodomésticos, cada tarjeta admite su propio `color`:

```yaml
type: custom:appliance-card
preset: secadora
color: pink
# o cualquier otro electrodoméstico personalizado:
# preset: custom
# title: Horno
# icon: mdi:stove
# entities:
#   power: switch.horno
#   ...
```

### Añadir más programas (Delicados, Algodón, Rápido 30°, …)

No hay un límite de dos programas: la tarjeta se adapta a los programas que tenga tu electrodoméstico. El nombre y el orden de los tiles salen de las **opciones** de `input_select.<prefijo>_programa` (p. ej. `input_select.lavadora_programa`), y la duración de cada uno de su par de `input_number`:

1. **Añade la opción al selector** en Home Assistant (Ajustes → Dispositivos y servicios → Ayudantes → `input_select.lavadora_programa` → Opciones), por ejemplo `Delicados`. El tile **Delicados** aparece automáticamente en la tarjeta, en la posición que le des en las opciones; si aún no tiene duraciones configuradas mostrará `—`.
2. **Configura sus duraciones** desde el editor de la tarjeta: *Entidades → Otros programas* → escribe el nombre (`Delicados`) y pulsa **Añadir programa**. La tarjeta crea las dos claves `duracion_delicados_min` y `duracion_delicados_seg` rellenadas con el patrón del electrodoméstico (`input_number.lavadora_delicados_duracion_min` y `..._seg`); puedes ajustar las entidades a mano si usas otros IDs (por ejemplo creando los helpers con esos nombres en HA).
3. También puedes hacerlo directamente en YAML:

```yaml
type: custom:appliance-card
preset: lavadora
entities:
  duracion_delicados_min: input_number.lavadora_delicados_duracion_min
  duracion_delicados_seg: input_number.lavadora_delicados_duracion_seg
```

Reglas del `<slug>`: se calcula a partir del texto de la opción en minúsculas, sin acentos, sustituyendo espacios y símbolos por `_` (`Rápido 30°` → `rapido_30`, `Algodón + Prendas` → `algodon_prendas`). El editor aplica la misma regla al añadir el programa. Las duraciones se editan luego con la píldora **Editar**, igual que `Normal` y `Express`.

> La tarjeta solo muestra y edita las duraciones; para que un programa nuevo use su duración al iniciarse, la automatización o el flujo de Node-RED debe leer los `input_number` correspondientes (la tarjeta no modifica flujos ni automatizaciones).

![Editor: Otros programas](docs/preview-programs.png)

## Opciones

| Opción | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `preset` | `lavadora` \| `lavavajillas` \| `secadora` \| `custom` | `lavadora` | Rellena las entidades con los IDs de tu instalación. `custom` (Personalizado) no aplica valores por defecto. |
| `title` | string | nombre del preset | Título de la cabecera. |
| `icon` | string | icono del preset | Icono MDI, por ejemplo `mdi:washing-machine`. |
| `color` | string | color del preset | Color de acento: `blue`, `teal`, `violet`, `green`, `lime`, `amber`, `orange`, `red`, `pink`, `indigo`, `cyan` o `slate`. Si se omite se usa el del preset. |
| `language` | `auto` \| `es` \| `en` \| `ca` | `auto` | Idioma. `auto` sigue el idioma de Home Assistant. |
| `show_programs` | boolean | `true` | Muestra el selector de programa y las duraciones. |
| `show_durations` | boolean | `true` | Muestra la píldora **Editar** y permite abrir el editor de duraciones. |
| `show_controls` | boolean | `true` | Muestra los tiles de enchufe y botón. |
| `show_schedule` | boolean | `true` | Muestra la programación (Hoy / Mañana y Horaria / Hora de encendido). |
| `show_energy` | boolean | `true` | Muestra las métricas de consumo. |
| `programs_collapsed` | boolean | `false` | Si es `true`, la sección PROGRAMA empieza plegada (hasta que el usuario la despliegue). |
| `controls_collapsed` | boolean | `false` | Si es `true`, la sección CONTROLES empieza plegada. |
| `schedule_collapsed` | boolean | `false` | Si es `true`, la sección PROGRAMACIÓN empieza plegada. |
| `energy_collapsed` | boolean | `false` | Si es `true`, la sección CONSUMO empieza plegada. |
| `storage_key` | string | automático por tarjeta y vista | Clave del estado recordado de secciones. Por defecto se deriva del preset, la entidad principal y la ruta de la vista (`appliance-card-sections:<preset>:<entidad>:<ruta de la vista>`), de modo que la misma tarjeta en dos vistas distintas recuerda estados independientes; si se indica, se usa `appliance-card-sections:<storage_key>` y varias tarjetas o vistas con la misma clave comparten plegado. |
| `entities` | objeto | según preset | Sobrescribe cualquier entidad del preset. Un valor vacío (`""`) desactiva esa función. |

### Entidades

| Clave | Dominio | Prefijo `lavadora` | Prefijo `lavavajillas` | Prefijo `secadora` | Uso |
| --- | --- | --- | --- | --- | --- |
| `power` | `switch` | `switch.lavadora` | `switch.lavavajillas` | `switch.secadora` | Enchufe Shelly Plug S. |
| `boton` | `switch` | `switch.boton_lavadora` | *(vacío)* | *(vacío)* | Botón SwitchBot opcional. |
| `timer` | `timer` | `timer.lavadora_tiempo` | `timer.lavavajillas_tiempo` | `timer.secadora_tiempo` | Temporizador del ciclo. |
| `programa` | `input_select` | `input_select.lavadora_programa` | `input_select.lavavajillas_programa` | `input_select.secadora_programa` | Selector de programa. |
| `auto_hoy` | `input_boolean` | `input_boolean.lavadora_auto_hoy` | `input_boolean.lavavajillas_auto_hoy` | `input_boolean.secadora_auto_hoy` | Programación mejor hora hoy. |
| `auto_manana` | `input_boolean` | `input_boolean.lavadora_auto_manana` | `input_boolean.lavavajillas_auto_manana` | `input_boolean.secadora_auto_manana` | Programación mejor hora mañana. |
| `auto_horas` | `input_boolean` | `input_boolean.lavadora_horas` | `input_boolean.lavavajillas_horas` | `input_boolean.secadora_horas` | Programación a hora fija. |
| `hora` | `input_datetime` | `input_datetime.lavadora_horas` | `input_datetime.lavavajillas_horas` | `input_datetime.secadora_horas` | Hora de encendido para la programación horaria. |
| `potencia` | `sensor` | `sensor.lavadora_power` | `sensor.lavavajillas_power` | `sensor.secadora_power` | Potencia instantánea (W). |
| `consumo_hoy` | `sensor` | `sensor.lavadora_consumo_diario` | `sensor.lavavajillas_consumo_diario` | `sensor.secadora_consumo_diario` | Consumo diario (kWh). |
| `consumo_mes` | `sensor` | `sensor.lavadora_consumo_mensual` | `sensor.lavavajillas_consumo_mensual` | `sensor.secadora_consumo_mensual` | Consumo mensual (kWh). |
| `ciclos_mes` | `counter` | `counter.numero_lavadoras_mes` | `counter.numero_lavavajillas_mes` | `counter.numero_secadoras_mes` | Ciclos del mes. |
| `duracion_<programa>_min` | `input_number` | `input_number.lavadora_<programa>_duracion_min` | `input_number.lavavajillas_<programa>_duracion_min` | `input_number.secadora_<programa>_duracion_min` | Minutos del programa. |
| `duracion_<programa>_seg` | `input_number` | `input_number.lavadora_<programa>_duracion_seg` | `input_number.lavavajillas_<programa>_duracion_seg` | `input_number.secadora_<programa>_duracion_seg` | Segundos del programa. |

Los presets incluyen `normal` y `express` como programas con duración editable. Si tu `input_select` tiene más opciones, añade los programas desde el editor (**Otros programas → Añadir programa**) o las claves `duracion_<slug>_min` y `duracion_<slug>_seg` en `entities:`; el `<slug>` se calcula pasando el nombre de la opción a minúsculas, sin acentos y con `_` en lugar de espacios. Ver [Añadir más programas](#añadir-más-programas-delicados-algodón-rápido-30-).

### Cómo funciona

- La tarjeta **no modifica** automatizaciones ni flujos de Node-RED: solo lee el estado de las entidades existentes y llama a servicios estándar de Home Assistant (`switch.turn_on` / `turn_off`, `input_select.select_option`, `input_boolean.turn_on` / `turn_off` e `input_number.set_value`).
- La exclusividad entre `Hoy`, `Mañana` y `Horas`, el cálculo de la mejor hora y el apagado del botón SwitchBot siguen gestionándose en tus automatizaciones o en Node-RED.
- Los tiles de programación envían `turn_on` o `turn_off` según su estado actual; si tu automatización cambia los otros modos, la tarjeta reflejará el estado real en cuanto Home Assistant lo publique.
- El estado del botón SwitchBot se considera disponible mientras la entidad exista y no esté `unavailable`/`unknown` (los `switch` de plantilla suelen permanecer en `off`; por eso el brillo al pulsarlo es local).
- La edición de duraciones escribe los `input_number`; tus flujos existentes ya los leen al iniciar o seleccionar un programa.

## Editor visual

El editor visual permite configurar todo sin tocar YAML:

- **Tipo de electrodoméstico**: al cambiar a `custom` se conservan las entidades resueltas actuales; al volver a un preset se restablecen sus valores.
- **Apariencia**: título, icono, **color de acento** (12 muestras; la activa indica el color del preset si no hay override) e idioma (el editor se reconstruye al cambiar de idioma). Al cambiar a un preset con nombre se restablece su color.
- **Secciones visibles**: interruptores para `show_programs`, `show_durations`, `show_controls`, `show_schedule` y `show_energy`.
- **Secciones plegadas al abrir**: interruptores para `programs_collapsed`, `controls_collapsed`, `schedule_collapsed` y `energy_collapsed`, y campo **Clave de estado recordado** (`storage_key`) en Apariencia. Si se deja vacío, cada tarjeta recuerda su estado según el tipo de electrodoméstico, la entidad principal y la vista; si escribes la misma clave en varias tarjetas o vistas, compartirán el plegado. Si editas un `*_collapsed`, se descarta solo la preferencia recordada de esa sección para que el nuevo valor por defecto se aplique de inmediato.
- **Entidades**: grupos plegables (Principal, Programa y duraciones, Otros programas, Programación, Consumo y uso) con sugerencias del dominio, estado actual de la entidad, aviso si no existe y valor por defecto del preset.
- **Otros programas**: grupo siempre disponible (cuando hay selector de programa) para añadir nuevos programas con sus duraciones; genera automáticamente `duracion_<slug>_min` y `duracion_<slug>_seg` con el patrón del electrodoméstico y avisa si el programa ya está configurado o el nombre está vacío.
- **Crear desde un prefijo** (solo en Personalizado): rellena las entidades estándar a partir de un prefijo; conserva el botón SwitchBot si ya estaba asignado y propone título si está vacío.
- **Restablecer entidades del preset**: elimina el bloque `entities:` para volver a los valores del preset.

## Cambios recientes

- **v1.9.0**
  - **Cabeceras plegables homogéneas con Ecowater Card / Air Purifier Card**: el botón chevron pasa a la zona derecha (28 px, fondo suave, `aria-expanded`) y, al plegar una sección, aparece a su izquierda una **píldora de resumen** con icono y color por sección: PROGRAMA (`Normal · 1 h 30 min`), CONTROLES (`Encendida · 1846 W`, `Apagada`, `No disponible`, `Pulsando…`), PROGRAMACIÓN (resumen de la programación activa o «Sin programación») y CONSUMO (`Consumo hoy · 1,40 kWh`, o la métrica disponible). Las píldoras son texto no interactivo y se truncan con puntos suspensivos si no caben; toda la cabecera sigue siendo pulsable y `Editar` queda dentro del grupo derecho junto al chevron.
- **v1.8.0**
  - **Estado plegado independiente por vista**: la clave automática incluye ahora la ruta de la vista actual (`appliance-card-sections:<preset>:<entidad>:<ruta>`), así que la misma tarjeta configurada en dos vistas distintas (o en dashboards distintos) recuerda su plegado por separado. Al navegar entre vistas dentro de Home Assistant (`location-changed`) la tarjeta cambia de clave si es necesario y aplica el estado de la nueva vista.
  - Un `storage_key` explícito sigue compartiendo estado entre las tarjetas o vistas que usen la misma clave.
- **v1.7.0**
  - **Secciones plegables**: PROGRAMA, CONTROLES, PROGRAMACIÓN y CONSUMO se pliegan o despliegan pulsando su cabecera (botón con chevron y `aria-expanded`); al plegarse se oculta su contenido y el aviso de la cabecera cambia entre «Ocultar …» y «Mostrar …».
  - **Estado recordado por usuario**: se guarda en los datos de frontend de Home Assistant (`frontend/get_user_data` / `frontend/set_user_data`) con caché en `localStorage`, así que se mantiene al cambiar de vista, refrescar y entre el navegador y la app móvil. Clave automática por tarjeta (`appliance-card-sections:<preset>:<entidad principal>`) o compartida con `storage_key`.
  - Nuevas opciones `programs_collapsed`, `controls_collapsed`, `schedule_collapsed` y `energy_collapsed` (y sus interruptores en el editor) para elegir qué secciones empiezan plegadas; `getCardSize()` tiene en cuenta las secciones plegadas.
- **v1.6.0**
  - Nuevo preset **Secadora** (`preset: secadora`) con entidades `*.secadora`, icono `mdi:tumble-dryer` y color ámbar por defecto; aparece entre Lavadora, Lavavajillas y Personalizado.
  - Grupo **Otros programas** siempre visible en el editor (justo después de Programa y duraciones) con un formulario **Añadir programa** que crea `duracion_<slug>_min` y `duracion_<slug>_seg` con el patrón del electrodoméstico, valida duplicados y aplica la misma regla de slug que las opciones del selector.
  - Documentación de cómo añadir más programas (Delicados, Algodón, Rápido 30°, …) usando las opciones del `input_select`.
- **v1.5.0**
  - Los controles de **Enchufe** y **Botón** pasan a estar bajo su propio título de sección **CONTROLES**, entre PROGRAMA y PROGRAMACIÓN, con el mismo estilo de cabecera que el resto de secciones.
- **v1.4.0**
  - El tile del **enchufe** ocupa siempre el ancho completo de la tarjeta y el botón **SwitchBot**, cuando existe, se coloca debajo con el mismo ancho (apilados en vertical en lugar de repartidos en dos columnas).
- **v1.3.0**
  - El tile de la hora de encendido muestra la hora en grande **junto al icono** (a su derecha) y, debajo del título `Hora de encendido`, la indicación `(para programación horaria)` con el mismo estilo que la descripción de `Horaria`.
  - Traducciones: en `Start time` / `(for time scheduling)`; ca `Hora d'encesa` / `(per a programació horària)`.
- **v1.2.0**
  - El tile `Horas` pasa a llamarse `Horaria` (en: `Fixed time`; ca: `Horària`).
  - Nueva opción `color` con 12 colores de acento y selector de muestras en el editor; por defecto cada preset conserva su color.
- **v1.1.0**
  - Gauge central más grande (172 px), proporcionado con el texto interior, y **solo informativo**: ya no abre la entidad `timer`.
  - Sin temporizador en marcha el gauge muestra `0h 00m` / `Restante`; la cuenta atrás aparece únicamente cuando el temporizador está activo o en pausa.
  - Programación separada en dos bloques: **Programación mejores horas** (Hoy y Mañana, con icono de ahorro) y **Programación horaria** (Horaria y Hora de encendido en formato tile).
  - Modo **Personalizado** (antes «Electrodoméstico» en el selector) con generador de entidades por prefijo para añadir secadora, horno u otros electrodomésticos.

## Desarrollo

Requisitos: Node.js 22+.

```bash
npm install
npm run build      # genera dist/appliance-card.js
npm run lint       # ESLint 9
npm test           # tests unitarios con node --test
npm run dev        # banco de pruebas en http://127.0.0.1:8765/dev/
```

El banco de pruebas (`dev/index.html` + `dev/harness.js`) simula Home Assistant y `<ha-icon>` con los iconos de `dev/icons.json` (se regeneran con `node scripts/fetch-dev-icons.mjs`). Ejecuta `npm run build` antes de abrir el servidor de desarrollo. Parámetros útiles:

- `scenario`: `running`, `paused`, `off`, `scheduled_hoy`, `scheduled_manana`, `scheduled_horas`, `scheduled_horas_late`, `unavailable`, `error`, `empty`.
- `preset`: `lavadora`, `lavavajillas`, `secadora`, `custom`.
- `theme`: `light`, `dark`; `lang`: `es`, `en`, `ca`.
- `view=editor` muestra el editor visual; `edit=1` abre el editor de duraciones; `live=1` simula actualizaciones constantes de `hass`; `hide=programs,controls,...` oculta secciones.

Estructura del proyecto:

```text
src/
  appliance-card.js          tarjeta (custom:appliance-card)
  appliance-card-editor.js   editor visual (appliance-card-editor)
  config.js                  normalización de configuración y presets
  constants.js               presets, entidades, tiempos y versiones
  format.js                  formato de números, duraciones y fechas
  logic.js                   modelo de vista, temporizador, duraciones y programación
  translations.js            carga de idiomas y helper t()
  translations/{es,en,ca}.json
  styles.js                  CSS de la tarjeta y del editor
tests/                       tests unitarios (config, format, logic, translations)
dev/                         banco de pruebas local
scripts/                     servidor de desarrollo, iconos y versión
```

## Publicación

Cada push a `main` ejecuta ESLint, tests y build (workflow **Lint & Test**) y publica la release con `semantic-release`: actualiza la versión en `package.json`, `package-lock.json`, `hacs.json` y `src/constants.js`, genera `CHANGELOG.md` y adjunta `dist/appliance-card.js` y `appliance-card.zip` (estructura HACS) a la release de GitHub.

## Licencia

MIT
