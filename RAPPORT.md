# TP PharmaRelais : des écrans au contrat d'API

Étapes 1 à 6 de l'énoncé, faites dans ce dépôt.

## Livrables

| Fichier | Rôle |
| --- | --- |
| `pharmarelais-comptoir.openapi.json` | Contrat du comptoir, appelé par le front (étape 1) |
| `medislot-partenaire.openapi.json` | API partenaire MediSlot, appelée par le seul back PharmaRelais (étape 5) |
| `medislot-medecin.openapi.json` | API de l'écran 5 : liste du médecin et annulation (F24) |
| `frontend/src/comptoir/` | Écrans 3 et 4, React 19 + Vite + TypeScript |
| `frontend/tests/` | 45 tests Vitest : saisie du code, renouvellement, appels, écrans 3 et 4 |
| `verifier_contrats.sh` | Rejoue les `curl` de l'énoncé contre Prism et compare les codes |
| `.gitleaks.toml` | Règle `medislot-secret-client` de l'exercice F26 |
| `rendu/` | Sorties : lint Redocly, `curl` Prism, rapport ZAP, sorties gitleaks |

## Lancer

```bash
npx @redocly/cli lint pharmarelais-comptoir.openapi.json
```

```bash
npx @stoplight/prism-cli mock -p 4010 pharmarelais-comptoir.openapi.json
```

```bash
npx @stoplight/prism-cli mock -p 4012 medislot-medecin.openapi.json
```

```bash
./verifier_contrats.sh
```

```bash
cd frontend && npm install && npm run dev
```

Le front écoute sur http://localhost:5173. Il relaie `/api/comptoir` vers Prism (port 4010) et le reste de `/api` vers le back Next.js. Une fois, dans la console du navigateur : `document.cookie = "SESSION=essai"`, puis ouvrir `/comptoir`.

Avec Docker Compose, le service `prism` sert le contrat du comptoir et le front le trouve tout seul.

En développement seulement, une barre en bas des écrans du comptoir choisit l'en-tête `Prefer` envoyé à Prism, route par route (rôle, 403, 409, 410, 429, renouvellement). Elle n'existe pas dans `dist` : le JavaScript compilé ne contient ni `Prefer`, ni l'adresse de Prism.

```bash
cd frontend && npm test
```

## Ce qui a changé dans l'application

| Avant | Après |
| --- | --- |
| `/comptoir` chargeait toutes les ordonnances (`GET /api/prescriptions`) et filtrait dans le navigateur | Écran 3 : un champ code, « Rechercher », « Scanner le QR code ». Aucune liste, aucun appel de liste |
| `/ordonnance/:uuid` : l'identifiant dans l'adresse suffisait à ouvrir et à consommer une ordonnance | Écran 4 à l'adresse `/comptoir/ordonnance`, sans identifiant. L'ordonnance reste en mémoire ; au rechargement, retour à l'écran 3. L'ancienne adresse renvoie à `/comptoir` |
| Le QR code du patient contenait l'adresse `/ordonnance/:uuid` | Il contient le code de l'ordonnance, rien d'autre |
| Code de 8 chiffres | Code de 12 caractères, `^[A-HJ-NP-Z2-9]{12}$`, à la création (back et schéma SQL) |
| Erreurs en `{ "error": "…" }`, messages écrits dans le front | Le front affiche le `title` du `problem+json` reçu |
| Un seul bouton « Consommer » pour tout le monde | Bouton selon le rôle lu sur `/moi` ; le 403 est géré même bouton caché |

Les fichiers `Pharmacist.tsx` et `PrescriptionView.tsx` sont supprimés. Le schéma SQL n'est rejoué que sur une base vide : `docker compose down -v` pour repartir avec des codes de 12 caractères.

## Les défauts de sécurité des maquettes

| # | Écran | Défaut | Fermé où |
| --- | --- | --- | --- |
| 1 | 2, 3 | Code à quatre chiffres : 10 000 valeurs, devinable par essais | Contrat : motif `^[A-HJ-NP-Z2-9]{12}$` (environ 60 bits) et 429 avec `Retry-After`. Front : champ limité à cet alphabet, bouton grisé sous 12 caractères |
| 2 | 2, 4 | Identifiant séquentiel dans l'adresse (`/mes-ordonnances/3187`, `/comptoir/ordonnances/3187`) : il suffit de changer le numéro | Contrat : `id` en UUID, et le corps redonne le code. Front : adresse `/comptoir/ordonnance` sans identifiant, ordonnance gardée en mémoire |
| 3 | 3 | Liste « En attente à Lyon » : tout employé voit les traitements de patients absents | Contrat : aucune route de liste (404). Front : pas de liste |
| 4 | 4 | Téléphone et motif de consultation affichés au comptoir | Contrat : schéma `OrdonnanceADelivrer` dédié, `additionalProperties: false`. Front : n'affiche que les champs de la réponse |
| 5 | 4 | Bouton « Délivrer » offert à Léo Garcia, préparateur | Contrat : 403 sur la délivrance, route `demande-validation` (202). Front : bouton selon `/moi`, 403 géré même bouton caché |
| 6 | 1 | Médecin prescripteur choisi dans une liste : on peut signer pour un confrère | Contrat médecin : le médecin vient de la session `SESSION_PRO`, le corps n'accepte ni identifiant de médecin ni statut ; l'ordonnance d'un autre répond 404 |

Deux défauts voisins sont fermés par les mêmes moyens : le corps de recherche qui accepterait un `status` (F3, `additionalProperties: false`) et la clé de service, absente du front (seul le back PharmaRelais détient le secret OAuth).

## Choix de contrat

- **Erreurs** : toutes en `application/problem+json` avec `type`, `title`, `status`, et `detail` quand il aide. Le front affiche `title` et ne décide que sur `status` et `type`.
- **404 unique** : code inconnu et code qui ne correspond pas à l'identifiant donnent la même réponse, pour ne pas confirmer qu'un identifiant existe.
- **409** : `/erreurs/deja-delivree` ne dit ni où ni quand ; `/erreurs/trop-tot` porte la date dans `detail`.
- **410** : `/erreurs/expiree` et `/erreurs/annulee` sont deux exemples nommés du même code ; l'annulation ne donne jamais le motif médical.
- **Renouvellement** : objet `renouvellement` toujours présent dans la recherche (`total` vaut 1 pour une ordonnance simple) ; la délivrance renvoie `numero`, `restantes` et `prochaineDes`.
- **Partenaire** : OAuth 2 *client credentials*, un client par pharmacie, droits `prescriptions:read` et `prescriptions:dispense` ; `Idempotency-Key` obligatoire sur `dispense` ; `pharmacienRpps` nomme celui qui valide. Mêmes schémas et mêmes erreurs que le comptoir, que le back relaie tels quels.
- **Médecin** : motif dans une liste fermée, commentaire facultatif qui reste chez MediSlot, 409 si l'ordonnance est déjà délivrée ou déjà annulée.

## Vérifications

- `rendu/redocly_lint.txt` : les trois contrats passent sans erreur ni avertissement.
- `rendu/prism_curl.txt` : 28 requêtes, 0 échec. Champ en trop, code à quatre chiffres et `id` séquentiel répondent 400 ; sans cookie, 401 ; la liste, 404.
- `npm test` : 45 tests. `npm run build` et `npm run lint` passent.
- Navigateur, contre Prism : recherche avec `k7qm-3xwp 9tda` affiché `K7QM 3XWP 9TDA`, écran 4, 410 annulée (badge « Annulée », bouton retiré), rechargement de `/comptoir/ordonnance` et `/ordonnances/3187` renvoyés à `/comptoir`.

## Ce qui reste hors des étapes 1 à 6

- Le back Next.js n'implémente pas le contrat du comptoir : les écrans 3 et 4 ne tournent que contre Prism. Les routes `GET /api/prescriptions`, `GET /api/prescriptions/:uuid` et `POST /api/prescriptions/:uuid/consume` existent toujours, sans session ni code dans le corps ; elles portent les défauts 2 et 3 tant que le vrai back du comptoir n'est pas écrit.
- `/mes-ordonnances` et `/rendez-vous` (écrans 1 et 2) appellent encore ces routes et ne sont pas liés à une session.
- Le 404 « ordonnance d'un autre médecin », la limite d'essais, les rôles et la double délivrance ne se testent que sur un vrai back, Prism n'ayant pas d'état.
- « Scanner le QR code » prépare le champ pour une douchette qui saisit au clavier ; il n'y a pas de lecture par caméra.

## F25 : scan OWASP ZAP

`rendu/rapport_zap.html`, résumé dans `rendu/zap_resume.txt` : `FAIL-NEW: 0  WARN-NEW: 2  PASS: 118`.

| Alerte | Niveau | Routes | Qui la provoque | Ce que le vrai back doit faire |
| --- | --- | --- | --- | --- |
| Cross-Domain Misconfiguration [10098] | Moyen | `/moi`, `/recherche`, `/delivrance`, `/demande-validation` | Prism : il répond `Access-Control-Allow-Origin: *` à tout le monde | N'envoyer aucun en-tête CORS : le front est servi sur la même origine que `/api`, aucun autre site n'a à lire ces réponses |
| X-Content-Type-Options Header Missing [10021] | Faible | `/moi`, `/recherche` | Prism : il n'ajoute pas d'en-têtes de sécurité | Envoyer `X-Content-Type-Options: nosniff` sur toutes les réponses |
| A Client Error response code was returned [100000] | Info | 30 réponses 4xx | Le contrat, volontairement : ZAP envoie des corps, des identifiants et des adresses hors contrat, Prism les refuse en 400 ou 404 | Garder ces refus ; c'est le comportement attendu |
| Storable and Cacheable Content [10049] | Info | `/moi`, `/recherche` | Prism : pas d'en-tête `Cache-Control` | Envoyer `Cache-Control: no-store` : ce sont des données de santé, elles ne doivent rester dans aucun cache |
| Non-Storable Content [10049] | Info | `/delivrance`, `/demande-validation` | Personne : ZAP constate que ces réponses ne se mettent pas en cache | Rien à changer |

Aucune alerte ne vient du front : ZAP a attaqué le contrat servi par Prism, pas les écrans.

## F26 : exercice gitleaks

Fait sur une copie jetable du front, dans un dépôt Git d'essai hors de ce dépôt ; le secret est celui, fictif, de l'énoncé. Sorties dans `rendu/gitleaks/`, secret masqué par `--redact`.

| Étape | Commande | Résultat |
| --- | --- | --- |
| 3 | `grep` dans `dist/assets/*.js` | Le secret est en clair dans le JavaScript compilé |
| 4 | `gitleaks dir .env` | `leaks found: 1`, règle `generic-api-key` |
| 4 | `gitleaks dir dist` | `no leaks found` |
| 5 | `gitleaks dir dist -c .gitleaks.toml` | `leaks found: 1`, règle `medislot-secret-client` |
| 6 | `gitleaks git` après retrait de `.env` | `leaks found: 1`, fichier `.env`, commit « ajout du secret » |
| 7 | `gitleaks dir dist` après correction | `no leaks found`, et `grep` ne trouve plus `mslt_` |

**Pourquoi gitleaks trouve le secret dans `.env` mais pas dans `dist` ?** Les règles par défaut ne connaissent pas le préfixe `mslt_`. Seule la règle générique `generic-api-key` peut le repérer, et elle a besoin du contexte : un nom qui contient `secret`, `key` ou `token`, suivi d'un signe d'affectation, puis d'une valeur. Dans `.env`, la ligne `VITE_MEDISLOT_SECRET=mslt_…` a cette forme. Dans le fichier compilé, le secret est entouré de ``r[`X-MediSlot-Secret`]=`mslt_…` `` : le crochet fermant entre le nom et le `=` casse le motif. Vérifié sur deux fichiers d'une ligne : ``const secret=`mslt_…` `` est détecté, ``r[`X-MediSlot-Secret`]=`mslt_…` `` ne l'est pas. Une règle propre au format du secret ne dépend plus de ce qui l'entoure.

Ce que l'exercice montre : une variable `VITE_…` finit en clair dans le navigateur ; retirer le fichier ne le retire pas de l'historique, donc un secret poussé se révoque chez MediSlot ; et le secret n'a pas sa place dans le front, il vit dans le back PharmaRelais qui l'échange contre un jeton.
