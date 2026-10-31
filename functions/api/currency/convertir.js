export function onRequest() {
  return Response.json({ error: 'La conversion de devises n’est pas activée dans cette démo.' }, {
    status: 503,
    headers: { 'Cache-Control': 'no-store' }
  });
}
