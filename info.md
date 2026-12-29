# Appliance Card

Tarjeta de Home Assistant para **controlar y monitorizar lavadora y lavavajillas** (o cualquier electrodoméstico con Shelly Plug S, temporizador, selector de programa y programación automática).

<img src="https://raw.githubusercontent.com/figorr/appliance-card/main/docs/preview-light.png" width="340" alt="Appliance Card en tema claro"> <img src="https://raw.githubusercontent.com/figorr/appliance-card/main/docs/preview-dark.png" width="340" alt="Appliance Card en tema oscuro">

<img src="https://raw.githubusercontent.com/figorr/appliance-card/main/docs/preview-durations.png" width="340" alt="Editor de duraciones integrado"> <img src="https://raw.githubusercontent.com/figorr/appliance-card/main/docs/preview-scheduled.png" width="340" alt="Lavavajillas programada a hora fija">

## Incluye

- Gauge central informativo (no abre entidades): cuenta atrás restante y hora de fin cuando el temporizador está en marcha, `0h 00m` cuando está apagada o sin temporizador, estado programado (Hoy / Mañana / Horas) y estado no disponible.
- Selector de programa con la duración de cada uno y **píldora «Editar»** que abre un editor de duraciones integrado (`− / +` y edición numérica, Guardar / Cancelar). Solo escribe las entidades modificadas.
- Sección **Controles**: enchufe con potencia instantánea y **botón SwitchBot opcional** que se ilumina al pulsarlo; ambos ocupan todo el ancho, con el botón debajo del enchufe.
- Programación en dos bloques: **Programación mejores horas** (Hoy y Mañana, con icono de ahorro) y **Programación horaria** (tile «Horaria» y tile «Hora de encendido», con la hora junto al icono y la indicación «(para programación horaria)», que abre el diálogo nativo de Home Assistant).
- **Color de acento configurable**: 12 colores disponibles en el editor (o con `color:` en YAML); por defecto cada preset usa el suyo (azul, verde azulado o violeta) para distinguir varios electrodomésticos.
- Métricas 2×2: potencia, consumo diario, consumo mensual y ciclos del mes.
- Presets `lavadora` y `lavavajillas` (YAML mínimo: `type: custom:appliance-card`), modo **Personalizado** con generador de entidades por prefijo para añadir secadora, horno u otros electrodomésticos, título, icono y secciones configurables.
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

Para el lavavajillas:

```yaml
type: custom:appliance-card
preset: lavavajillas
```

Consulta el [README completo](https://github.com/figorr/appliance-card#readme) para ver todas las entidades, opciones y el banco de pruebas de desarrollo.
