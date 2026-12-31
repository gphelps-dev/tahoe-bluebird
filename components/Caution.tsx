/** Shown on every page. Keep it short enough that people read it. */
export default function Caution() {
  return <aside className="caution" id="disclaimer"><h2>Plan with this. Don’t stake your life on it.</h2>
    <p>Anything here, including the AI, can be wrong, late or missing. Never use this site alone to decide whether a road, slope or trip is safe.</p>
    <p>Before you go, check <a href="https://www.weather.gov/rev/">weather.gov</a>, <a href="https://quickmap.dot.ca.gov/">Caltrans QuickMap</a>, <a href="https://www.nvroads.com/">Nevada roads</a> and the <a href="https://www.sierraavalanchecenter.org/">Sierra Avalanche Center</a>. Follow posted signs and officials. In an emergency, call 911.</p>
    <p className="note">Use at your own risk. No forecast or report is guaranteed. Not affiliated with the National Weather Service, Caltrans or any resort.</p></aside>;
}
