#!/usr/bin/env node
// Guard de supply-chain: ejecuta `npm audit --omit=dev` y falla si aparecen
// vulnerabilidades high/critical que no estén explícitamente aceptadas.
//
// Se ejecuta en CI (job quality) para que una regresión de dependencias no
// vuelva a pasar desapercibida entre bumps de Dependabot.
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

// Solo se aceptan riesgos documentados: paquetes sin parche upstream en la
// versión que exige su dependiente. Cualquier otro high/critical rompe CI.
export const RIESGOS_ACEPTADOS = new Map([
  [
    'js-yaml',
    '3.13.1 pineado por @vercel/frameworks (solo CLI de Sanity en local; ' +
      'no se ejecuta en el sitio desplegado ni parsea input de usuario)',
  ],
]);

const SEVERIDADES_BLOQUEANTES = new Set(['high', 'critical']);

export function evaluarAuditoria(informe, aceptados = RIESGOS_ACEPTADOS) {
  const vulnerabilidades = informe?.vulnerabilities ?? {};
  const bloqueantes = [];
  const aceptadas = [];

  for (const [nombre, datos] of Object.entries(vulnerabilidades)) {
    if (!SEVERIDADES_BLOQUEANTES.has(datos?.severity)) continue;
    const entrada = { nombre, severidad: datos.severity };
    if (aceptados.has(nombre)) {
      aceptadas.push({ ...entrada, motivo: aceptados.get(nombre) });
    } else {
      bloqueantes.push(entrada);
    }
  }

  return { bloqueantes, aceptadas, resumen: informe?.metadata?.vulnerabilities ?? {} };
}

/* v8 ignore start */
function ejecutarAudit() {
  const res = spawnSync('npm audit --omit=dev --json', {
    encoding: 'utf8',
    shell: true,
    maxBuffer: 64 * 1024 * 1024,
  });
  if (!res.stdout) {
    console.error('✖ No se pudo obtener el informe de npm audit.');
    console.error(res.error?.message ?? res.stderr ?? '');
    process.exit(1);
  }
  try {
    return JSON.parse(res.stdout);
  } catch {
    console.error('✖ La salida de npm audit no es JSON válido.');
    process.exit(1);
  }
}

function main() {
  const informe = ejecutarAudit();
  const { bloqueantes, aceptadas, resumen } = evaluarAuditoria(informe);

  const cuenta = (sev) => resumen[sev] ?? 0;
  console.log(
    `npm audit --omit=dev: ${cuenta('critical')} critical, ${cuenta('high')} high, ` +
      `${cuenta('moderate')} moderate, ${cuenta('low')} low`,
  );

  for (const { nombre, motivo } of aceptadas) {
    console.log(`  · riesgo aceptado: ${nombre} — ${motivo}`);
  }

  if (bloqueantes.length) {
    console.error('✖ Vulnerabilidades high/critical sin aceptar:');
    for (const { nombre, severidad } of bloqueantes) {
      console.error(`  - ${nombre} (${severidad})`);
    }
    console.error('Actualiza la dependencia u añade el riesgo justificado en RIESGOS_ACEPTADOS.');
    process.exit(1);
  }

  console.log('✓ Sin vulnerabilidades high/critical nuevas en dependencias de producción.');
}
/* v8 ignore stop */

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
