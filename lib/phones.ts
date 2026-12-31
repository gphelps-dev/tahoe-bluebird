import type { Place } from './places.ts';
/** Every number was read on the resort's or agency's own website on December 30, 2026. */
export type Phone = { name: string; show: string; dial: string; note?: string };
const n = (name: string, show: string, note?: string): Phone => ({ name, show, dial: '+1' + show.replace(/\D/g, '').slice(-10), ...(note && { note }) });
export const PATROL: Record<string, Phone[]> = {
  northstar: [n('Northstar ski patrol', '530-562-3444')], // northstarcalifornia.zendesk.com, article 10768213488155
  palisades: [n('Palisades ski patrol', '530-452-7145', 'Olympic Valley side'), n('Alpine ski patrol', '530-581-8222', 'Alpine Meadows side')], // palisadestahoe.com/footer/safety/on-the-slopes
  'sugar-bowl': [n('Sugar Bowl emergency line', '530-426-6727')], // sugarbowl.com/contact
  'mt-rose': [{ ...n('Mt. Rose ski patrol', '775-849-0704', 'Extension 280'), dial: '+17758490704,280' }], // skirose.com/mountain-safety
  heavenly: [n('Heavenly ski patrol', '530-542-6944')], // skiheavenly.com guest services
  sierra: [n('Sierra ski patrol', '530-543-3106')], // sierraattahoe.com/contact-us
  kirkwood: [n('Kirkwood ski patrol', '209-258-7911')], // kirkwood.com, our-multi-use-mountain
};
const TRUCKEE = n('CHP Truckee', '530-563-9200', 'Weekdays, 8 AM to 5 PM'), SOUTH = n('CHP South Lake Tahoe', '530-539-9500', 'Mon to Thu, 8 AM to 5 PM'); // chp.ca.gov/find-an-office
const CHP = n('CHP non-emergency', '800-835-5247', 'Any hour'), NEVADA: Phone = { name: 'Nevada State Police', show: '*647', dial: '*647', note: 'From a cell phone' }; // chp.ca.gov, reno.gov
const POLICE: Record<string, Phone[]> = { heavenly: [SOUTH, CHP], sierra: [SOUTH, CHP], 'south-lake': [SOUTH, CHP], kirkwood: [CHP], 'mt-rose': [NEVADA], reno: [NEVADA] };
export const phonesFor = (id?: Place['id']): Phone[] => (id ? [...(PATROL[id] ?? []), ...(POLICE[id] ?? [TRUCKEE, CHP])] : [TRUCKEE, SOUTH, CHP, NEVADA]);
