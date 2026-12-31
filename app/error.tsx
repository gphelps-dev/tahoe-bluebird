'use client';
export default function Err({ reset }: { reset: () => void }) { return <main className="band"><h1>The forecast could not be loaded</h1><p>A weather source is not answering. For official warnings, see <a href="https://www.weather.gov/rev/">weather.gov/rev</a>.</p><button className="btn" onClick={reset}>Try again</button></main>; }
