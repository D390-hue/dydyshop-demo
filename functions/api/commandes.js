export function onRequest() {
  return Response.json({ error: 'Démo de consultation : aucune commande réelle ne peut être envoyée.' }, {
    status: 403,
    headers: { 'Cache-Control': 'no-store' }
  });
}
