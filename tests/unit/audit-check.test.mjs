import { describe, expect, it } from 'vitest';
import { evaluarAuditoria, RIESGOS_ACEPTADOS } from '../../scripts/audit-check.mjs';

const informe = (vulnerabilities, metadata = {}) => ({
  vulnerabilities,
  metadata: {
    vulnerabilities: { info: 0, low: 0, moderate: 0, high: 0, critical: 0, ...metadata },
  },
});

describe('evaluarAuditoria', () => {
  it('no bloquea con vulnerabilidades moderate/low', () => {
    const r = evaluarAuditoria(
      informe({ foo: { severity: 'moderate' }, bar: { severity: 'low' } }),
    );
    expect(r.bloqueantes).toEqual([]);
    expect(r.aceptadas).toEqual([]);
  });

  it('bloquea high y critical no aceptadas', () => {
    const r = evaluarAuditoria(
      informe({ foo: { severity: 'high' }, bar: { severity: 'critical' } }),
    );
    expect(r.bloqueantes).toEqual([
      { nombre: 'foo', severidad: 'high' },
      { nombre: 'bar', severidad: 'critical' },
    ]);
  });

  it('permite las vulnerabilidades incluidas en la lista de aceptadas', () => {
    const r = evaluarAuditoria(informe({ 'js-yaml': { severity: 'high' } }));
    expect(r.bloqueantes).toEqual([]);
    expect(r.aceptadas).toHaveLength(1);
    expect(r.aceptadas[0].motivo).toBe(RIESGOS_ACEPTADOS.get('js-yaml'));
  });

  it('tolera informes vacíos o incompletos', () => {
    expect(evaluarAuditoria({}).bloqueantes).toEqual([]);
    expect(evaluarAuditoria(null).resumen).toEqual({});
  });
});
