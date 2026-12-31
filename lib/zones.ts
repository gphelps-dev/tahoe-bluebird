// National Weather Service warning zones, read from api.weather.gov/points for each place and pass.
const ZONE: Record<string, string> = { reno: 'NVZ003', 'mt-rose': 'NVZ002', 'donner-pass': 'CAZ133', 'sugar-bowl': 'CAZ133', sierra: 'CAZ136', kirkwood: 'CAZ136' };
/** Everything else sits in the Greater Lake Tahoe zone. */
export const zoneOf = (id: string) => ZONE[id] ?? 'CAZ072';
export const TAHOE = ['CAZ072', 'NVZ002', 'CAZ133', 'CAZ136'];
/** Zones each drive crosses, foothills included. */
export const DRIVE_ZONES: Record<string, string[]> = { '80': ['CAZ132', 'CAZ133', 'CAZ072'], '50': ['CAZ135', 'CAZ136', 'CAZ072'], '88': ['CAZ135', 'CAZ136'], '267': ['CAZ072'], '89': ['CAZ072'], '28': ['CAZ072'] };
export const AREA: Record<string, string> = { CAZ072: 'Lake Tahoe and Truckee', NVZ002: 'Nevada side of Tahoe and Mt. Rose', NVZ003: 'Reno', CAZ133: 'Donner Pass and Sugar Bowl', CAZ136: 'Echo Summit, Sierra-at-Tahoe, Kirkwood and Carson Pass', CAZ132: 'I-80 foothills', CAZ135: 'US-50 and Hwy 88 foothills' };
export const ZONES = Object.keys(AREA);
