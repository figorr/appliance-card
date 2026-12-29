# Appliance Card

Tarjeta personalizada de Home Assistant para **controlar y monitorizar electrodomésticos** conectados a un enchufe inteligente (Shelly Plug S) con selector de programa, programación automática, consumos y editor de duraciones integrado. Incluye presets para **lavadora** y **lavavajillas**.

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

Color de acento personalizado y editor visual:

| Color personalizado (rosa) | Editor visual (selector de color) |
| --- | --- |
| ![Color personalizado](docs/preview-color.png) | ![Editor](docs/preview-editor.png) |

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
- **Color de acento configurable**: cada preset trae su color (Lavadora azul, Lavavajillas verde azulado, Personalizado violeta) y se puede cambiar por cualquiera de los **12 colores** de la paleta (`color:` en YAML o selector de muestras en el editor) para que varios electrodomésticos no repitan color.
- **Consumo**: métricas 2×2 (potencia, consumo diario, consumo mensual y ciclos del mes) con apertura del historial al pulsar.
- **Actualización optimista** con timeout de seguridad (8 s), aviso descartable si falla una llamada (9 s) y confirmación «Duraciones guardadas» (2,6 s).
- **Diseño responsive** con *container queries* y soporte de tema claro/oscuro mediante las variables de Home Assistant.
- **Editor visual**: tipo de electrodoméstico (Lavadora, Lavavajillas o Personalizado), título, icono, idioma, secciones visibles y todas las entidades agrupadas y plegables con autocompletado, estado actual y botón de restablecer. En modo **Personalizado** incluye un generador que rellena todas las entidades a partir de un prefijo (por ejemplo `secadora`).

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

Con el botón SwitchBot asignado también al lavavajillas:

```yaml
type: custom:appliance-card
preset: lavavajillas
entities:
  boton: switch.boton_lavavajillas
```

Personalizado (sin valores por defecto; todas las entidades son explícitas):

```yaml
type: custom:appliance-card
preset: custom
title: Secadora
icon: mdi:tumble-dryer
entities:
  power: switch.secadora
  timer: timer.secadora_tiempo
  programa: input_select.secadora_programa
  duracion_normal_min: input_number.secadora_normal_duracion_min
  duracion_normal_seg: input_number.secadora_normal_duracion_seg
```

### ¿Cómo añado otro electrodoméstico (secadora, horno, …)?

Los presets `lavadora` y `lavavajillas` son atajos cerrados con los IDs concretos de esta instalación; no hay un registro dinámico de tipos. Para cualquier otro electrodoméstico se usa **Personalizado** (`preset: custom`), que no impone valores por defecto y permite configurar título, icono y todas las entidades.

Para que no haya que escribirlas a mano, el editor visual incluye **Crear desde un prefijo** (solo visible en modo Personalizado): escribe el prefijo (por ejemplo `secadora`) y pulsa **Rellenar entidades**; la tarjeta genera el mismo patrón de nombres que usan los presets:

| Campo | Valor generado para `secadora` |
| --- | --- |
| `power` | `switch.secadora` |
| `timer` | `timer.secadora_tiempo` |
| `programa` | `input_select.secadora_programa` |
| `auto_hoy` / `auto_manana` / `auto_horas` | `input_boolean.secadora_auto_hoy` / `_auto_manana` / `_horas` |
| `hora` | `input_datetime.secadora_horas` |
| `potencia` / `consumo_hoy` / `consumo_mes` | `sensor.secadora_power` / `_consumo_diario` / `_consumo_mensual` |
| `ciclos_mes` | `counter.numero_secadoras_mes` |
| `duracion_normal_min` / `_seg` y `duracion_express_min` / `_seg` | `input_number.secadora_normal_duracion_min` / `_seg` y `input_number.secadora_express_duracion_min` / `_seg` |

El botón SwitchBot no se rellena automáticamente (es opcional; si ya había uno asignado, se conserva). Si el título está vacío se propone el prefijo con la inicial en mayúsculas. Después puedes revisar y ajustar cualquier campo, cambiar el icono (por ejemplo `mdi:tumble-dryer`) y elegir un color de acento distinto del violeta por defecto de Personalizado (por ejemplo `color: pink` o `color: green`). Las entidades deben existir en Home Assistant con esos nombres o con los helpers equivalentes; la tarjeta solo las lee y escribe, no crea helpers ni automatizaciones.

Para que no se repitan colores entre electrodomésticos, cada tarjeta admite su propio `color`:

```yaml
type: custom:appliance-card
preset: lavavajillas
title: Secadora
icon: mdi:tumble-dryer
color: pink
entities:
  power: switch.secadora
  # ...
```

## Opciones

| Opción | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `preset` | `lavadora` \| `lavavajillas` \| `custom` | `lavadora` | Rellena las entidades con los IDs de tu instalación. `custom` (Personalizado) no aplica valores por defecto. |
| `title` | string | nombre del preset | Título de la cabecera. |
| `icon` | string | icono del preset | Icono MDI, por ejemplo `mdi:washing-machine`. |
| `color` | string | color del preset | Color de acento: `blue`, `teal`, `violet`, `green`, `lime`, `amber`, `orange`, `red`, `pink`, `indigo`, `cyan` o `slate`. Si se omite se usa el del preset. |
| `language` | `auto` \| `es` \| `en` \| `ca` | `auto` | Idioma. `auto` sigue el idioma de Home Assistant. |
| `show_programs` | boolean | `true` | Muestra el selector de programa y las duraciones. |
| `show_durations` | boolean | `true` | Muestra la píldora **Editar** y permite abrir el editor de duraciones. |
| `show_controls` | boolean | `true` | Muestra los tiles de enchufe y botón. |
| `show_schedule` | boolean | `true` | Muestra la programación (Hoy / Mañana y Horaria / Hora de encendido). |
| `show_energy` | boolean | `true` | Muestra las métricas de consumo. |
| `entities` | objeto | según preset | Sobrescribe cualquier entidad del preset. Un valor vacío (`""`) desactiva esa función. |

### Entidades

| Clave | Dominio | Prefijo `lavadora` | Prefijo `lavavajillas` | Uso |
| --- | --- | --- | --- | --- |
| `power` | `switch` | `switch.lavadora` | `switch.lavavajillas` | Enchufe Shelly Plug S. |
| `boton` | `switch` | `switch.boton_lavadora` | *(vacío)* | Botón SwitchBot opcional. |
| `timer` | `timer` | `timer.lavadora_tiempo` | `timer.lavavajillas_tiempo` | Temporizador del ciclo. |
| `programa` | `input_select` | `input_select.lavadora_programa` | `input_select.lavavajillas_programa` | Selector de programa. |
| `auto_hoy` | `input_boolean` | `input_boolean.lavadora_auto_hoy` | `input_boolean.lavavajillas_auto_hoy` | Programación mejor hora hoy. |
| `auto_manana` | `input_boolean` | `input_boolean.lavadora_auto_manana` | `input_boolean.lavavajillas_auto_manana` | Programación mejor hora mañana. |
| `auto_horas` | `input_boolean` | `input_boolean.lavadora_horas` | `input_boolean.lavavajillas_horas` | Programación a hora fija. |
| `hora` | `input_datetime` | `input_datetime.lavadora_horas` | `input_datetime.lavavajillas_horas` | Hora de encendido para la programación horaria. |
| `potencia` | `sensor` | `sensor.lavadora_power` | `sensor.lavavajillas_power` | Potencia instantánea (W). |
| `consumo_hoy` | `sensor` | `sensor.lavadora_consumo_diario` | `sensor.lavavajillas_consumo_diario` | Consumo diario (kWh). |
| `consumo_mes` | `sensor` | `sensor.lavadora_consumo_mensual` | `sensor.lavavajillas_consumo_mensual` | Consumo mensual (kWh). |
| `ciclos_mes` | `counter` | `counter.numero_lavadoras_mes` | `counter.numero_lavavajillas_mes` | Ciclos del mes. |
| `duracion_<programa>_min` | `input_number` | `input_number.lavadora_<programa>_duracion_min` | `input_number.lavavajillas_<programa>_duracion_min` | Minutos del programa. |
| `duracion_<programa>_seg` | `input_number` | `input_number.lavadora_<programa>_duracion_seg` | `input_number.lavavajillas_<programa>_duracion_seg` | Segundos del programa. |

Los presets incluyen `normal` y `express` como programas con duración editable. Si tu `input_select` tiene más opciones, añade las claves `duracion_<slug>_min` y `duracion_<slug>_seg` en `entities:` (el editor las muestra en el grupo **Otros programas**); el `<slug>` se calcula pasando el nombre de la opción a minúsculas, sin acentos y con `_` en lugar de espacios.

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
- **Entidades**: grupos plegables (Principal, Programa y duraciones, Programación, Consumo y uso, Otros programas) con sugerencias del dominio, estado actual de la entidad, aviso si no existe y valor por defecto del preset.
- **Crear desde un prefijo** (solo en Personalizado): rellena las entidades estándar a partir de un prefijo; conserva el botón SwitchBot si ya estaba asignado y propone título si está vacío.
- **Restablecer entidades del preset**: elimina el bloque `entities:` para volver a los valores del preset.

## Cambios recientes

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
- `preset`: `lavadora`, `lavavajillas`, `custom`.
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
