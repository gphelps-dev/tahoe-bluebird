'use client';
/** Jumps to the chat with the keyboard ready. Focus comes first, because phones only allow it during the tap itself. */
export default function AskLink() {
  return <a className="asklink" href="#ask" onClick={(e) => { const q = document.getElementById('q'); if (!q) return; e.preventDefault(); q.focus({ preventScroll: true }); document.getElementById('ask')?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }}>
    <svg viewBox="-12 -12 24 24" aria-hidden="true">{[0, 60, 120, 180, 240, 300].map((a) => <path key={a} transform={`rotate(${a})`} d="M0 0V-10.5M0 -6L-3 -9M0 -6L3 -9" />)}</svg><b>Not sure?</b> Ask AI</a>;
}
