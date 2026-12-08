# qr-code

| Partie     | Stack                         | Port |
|------------|-------------------------------|------|
| `frontend` | React 19 + Vite + TypeScript  | 5173 |
| `backend`  | Next.js 16 (API routes) + TS  | 3001 |
| `db`       | PostgreSQL 17 (Docker)        | 5433 |

## Démarrage

```bash
cp .env.example .env                       # si besoin
docker compose up -d --build
```

Les trois services tournent dans Docker, en mode développement : le code de `backend/` et `frontend/` est monté dans les containers, les modifications sont prises en compte à chaud.

- Front : http://localhost:5173 (`/rendez-vous`, `/mes-ordonnances`, `/comptoir`, `/ordonnance/:uuid`)
- API : http://localhost:3001/api/health
- Logs : `docker compose logs -f backend frontend`
- Après un `npm install` (nouvelle dépendance) : `docker compose up -d --build -V` (`-V` recrée le volume `node_modules`, sinon l'ancien est réutilisé)

### Sans Docker pour le front et le back

```bash
docker compose up -d db
cd backend && cp .env.example .env.local && npm install && npm run dev   # port 3001
cd frontend && npm install && npm run dev                                # port 5173
```

Le front proxifie `/api` vers `http://localhost:3001` (ou `API_PROXY_TARGET` si défini).

## Base de données

- Les scripts SQL de `db/init/` sont exécutés au **premier** démarrage du container (volume vide).
- Repartir de zéro : `docker compose down -v && docker compose up -d`
- Console SQL : `docker exec -it qr-code-db psql -U qrcode -d qrcode`
