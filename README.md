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

### Catégories illustrées

Pour une base déjà créée, ajoutez la fiche de démonstration Fancy avec :

```bash
node import-categories.js
```

Fancy garde un visuel illustratif. Sa fiche de démonstration est créée avec un prix et un stock à zéro et n’est pas commandable tant que ses vraies informations ne sont pas renseignées. Les produits et visuels Wax et Kente ont été retirés.

### Nommage des collections

Lancer `node renommer-collections.js` pour appliquer les codes de collection : Pagne `001`, `002`, etc.; Kente `00A`, `00B`, jusqu’à `00Z`, puis `01A`; Wax en chiffres romains (`I`, `II`, `III`); Fancy avec le préfixe `F-` (`F-001`, `F-002`). Le classement suit l’identifiant produit croissant dans chaque catégorie. Chaque pagne est affiché à 7 500 FCFA et son stock indique le métrage restant en mètres.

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

## Démo temporaire gratuite sur Render + TiDB Cloud

Railway suspend actuellement les nouvelles inscriptions; cette procédure utilise donc Render et TiDB Cloud à la place.

La configuration `render.yaml` déploie le serveur Node en mode démo, avec les routes d’administration et de commande désactivées. Le catalogue de démonstration est chargé depuis `database/demo-catalog.json`; aucun compte client, commande ni contact de boutique n’est exporté.

1. Crée une instance **TiDB Cloud Starter** en mode MySQL-compatible et récupère ses paramètres de connexion publique (`host`, port `4000`, utilisateur, mot de passe et base).
2. Place le code dans un dépôt Git privé. N’ajoute jamais `.env`; le modèle `.env.example` ne contient que des valeurs factices.
3. Dans Render, connecte le dépôt et crée le Blueprint à partir de `render.yaml`. Choisis le plan **Free** et renseigne les paramètres TiDB demandés par Render. Le secret de session est généré par Render.
4. Attends que le contrôle de santé `/api/sante` passe, puis partage l’URL `onrender.com`.

Limites de cette démo : l’instance web Render gratuite s’endort après 15 minutes sans visite et le premier chargement peut prendre environ une minute. Le quota gratuit TiDB est plafonné; ne passe à aucun plan payant pour cette démonstration. Les données de catalogue envoyées sont celles du seul fichier d’export de démo.
