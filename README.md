**Español** · [English](README.en.md)

# @taishods/core

*Coherencia que escala.*

El Core de TaishoDS: el CSS del sistema, los tokens y el JavaScript de comportamiento, para
usar en cualquier página HTML. Gratis, licencia MIT. Sin Svelte, sin React.

Hay dos formas de tenerlo en tu proyecto. Son el mismo Core y se puede pasar de una a otra en cualquier momento.

## 1. Por CDN: tres líneas

Es la más corta, no instala nada. La versión va fija en la URL:

```html
<link rel="stylesheet" href="https://taisho.design/core/0.18.0/taisho.tokens.css" integrity="sha384-YGAKtb+gLWx152N47m5bWgmYYuSIOTAwT7WFGm2cau1VYphhRMTepbaP/w2sbV+7" crossorigin="anonymous">
<link rel="stylesheet" href="https://taisho.design/core/0.18.0/taisho.full.css" integrity="sha384-n7idH+fB3L8usZ4k1O6AdvTnewOnwSR8JXdsrVOgAc5C0n+XkBXbu0Ht5155AYjw" crossorigin="anonymous">
<script type="module" src="https://taisho.design/core/0.18.0/taisho.core.js" integrity="sha384-3lTXGw4R3W+0Gxjr3BiexXfD7EdNwbwi8KVT8tCEBw6Lf8ry0qongJZtrNTf073G" crossorigin="anonymous"></script>
```

El orden importa: primero el tema, que define las variables; después el CSS del sistema, que las
consulta; al final el JS, que se inicializa solo. Las clases se escriben con la llave `ts` en el
mismo elemento: `class="ts button size-md variant-primary"`.

## 2. Con este paquete: tu marca en el CSS

Para que el CSS lleve tus colores y fuentes, y sólo las clases que se usan, se instala el paquete y
se corre el comando `taisho` desde la raíz de tu proyecto (Node 26 o más nuevo):

```bash
npm i -D @taishods/core
npx taisho init       # pregunta idioma, marca, nombre del tema, fuentes e íconos propios y la carpeta de salida, y escribe taisho.config.ts
npx taisho generate   # compila tu CSS y copia el JS de comportamiento a esa carpeta
```

La carpeta de salida es la que se despliega con el sitio (por ejemplo `public/taisho`, `static/taisho` o
`./taisho`); `init` propone una según la estructura del proyecto y la guarda en `taisho.config.ts`. Al
terminar, `generate` imprime las líneas `<link>` y `<script>` exactas para pegar en el HTML. Tanto el CSS
como el JS de comportamiento quedan en esa carpeta, juntos:

```html
<link rel="stylesheet" href="taisho/theme.css">
<link rel="stylesheet" href="taisho/taisho.css">
<script type="module" src="taisho/taisho.core.js"></script>
```

### Con un empaquetador (Vite y similares)

Si el proyecto ya usa un empaquetador, el CSS y el JS se importan por nombre desde el paquete, sin copiar
ni enlazar archivos:

```js
import '@taishods/core/css/tokens/taisho.css'; // el tema del sistema
import '@taishods/core/css/taisho.full.css';   // el CSS completo
import '@taishods/core/core';                  // el comportamiento
```

## Qué trae

- **CSS completo** — `css/taisho.full.css`, con todos los componentes del Core y las utilidades.
- **Tema del sistema** — `css/tokens/taisho.css`.
- **Comportamiento** — `core.js`: acordeones, pestañas, select, combobox, calendario, tabla
  ordenable y paleta de comandos, que se enganchan por atributos `data-ts-*`.
- **Theming en el navegador** — `createTheme()`: se le pasa un color en hexadecimal y se repinta
  todo, con modo oscuro y contrastes accesibles derivados solos.
- **El comando `taisho`** — `init`, `generate`, `watch`, `check`, `migrate` y `mcp`: compilan el CSS con tu marca, lo recompilan al guardar, revisan las clases, migran desde otros sistemas y le dan datos del sistema a un asistente de IA.

## Qué no trae

Componentes de ningún framework: el Core es HTML, CSS y JavaScript, y se usa igual en cualquier página. Con un framework de por medio, se probó en Astro, Next (App Router) y SvelteKit: las versiones, los pasos y lo que no se probó están en https://taisho.design/docs/compatibility#frameworks.

## Con asistentes de IA

El sitio publica el Core en Markdown para modelos de lenguaje: https://taisho.design/es/llms.txt (el índice, con las reglas para escribir marcado) y una ficha por componente en `https://taisho.design/docs/<componente>.md`. Además, `npx taisho mcp` arranca un servidor MCP local y de sólo lectura (sin red ni telemetría) con seis herramientas para consultar componentes, utilidades y el tema del proyecto y para validar marcado. En la configuración del cliente (los que leen `mcpServers`):

```json
{ "mcpServers": { "taisho": { "command": "npx", "args": ["taisho", "mcp"] } } }
```

La configuración de cada cliente y las respuestas de cada herramienta están en https://taisho.design/docs/ai-assistants

## Antes de adoptarlo

- **Quién lo mantiene.** Una sola persona, Pablo Di Filippo, sin empresa ni fundación detrás. Cómo se decide y qué pasa si el mantenedor no está: [GOVERNANCE.md](https://github.com/taishoDS/core/blob/main/GOVERNANCE.md).
- **Por qué la clase `ts` en cada elemento.** Es la llave: cada regla del sistema sale detrás de `:where(.ts)`, así que nombres cortos como `button` o `flex` no tocan ningún elemento de tu página que no la lleve: https://taisho.design/docs/naming#por-que-una-llave
- **Qué tan estable es.** Antes de la 1.0.0, un cambio incompatible sube la minor y queda en el registro de cambios con lo que hay que hacer. Qué cuenta como incompatible: https://taisho.design/docs/versioning
- **Cuánto pesa.** Medido en páginas reales y comparado con otros sistemas: https://taisho.design/docs/installation#cuanto-pesa
- **Tu color de marca.** Queda exacto en su paso salvo que no llegue a AA con el texto encima o contra el fondo; en ese caso se adapta y `taisho generate` lo avisa con los números. Para dejarlo exacto igual: https://taisho.design/docs/theming#tu-color-queda-exacto
- **Node.** El comando `taisho` pide Node 26 o más nuevo. El CDN no necesita Node.

## Documentación

Instalación, cada componente, los tokens y las utilidades: https://taisho.design/docs/installation

## Licencia

MIT. La marca "Taisho" no está incluida: ver TRADEMARK.md.
