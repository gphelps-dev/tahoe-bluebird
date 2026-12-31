import { PATROL, phonesFor } from '@/lib/phones';
/** Tap-to-call numbers for one place, or the highway numbers when no place is given. */
export default function Calls({ id }: { id?: string }) {
  return <section className="calls" id="call" aria-labelledby="callh"><h3 id="callh">Who to call</h3>
    <ul><li><a className="hot" href="tel:911"><span><b>Emergency</b>Hurt, trapped or a crash</span><strong>911</strong></a></li>
      {phonesFor(id).map((p) => <li key={p.name}><a href={`tel:${p.dial}`}><span><b>{p.name}</b>{p.note}</span><strong>{p.show}</strong></a></li>)}</ul>
    {PATROL[id ?? ''] && <p className="note">Ski patrol helps inside the resort while it is open. In an emergency anywhere else, call 911.</p>}</section>;
}
