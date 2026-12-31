# Appliance Card

Tarjeta de Home Assistant para **controlar y monitorizar lavadora, lavavajillas y secadora** (o cualquier electrodoméstico con Shelly Plug S, temporizador, selector de programa y programación automática).

<img src="https://raw.githubusercontent.com/figorr/appliance-card/main/docs/preview-light.png" width="340" alt="Appliance Card en tema claro"> <img src="https://raw.githubusercontent.com/figorr/appliance-card/main/docs/preview-dark.png" width="340" alt="Appliance Card en tema oscuro">

<img src="https://raw.githubusercontent.com/figorr/appliance-card/main/docs/preview-durations.png" width="340" alt="Editor de duraciones integrado"> <img src="https://raw.githubusercontent.com/figorr/appliance-card/main/docs/preview-scheduled.png" width="340" alt="Lavavajillas programada a hora fija">

## Incluye

- **Secciones plegables con estado recordado por usuario**: pulsa la cabecera de PROGRAMA, CONTROLES, PROGRAMACIÓN o CONSUMO para plegarla o desplegarla. Al plegar aparece a la derecha, junto al botón chevron, una píldora con el resumen de la sección (programa y duración, estado del enchufe y potencia, programación activa o consumo de hoy), con el mismo diseño que Ecowater Card / Air Purifier Card. El estado se guarda en el perfil de Home Assistant del usuario y en una caché local, y se mantiene al cambiar de vista, al refrescar y entre el navegador y la app móvil. Cada tarjeta recuerda su propio estado **de forma independiente en cada vista** (la misma tarjeta en dos vistas puede estar desplegada en una y plegada en otra; o compártelo con `storage_key`) y puedes elegir qué secciones empiezan plegadas con `programs_collapsed`, `controls_collapsed`, `schedule_collapsed` y `energy_collapsed`.
- Gauge central informativo (no abre entidades): cuenta atrás restante y hora de fin cuando el temporizador está en marcha, `0h 00m` cuando está apagada o sin temporizador, estado programado (Hoy / Mañana / Horas) y estado no disponible.
- Selector de programa con la duración de cada uno y **píldora «Editar»** que abre un editor de duraciones integrado (`− / +` y edición numérica, Guardar / Cancelar). Solo escribe las entidades modificadas.
- Sección **Controles**: enchufe con potencia instantánea y **botón SwitchBot opcional** que se ilumina al pulsarlo; ambos ocupan todo el ancho, con el botón debajo del enchufe.
- Programación en dos bloques: **Programación mejores horas** (Hoy y Mañana, con icono de ahorro) y **Programación horaria** (tile «Horaria» y tile «Hora de encendido», con la hora junto al icono y la indicación «(para programación horaria)», que abre el diálogo nativo de Home Assistant).
- **Color de acento configurable**: 12 colores disponibles en el editor (o con `color:` en YAML); por defecto cada preset usa el suyo (lavadora azul, lavavajillas verde azulado, secadora ámbar, personalizado violeta) para distinguir varios electrodomésticos.
- Métricas 2×2: potencia, consumo diario, consumo mensual y ciclos del mes.
- Presets `lavadora`, `lavavajillas` y `secadora` (YAML mínimo: `type: custom:appliance-card`), modo **Personalizado** con generador de entidades por prefijo para horno u otros electrodomésticos, título, icono, color y secciones configurables.
- **Programas ilimitados**: añade opciones al `input_select` del electrodoméstico y sus duraciones desde el editor (**Otros programas → Añadir programa**) o en `entities:` (`duracion_<slug>_min` / `_seg`).
- Editor visual con grupos plegables, autocompletado de entidades y estado actual.
- Traducciones en español, inglés y catalán; tema claro/oscuro y diseño adaptable al ancho de la tarjeta.
- No modifica automatizaciones ni flujos de Node-RED: solo lee y escribe las entidades existentes.

## Instalación

1. Añade este repositorio como repositorio personalizado en HACS (categoría **Lovelace** / **Dashboard**).
2. Instala **Appliance Card** y recarga Home Assistant.
3. Añade una tarjeta:

```yaml
type: custom:appliance-card
```

Para el lavavajillas o la secadora:

```yaml
type: custom:appliance-card
preset: lavavajillas
# preset: secadora
```

Consulta el [README completo](https://github.com/figorr/appliance-card#readme) para ver todas las entidades, opciones y el banco de pruebas de desarrollo.
