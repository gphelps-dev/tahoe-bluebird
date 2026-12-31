import { LEADS, MODELS, weights, type Cell, type Lead, type ModelId, type Skill, type VarId } from './engine.ts';
import { SNOTEL, type Triple } from './sources.ts';
export type Score = { v: VarId; lead: Lead; n: number; blend: number; models: Partial<Record<ModelId, number>> };
export type SkillFile = { skill: Skill; scores: Score[]; from: string; to: string; computed: string };
const VARS: VarId[] = ['tmax', 'tmin', 'precip'];
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
type H = { fc: Map<string, Triple>; obs: Map<string, [number | null, number | null, number | null]>; dates: string[] };

function fit(h: H, dates: string[]): Skill {
  const out = {} as Skill;
  VARS.forEach((v, vi) => { out[v] = {} as Skill[VarId]; for (const l of LEADS) { out[v][l] = {}; for (const { id } of MODELS) {
    const e: number[] = [];
    for (const d of dates) SNOTEL.forEach((_, s) => { const f = h.fc.get(`${id}|${l}|${s}|${d}`), o = h.obs.get(`${s}|${d}`)?.[vi]; if (f && o != null) e.push(f[vi] - o); });
    if (e.length < 30) continue;
    const bias = mean(e), c: Cell = { mae: mean(e.map(Math.abs)), bias: v === 'precip' ? 0 : bias, maeUnbiased: mean(e.map((x) => Math.abs(x - bias))), n: e.length };
    out[v][l][id] = c;
  } } });
  return out;
}
/** Walk-forward test: every day is scored with weights fitted only on days already verified when that forecast was made. */
export function evaluate(h: H): SkillFile {
  const { dates } = h, acc = new Map<string, { b: number[]; m: Map<ModelId, number[]> }>();
  dates.forEach((d, i) => {
    if (i < 30) return;
    for (const l of LEADS) {
      const sk = fit(h, dates.slice(Math.max(0, i - 45 - l), i - l));
      VARS.forEach((v, vi) => {
        const present = MODELS.map((m) => m.id).filter((m) => sk[v][l][m]);
        if (present.length < 2) return;
        const w = weights(sk, v, l, present), key = `${v}|${l}`;
        if (!acc.has(key)) acc.set(key, { b: [], m: new Map() });
        const a = acc.get(key)!;
        SNOTEL.forEach((_, s) => {
          const o = h.obs.get(`${s}|${d}`)?.[vi], f = present.map((m) => h.fc.get(`${m}|${l}|${s}|${d}`)?.[vi]);
          if (o == null || f.some((x) => x == null)) return;
          a.b.push(Math.abs(present.reduce((t, m, k) => t + w[m]! * (f[k]! - sk[v][l][m]!.bias), 0) - o));
          present.forEach((m, k) => a.m.set(m, [...(a.m.get(m) ?? []), Math.abs(f[k]! - o)]));
        });
      });
    }
  });
  const scores = [...acc].map(([k, a]) => { const [v, l] = k.split('|'); return { v: v as VarId, lead: Number(l) as Lead, n: a.b.length, blend: mean(a.b), models: Object.fromEntries([...a.m].map(([m, x]) => [m, mean(x)])) }; });
  return { skill: fit(h, dates.slice(-60)), scores, from: dates[30], to: dates.at(-1)!, computed: new Date().toISOString() };
}
