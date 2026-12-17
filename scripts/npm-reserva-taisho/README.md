**Español** · [English](#english)

# taisho

La línea de comandos de [TaishoDS Core](https://github.com/taishoDS/core). Este paquete no tiene código propio: instala `@taishods/core` en la misma versión y ejecuta su comando `taisho`, de modo que `npx taisho` funciona sin instalar nada antes (Node 26 o superior).

```bash
npx taisho init       # escribe taisho.config.ts
npx taisho generate   # compila tu CSS a ./taisho/
```

Para usar el Core en un proyecto conviene instalar `@taishods/core` directamente (`npm i -D @taishods/core`): `npx taisho` usa entonces esa copia local. La documentación está en https://taisho.design/docs/installation.

Licencia MIT.

## English

The command-line interface of [TaishoDS Core](https://github.com/taishoDS/core). This package has no code of its own: it installs `@taishods/core` at the same version and runs its `taisho` command, so `npx taisho` works without installing anything first (Node 26 or newer).

```bash
npx taisho init       # writes taisho.config.ts
npx taisho generate   # compiles your CSS to ./taisho/
```

To use the Core in a project, install `@taishods/core` directly (`npm i -D @taishods/core`): `npx taisho` then uses that local copy. Documentation: https://taisho.design/en/docs/installation.

MIT license.
