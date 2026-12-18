// Race ghosts shared between players. (Round 20: being built.)
export async function ghosts(ctx, req, url) {
  return new Response(JSON.stringify({ error: 'not yet' }), { status: 404, headers: { 'Content-Type': 'application/json' } });
}
