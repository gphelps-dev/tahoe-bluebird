/** Which version of the site is live. Open tabs compare it with their own. */
export const dynamic = 'force-static';
export const GET = () => new Response(process.env.BUILD ?? 'dev', { headers: { 'Content-Type': 'text/plain' } });
