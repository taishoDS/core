#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

let raiz;
try {
	raiz = path.dirname(fileURLToPath(import.meta.resolve('@taishods/core/package.json')));
} catch {
	console.error('taisho: no se encontró @taishods/core, que este paquete necesita. Reinstala con `npm i taisho`.');
	console.error('taisho: @taishods/core was not found and this package needs it. Reinstall with `npm i taisho`.');
	process.exit(1);
}

const resultado = spawnSync(process.execPath, [path.join(raiz, 'bin', 'taisho'), ...process.argv.slice(2)], { stdio: 'inherit' });
if (resultado.error) {
	console.error('taisho:', resultado.error.message);
	process.exit(1);
}
if (resultado.signal) process.kill(process.pid, resultado.signal);
process.exit(resultado.status ?? 1);
