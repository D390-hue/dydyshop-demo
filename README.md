# DydyShop — MVP

Catalogue de pagnes basé au Togo, avec commandes sur le site et possibilité de contact WhatsApp à ajouter/configurer. Le projet inclut une API Express, MySQL, une page catalogue, un panier et un formulaire de commande.

## Prérequis
- Node.js 18 ou plus récent
- MySQL 8 ou compatible
- Navigateur moderne

## Installation
1. Décompresser le projet.
2. Créer les tables en important `database/dydyshop.sql` dans MySQL.
3. Copier `.env.example` vers `.env`, puis renseigner les identifiants MySQL et un secret de session solide.
4. Dans le dossier du projet, lancer :
   ```bash
   npm install
   npm run dev
   ```
5. Ouvrir `http://localhost:3000`.

Le serveur crée le compte administrateur initial à son premier démarrage si `ADMIN_EMAIL` et `ADMIN_PASSWORD` sont configurés. Changez immédiatement le mot de passe de démonstration et n'utilisez jamais les valeurs d'exemple en production.

## API de base
- `GET /api/boutiques`
- `GET /api/produits?q=pagne&category=Wax`
- `POST /api/auth/inscription`
- `POST /api/auth/connexion`
- `POST /api/auth/deconnexion`
- `POST /api/commandes`
- `POST /api/admin/boutiques` (admin connecté)
- `POST /api/admin/produits` (admin connecté)
- `PATCH /api/admin/produits/:id` (admin connecté)
- `DELETE /api/admin/produits/:id` (admin connecté)
- `GET /api/admin/commandes` (admin connecté)
- `PATCH /api/admin/commandes/:id/statut` (admin connecté)

## Important avant une mise en production
Ce dépôt est un MVP de départ, pas une plateforme prête à encaisser des paiements. Il reste notamment à construire l'interface de connexion/administration, le bouton WhatsApp avec un numéro officiel vérifié, la politique de livraison par pays, les frais de transport, les e-mails de confirmation, la protection anti-CSRF adaptée à la configuration, la limitation de tentatives de connexion, les tests et la configuration de production. Les frais de livraison ne sont pas inclus dans le total des produits. Les possibilités de livraison internationale doivent être confirmées selon le pays.
