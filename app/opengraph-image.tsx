import { ImageResponse } from 'next/og';
export const size = { width: 1200, height: 630 }; export const contentType = 'image/png'; export const alt = 'Tahoe Bluebird: Lake Tahoe forecast';
export default function Og() { return new ImageResponse(<div style={{ width: '100%', height: '100%', display: 'flex', background: 'linear-gradient(90deg,#4e5d70,#0a5ce0)', color: '#fff', padding: 80, flexDirection: 'column', position: 'relative' }}>
  <div style={{ fontSize: 100, fontWeight: 800 }}>Tahoe Bluebird</div><div style={{ fontSize: 42 }}>When the storm ends and the sky clears</div>
  <svg width="1200" height="300" viewBox="0 0 1200 300" style={{ position: 'absolute', left: 0, bottom: 0 }}><path d="M0 220 160 90l110 95 190-165 150 160 130-90 170 120 130-100 160 130v60H0z" fill="#f5f9fe" /><path d="m160 90 110 95v115h-90l10-90zM460 20l150 160v120H480l20-130-30-60zM740 90l170 120v90H770l10-90zM1040 110l160 130v60h-140z" fill="#9db8da" /></svg></div>, size); }
