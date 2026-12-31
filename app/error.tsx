'use client';
export default function Err({ reset }: { reset: () => void }) { return <main className="band"><h1>The forecast could not be loaded</h1><p>A current forecast is unavailable. See <a href="/driving">Driving</a> for road reports or <a href="https://www.weather.gov/rev/">weather.gov/rev</a> for official warnings.</p><button className="btn" onClick={reset}>Try again</button></main>; }
