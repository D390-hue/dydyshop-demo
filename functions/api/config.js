export function onRequestGet() {
  return Response.json({ demo: true }, {
    headers: { 'Cache-Control': 'no-store' }
  });
}

export function onRequest() {
  return new Response('Méthode non autorisée.', { status: 405 });
}
