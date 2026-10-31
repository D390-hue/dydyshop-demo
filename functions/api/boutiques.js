import { catalog } from '../_catalog.js';

export function onRequestGet() {
  const activeBoutiques = catalog.boutiques.filter(boutique => boutique.is_active);
  const boutiques = activeBoutiques.map(boutique => ({
    id: boutique.id,
    name: boutique.name,
    slug: boutique.slug,
    description: boutique.description,
    logo_url: boutique.logo_url,
    whatsapp: null,
    product_count: catalog.products.filter(product =>
      product.boutique_id === boutique.id && product.is_active
    ).length
  }));

  return Response.json(boutiques, {
    headers: { 'Cache-Control': 'public, max-age=60' }
  });
}

export function onRequest() {
  return new Response('Méthode non autorisée.', { status: 405 });
}
