import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blendForecasts, isCurrentForecast } from './forecast.ts';
import { PLACES } from './places.ts';
import { addDays, FORECAST_DAYS, type Ensemble } from './sources.ts';
import type { Skill } from './engine.ts';

const leads = { 1: {}, 3: {}, 5: {}, 7: {} };
const skill: Skill = { tmax: leads, tmin: leads, precip: leads };
const beforeMidnight = Date.parse('2027-01-01T07:10:00Z');
const dates = Array.from({ length: FORECAST_DAYS }, (_, i) => addDays('2026-12-31', i));
const ensemble = (snow: (number | null)[]): Ensemble => ({ dates, members: [{
  model: 'gfs', tmax: dates.map(() => 30), tmin: dates.map(() => 20),
  precip: snow, snowWater: snow, gust: dates.map(() => 10), cloud: dates.map(() => 20),
}] });

test('a forecast from the previous Pacific day is unusable even if it was issued less than an hour ago', () => {
  const f = blendForecasts(PLACES.map(() => ensemble(dates.map(() => 0))), skill, beforeMidnight);
  assert.equal(isCurrentForecast(f, Date.parse('2027-01-01T07:59:00Z')), true);
  assert.equal(isCurrentForecast(f, Date.parse('2027-01-01T08:05:00Z')), false);
});

test('a day with no usable model run cannot be published as a dry forecast', () => {
  const incomplete = PLACES.map((_, i) => ensemble(dates.map((_, j) => i === 1 && j === 3 ? null : 0)));
  assert.throws(() => blendForecasts(incomplete, skill, beforeMidnight), /did not return a complete forecast/);
});
