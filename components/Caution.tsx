/** Shown on every page. Keep it short enough that people read it. */
export default function Caution() {
  return <aside className="caution" id="disclaimer"><h2>Plan with this. Don’t stake your life on it.</h2>
    <p>Weather and road information here can be wrong, late or missing, and the AI can make mistakes. Never use this site alone to decide whether a road, slope or trip is safe.</p>
    <p>Check the official source right before you go, and follow posted signs and officials: <a href="https://www.weather.gov/rev/">weather.gov</a>, <a href="https://quickmap.dot.ca.gov/">Caltrans QuickMap</a>, <a href="https://www.nvroads.com/">Nevada roads</a> and the <a href="https://www.sierraavalanchecenter.org/">Sierra Avalanche Center</a>. In an emergency, call 911.</p>
    <p className="note">Use at your own risk. No forecast or report is guaranteed. Not affiliated with the National Weather Service, Caltrans or any resort.</p></aside>;
}
