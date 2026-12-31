export type Place = { id: string; name: string; lat: number; lon: number; ft: number; at: string; kind: 'resort' | 'town' | 'pass' };
// ft is the elevation the forecast is made for, not the summit.
export const PLACES: Place[] = [
  { id: 'northstar', name: 'Northstar', lat: 39.265, lon: -120.121, ft: 7800, at: 'mid-mountain', kind: 'resort' },
  { id: 'palisades', name: 'Palisades Tahoe', lat: 39.1968, lon: -120.2354, ft: 8200, at: 'upper mountain', kind: 'resort' },
  { id: 'sugar-bowl', name: 'Sugar Bowl', lat: 39.3, lon: -120.333, ft: 7700, at: 'mid-mountain', kind: 'resort' },
  { id: 'mt-rose', name: 'Mt. Rose', lat: 39.328, lon: -119.885, ft: 8900, at: 'mid-mountain', kind: 'resort' },
  { id: 'heavenly', name: 'Heavenly', lat: 38.935, lon: -119.94, ft: 8500, at: 'mid-mountain', kind: 'resort' },
  { id: 'sierra', name: 'Sierra-at-Tahoe', lat: 38.8, lon: -120.08, ft: 7800, at: 'mid-mountain', kind: 'resort' },
  { id: 'kirkwood', name: 'Kirkwood', lat: 38.684, lon: -120.065, ft: 8800, at: 'mid-mountain', kind: 'resort' },
  { id: 'donner-pass', name: 'Donner Pass', lat: 39.34, lon: -120.342, ft: 7200, at: 'I-80 summit', kind: 'pass' },
  { id: 'truckee', name: 'Truckee', lat: 39.328, lon: -120.183, ft: 5820, at: 'town', kind: 'town' },
  { id: 'tahoe-city', name: 'Tahoe City', lat: 39.168, lon: -120.143, ft: 6250, at: 'lake level', kind: 'town' },
  { id: 'south-lake', name: 'South Lake Tahoe', lat: 38.94, lon: -119.977, ft: 6240, at: 'lake level', kind: 'town' },
  { id: 'reno', name: 'Reno', lat: 39.53, lon: -119.814, ft: 4500, at: 'city', kind: 'town' },
];
/** The home page. Its forecast is also the one the AI forecaster leads with. */
export const HOME = PLACES[0].id;
export const pathFor = (id: string) => (id === HOME ? '/' : `/${id}`);
export const placeById = (id: string) => PLACES.find((p) => p.id === id);
export const TZ = 'America/Los_Angeles';
