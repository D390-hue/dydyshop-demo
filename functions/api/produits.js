import { catalog } from '../_catalog.js';

export function onRequestGet({ request }) {
  const url = new URL(request.url);
  const query = (url.searchParams.get('q') || '').trim().toLowerCase();
  const category = (url.searchParams.get('category') || '').trim().toLowerCase();
  const boutique = (url.searchParams.get('boutique') || '').trim().toLowerCase();
  const boutiques = new Map(catalog.boutiques.map(item => [item.id, item]));

  const products = catalog.products
    .filter(product => product.is_active && boutiques.get(product.boutique_id)?.is_active)
    .filter(product => {
      const shop = boutiques.get(product.boutique_id);
      const matchesQuery = !query ||
        `${product.name} ${product.description || ''} ${shop.name}`
          .toLowerCase().includes(query);
      const matchesCategory = !category || String(product.category || '')
        .toLowerCase().includes(category);
      const matchesBoutique = !boutique || String(shop.slug || '')
        .toLowerCase() === boutique;
      return matchesQuery && matchesCategory && matchesBoutique;
    })
    .sort((left, right) => new Date(right.created_at) - new Date(left.created_at))
    .map(product => {
      const shop = boutiques.get(product.boutique_id);
      return {
        id: product.id,
        name: product.name,
        description: product.description,
        category: product.category,
        price_xof: product.price_xof,
        stock: product.stock,
        image_url: product.image_url,
        boutique_name: shop.name,
        boutique_slug: shop.slug,
        whatsapp: null
      };
    });

  return Response.json(products, {
    headers: { 'Cache-Control': 'public, max-age=60' }
  });
}

export function onRequest() {
  return new Response('Méthode non autorisée.', { status: 405 });
}
