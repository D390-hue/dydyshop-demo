export function onRequest() {
  return Response.json({ error: 'Fonction indisponible dans cette démo.' }, {
    status: 404,
    headers: { 'Cache-Control': 'no-store' }
  });
}
