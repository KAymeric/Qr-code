# qr-code

Gestion d'ordonnances : le médecin crée une ordonnance, le patient la présente sous forme de QR code, le pharmacien la retrouve par son code et la consomme.

| Service    | Stack                         | Port |
|------------|-------------------------------|------|
| `frontend` | React 19 + Vite + TypeScript  | 5173 |
| `backend`  | Next.js 16 (API routes) + TS  | 3001 |
| `db`       | PostgreSQL 17                 | 5433 |

Les trois services tournent dans Docker Compose.

## Démarrage

```bash
cp .env.example .env          # si besoin
docker compose up -d --build
```

Puis ouvrir http://localhost:5173.

Les containers tournent en mode développement : le code de `backend/` et `frontend/` est monté dedans, les modifications sont prises en compte à chaud, sans rebuild.

| Action | Commande |
|---|---|
| Logs | `docker compose logs -f backend frontend` |
| Arrêter | `docker compose down` |
| Après un `npm install` (nouvelle dépendance) | `docker compose up -d --build -V` |

`-V` est nécessaire : sans lui, Docker réutilise l'ancien volume `node_modules` et la nouvelle dépendance n'est pas trouvée.

## Pages

| Route | Pour qui | Contenu |
|---|---|---|
| `/rendez-vous` | Médecin | Formulaire de création d'une ordonnance (patient, docteur, ordonnance) |
| `/mes-ordonnances` | Patient | Liste des ordonnances ; un clic affiche le QR code menant à `/ordonnance/:uuid` |
| `/comptoir` | Pharmacien | Liste des ordonnances avec recherche par code ; un clic ouvre `/ordonnance/:uuid` |
| `/ordonnance/:uuid` | Tous | Détail d'une ordonnance et bouton pour la consommer |

Les listes n'affichent pas les ordonnances déjà consommées.

## API

| Méthode | Route | Rôle |
|---|---|---|
| `GET` | `/api/health` | État de l'API et de la base |
| `GET` | `/api/prescriptions` | Liste des ordonnances non consommées, plus récentes d'abord |
| `POST` | `/api/prescriptions` | Crée une ordonnance à partir de `{ patient, doctor, content }` |
| `GET` | `/api/prescriptions/:uuid` | Lit une ordonnance (`404` si inconnue) |
| `POST` | `/api/prescriptions/:uuid/consume` | Consomme une ordonnance (`409` si déjà consommée, `410` si expirée) |

À la création, le back génère l'`uuid` et un `code` aléatoire unique de 8 chiffres. La date de validité est fixée à un mois après la création.

## Base de données

Une seule table, `prescriptions`, définie dans `db/init/01-schema.sql` :

| Colonne | Type |
|---|---|
| `uuid` | `UUID`, clé primaire |
| `consumed` | `BOOLEAN`, `false` par défaut |
| `doctor` | `VARCHAR(255)` |
| `patient` | `VARCHAR(255)` |
| `code` | `CHAR(8)`, 8 chiffres, unique |
| `content` | `TEXT` |
| `creation_date` | `TIMESTAMPTZ`, date de création |
| `validation_date` | `TIMESTAMPTZ`, création + 1 mois |

- Les scripts de `db/init/` ne sont exécutés qu'au **premier** démarrage, quand le volume de la base est vide. Après une modification du schéma, il faut l'appliquer à la main ou repartir de zéro.
- Repartir de zéro (supprime toutes les données) : `docker compose down -v && docker compose up -d`
- Console SQL : `docker exec -it qr-code-db psql -U qrcode -d qrcode`
