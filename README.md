# Denta3D DZ — Gestion de cabinet dentaire (SaaS)

Tableau de bord SaaS pour cabinets dentaires en Algérie : dossiers patients, schéma dentaire
FDI interactif avec fiche par dent, stock intelligent avec déduction automatique,
revenus, analytics, historique et rappels WhatsApp (français / darija).

- **Framework** : Next.js (App Router, TypeScript, Tailwind CSS), tout le code dans `src/app`.
- **Base de données** : Neon serverless Postgres via `@neondatabase/serverless`.
  Toutes les données métier (patients, fiches dents, séances, paiements, stock, règles de
  consommation, rappels, historique) sont stockées dans Neon, partagées et persistantes.
  Le navigateur ne parle jamais directement à la base : tout passe par `src/app/api/**`.
- **Seule variable d'environnement requise** : `DATABASE_URL`.
- `localStorage` est utilisé uniquement pour le drapeau d'authentification et la préférence
  de langue FR/AR (toujours encapsulé dans `useEffect`).
- **Aucune étape de migration manuelle** : `ensureSchema()` crée les tables
  (`CREATE TABLE IF NOT EXISTS`) et insère le catalogue de stock + les règles de consommation
  par défaut (`INSERT ... ON CONFLICT DO NOTHING`) au premier appel API.

## Accès praticien

| Champ | Valeur |
| --- | --- |
| Identifiant | `docteur` |
| Mot de passe | `admin1234` |

Un seul bouton **Déconnexion** existe dans toute l'interface : dans le pied de la barre latérale.

## Démarrage local

```bash
cp .env.local.example .env.local   # puis coller votre chaîne de connexion Neon
npm install
npm run dev
```

Ouvrir http://localhost:3000 → écran « Accès praticien » → `docteur` / `admin1234`.

> Le pilote s'adapte automatiquement : si `DATABASE_URL` pointe vers Neon (`*.neon.tech`),
> le client HTTP serverless est utilisé ; sinon (PostgreSQL local) un pool `pg` est employé.
> Les mêmes routes API fonctionnent dans les deux cas.

## Déploiement GitHub → Vercel (zéro configuration)

1. **Créer un projet Neon** : https://console.neon.tech → *New Project* → choisir la région la
   plus proche (par ex. `eu-west`).
2. **Copier la connection string** : dans le tableau de bord Neon, bouton *Connect* →
   *Connection string* (format
   `postgresql://user:password@host.neon.tech/dbname?sslmode=require`).
3. **En local** : copier `.env.local.example` en `.env.local` et coller la chaîne dans
   `DATABASE_URL`. Lancer `npm run dev` : les tables et les données de départ sont créées
   automatiquement au premier appel API.
4. **Sur Vercel** : *Add New… → Project* → importer le dépôt GitHub → dans
   *Settings → Environment Variables*, ajouter `DATABASE_URL` (la même chaîne Neon) pour
   *Production*, *Preview* et *Development*.
5. **Déployer** : aucune autre configuration n'est nécessaire (pas de build command
   personnalisée, pas de migration). Le premier appel à n'importe quelle route API crée le
   schéma. `GET /api/health` retourne `{ "ok": true }`.

## Modules

| Route | Module |
| --- | --- |
| `/` | Tableau de bord : reste à encaisser, taux de recouvrement, revenus 30 j, patients actifs, rappels, alertes stock, graphique profits/encaissements, activités récentes |
| `/patients` | Patients & dossiers : liste + recherche téléphone instantanée, fiche patient, photo compressée, schéma dentaire FDI (adulte/enfant), fiche par dent (9 statuts + historique des soins), séances, comptabilité |
| `/stock` | Stock intelligent : KPI, bandeau « à commander », catégories, cartes produits, réapprovisionnement rapide, mouvements, consommation par soin éditable, articles et catégories personnalisés |
| `/revenus` | Revenus : KPI de période, graphique, journal des paiements, soldes à recouvrer, encaissement rapide |
| `/analytics` | Analytics : patients, séances, revenu moyen, utilisation du stock, tendances, donut des procédures, consommation par catégorie |
| `/historique` | Historique : flux chronologique filtrable (Patients / Séances / Paiements / Stock / Messages) |
| `/whatsapp` | WhatsApp & rappels : modèles FR / darija, envoi 1 clic (`wa.me`), file d'attente stockée dans Neon |

## API (`src/app/api`)

| Endpoint | Méthodes |
| --- | --- |
| `/api/health` | GET |
| `/api/patients` | GET (`?q=` recherche nom/téléphone), POST |
| `/api/patients/[id]` | GET (dossier complet), PATCH (identité + photo) |
| `/api/patients/[id]/teeth` | GET, PUT (fiche dent), POST (soin sur la dent) |
| `/api/sessions` | POST (séance + déduction automatique du stock) |
| `/api/payments` | POST |
| `/api/stock` | GET, POST (article personnalisé) |
| `/api/stock/[id]` | PATCH (`restock` / `adjust` / `update`), DELETE |
| `/api/movements` | GET |
| `/api/consumption` | GET, PUT (`mapping` ou `{ reset: true }`) |
| `/api/revenues` | GET (`?period=day\|week\|month\|year`) |
| `/api/analytics` | GET |
| `/api/dashboard` | GET (`?period=`) |
| `/api/history` | GET (`?type=all\|patients\|sessions\|payments\|stock\|messages`) |
| `/api/reminders` | GET, POST |
| `/api/reminders/[id]` | PATCH (`{ "status": "sent" }`) |

Chaque route mutante écrit une entrée dans `activity_log`.

## Schéma de base de données

`patients`, `tooth_records`, `tooth_treatments`, `sessions`, `payments`, `stock_items`,
`stock_movements`, `treatment_consumption`, `reminders`, `activity_log`.

Le solde d'un patient est toujours calculé côté serveur :
`SUM(sessions.total_cost) − SUM(payments.amount)`.

## Design system

Palette « warm clay » : fond sable `#EDE8E1`, surfaces blanches / porcelaine `#F8F5F0`,
accent menthe `#2DD4BF` / `#34D399`, actions en pilules charbon `#1E1E1E`, badges pastel
(mint = payé, corail/ambre = dette). Typographie Plus Jakarta Sans / Inter (Cairo en arabe),
passage complet LTR ⇄ RTL quand la langue est l'arabe.
