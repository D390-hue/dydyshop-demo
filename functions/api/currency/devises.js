export function onRequestGet() {
  return Response.json({ deviseReference: 'XOF', devises: ['XOF'] }, {
    headers: { 'Cache-Control': 'public, max-age=3600' }
  });
}

export function onRequest() {
  return new Response('Méthode non autorisée.', { status: 405 });
}
