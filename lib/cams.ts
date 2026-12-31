/** Caltrans road cameras, listed west to east (or north to south). */
export type Cam = { id: string; road: string; name: string; ft: number };
export const CAMS: Cam[] = [
  { id: 'hwy80atcolfax', road: '80', name: 'Colfax', ft: 2414 },
  { id: 'hwy80atwhitmoregrade', road: '80', name: 'Blue Canyon', ft: 5022 },
  { id: 'hwy80atkingvaleeb1', road: '80', name: 'Kingvale', ft: 6095 },
  { id: 'hwy80atsodaspringseb', road: '80', name: 'Soda Springs', ft: 6692 },
  { id: 'hwy80atcastlepeak', road: '80', name: 'Castle Peak', ft: 7165 },
  { id: 'hwy80atdonnersummit', road: '80', name: 'Donner Summit', ft: 7221 },
  { id: 'hwy80atdonnerlake', road: '80', name: 'Donner Lake', ft: 6394 },
  { id: 'hwy80athwy89', road: '80', name: 'Truckee', ft: 5898 },
  { id: 'hwy80atfloriston', road: '80', name: 'Floriston', ft: 5291 },
  { id: 'slyparked50eb1', road: '50', name: 'Pollock Pines', ft: 3838 },
  { id: 'hwy50attwinbridges', road: '50', name: 'Twin Bridges', ft: 6161 },
  { id: 'hwy50atsierraeb', road: '50', name: 'Sierra-at-Tahoe Road', ft: 6909 },
  { id: 'hwy50atechosummit', road: '50', name: 'Echo Summit', ft: 7427 },
  { id: 'hwy50atmeyers', road: '50', name: 'Meyers', ft: 6345 },
  { id: 'hwy50athwy89', road: '50', name: 'South Lake Tahoe', ft: 6286 },
  { id: 'hwy267attruckeebypass', road: '267', name: 'Truckee Bypass', ft: 5866 },
  { id: 'hwy267atnorthstar', road: '267', name: 'Northstar', ft: 6197 },
  { id: 'hwy267atbrockwaysummit', road: '267', name: 'Brockway Summit', ft: 7194 },
  { id: 'hwy89atwestriver', road: '89', name: 'Truckee', ft: 5885 },
  { id: 'hwy89atolympicvalley', road: '89', name: 'Olympic Valley', ft: 6122 },
  { id: 'hwy89atalpinemeadows', road: '89', name: 'Alpine Meadows', ft: 6220 },
  { id: 'hwy89athwy28', road: '89', name: 'Tahoe City', ft: 6246 },
  { id: 'hwy28atdollar', road: '28', name: 'Dollar Point', ft: 6528 },
  { id: 'hwy28athwy267kingsbeach', road: '28', name: 'Kings Beach', ft: 6256 },
];
export const TOP = ['hwy80atdonnersummit', 'hwy50atechosummit', 'hwy267atnorthstar', 'hwy80atkingvaleeb1', 'hwy50atmeyers', 'hwy89atolympicvalley', 'hwy80athwy89', 'hwy50attwinbridges'].map((id) => CAMS.find((c) => c.id === id)!);
/** A picture older than this could show a road that has since changed, so it is never shown. */
export const MAX_AGE = 15 * 6e4;
export const tooOld = (taken: number, now: number) => !Number.isFinite(taken) || now - taken > MAX_AGE;
/** Caltrans swaps in a white card with navy "Temporarily Unavailable" text, stamped with the current time. */
export function isCard(px: Uint8Array, channels: number): boolean {
  let white = 0, navy = 0; const n = px.length / channels;
  for (let i = 0; i < px.length; i += channels) { const [r, g, b] = [px[i], px[i + 1], px[i + 2]]; if (r > 246 && g > 246 && b > 246) white++; else if (r < 70 && g < 70 && b > 85) navy++; }
  return white / n > 0.6 && navy / n > 0.02;
}
