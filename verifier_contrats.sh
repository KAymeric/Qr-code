#!/usr/bin/env bash
set -u
U=${U:-http://127.0.0.1:4010}
M=${M:-http://127.0.0.1:4012}
ID=6f1c2a9e-4b7d-4e2a-9c3f-1d8e5b7a2c40
R=0b7e4d21-8c3a-4f6e-a1d5-7e9c2b4f6a18
A=9a4e1c7b-2d5f-4b8a-b3e6-0c1d2e3f4a5b
CODE='{"code":"K7QM3XWP9TDA"}'
echecs=0

appel() {
  local titre=$1 attendu=$2
  shift 2
  local sortie statut
  sortie=$(curl -s -i "$@" | tr -d '\r' | grep -v -i -E '^(date|content-length|connection|keep-alive|access-control-[a-z-]+|vary):')
  statut=$(printf '%s\n' "$sortie" | head -1 | cut -d' ' -f2)
  if [ "$statut" = "$attendu" ]; then
    printf '\n### OK   %s -> %s\n' "$titre" "$statut"
  else
    printf '\n### ECHEC %s -> %s (attendu %s)\n' "$titre" "$statut" "$attendu"
    echecs=$((echecs + 1))
  fi
  printf '%s\n' "$sortie"
}

json=(-H 'Content-Type: application/json')
session=(-H 'Cookie: SESSION=essai')
pro=(-H 'Cookie: SESSION_PRO=essai')

appel 'F1 moi, pharmacien' 200 "$U/api/comptoir/moi" "${session[@]}"
appel 'F1 moi, préparateur' 200 "$U/api/comptoir/moi" "${session[@]}" -H 'Prefer: example=preparateur'
appel 'F2 recherche par code' 200 -X POST "$U/api/comptoir/recherche" "${json[@]}" "${session[@]}" -d "$CODE"
appel 'F3 champ en trop' 400 -X POST "$U/api/comptoir/recherche" "${json[@]}" "${session[@]}" -d '{"code":"K7QM3XWP9TDA","status":"DELIVREE"}'
appel 'F4 code de 4 chiffres' 400 -X POST "$U/api/comptoir/recherche" "${json[@]}" "${session[@]}" -d '{"code":"4821"}'
appel 'F5 délivrance par UUID' 200 -X POST "$U/api/comptoir/ordonnances/$ID/delivrance" "${json[@]}" "${session[@]}" -d "$CODE"
appel 'F5 identifiant séquentiel' 400 -X POST "$U/api/comptoir/ordonnances/3187/delivrance" "${json[@]}" "${session[@]}" -d "$CODE"
appel 'F5 corps sans code' 400 -X POST "$U/api/comptoir/ordonnances/$ID/delivrance" "${json[@]}" "${session[@]}" -d '{}'
appel 'F5 délivrance refusée au préparateur' 403 -X POST "$U/api/comptoir/ordonnances/$ID/delivrance" "${json[@]}" "${session[@]}" -H 'Prefer: code=403' -d "$CODE"
appel 'F6 demande de validation' 202 -X POST "$U/api/comptoir/ordonnances/$ID/demande-validation" "${json[@]}" "${session[@]}" -d "$CODE"
appel 'F7 aucune route de liste' 404 "$U/api/comptoir/ordonnances" "${session[@]}"
appel 'F8 sans cookie' 401 -X POST "$U/api/comptoir/recherche" "${json[@]}" -d "$CODE"
for code in 404 409 410 429; do
  appel "F9 recherche, Prefer code=$code" "$code" -X POST "$U/api/comptoir/recherche" "${json[@]}" "${session[@]}" -H "Prefer: code=$code" -d "$CODE"
done
appel 'F20 recherche, à renouveler' 200 -X POST "$U/api/comptoir/recherche" "${json[@]}" "${session[@]}" -H 'Prefer: example=renouvelable' -d "$CODE"
appel 'F20 délivrance 2 sur 3' 200 -X POST "$U/api/comptoir/ordonnances/$R/delivrance" "${json[@]}" "${session[@]}" -H 'Prefer: example=renouvelable' -d "$CODE"
appel 'F20 renouvellement trop tôt' 409 -X POST "$U/api/comptoir/ordonnances/$R/delivrance" "${json[@]}" "${session[@]}" -H 'Prefer: code=409, example=tropTot' -d "$CODE"
appel 'F21 annulée par le médecin' 410 -X POST "$U/api/comptoir/ordonnances/$ID/delivrance" "${json[@]}" "${session[@]}" -H 'Prefer: code=410, example=annulee' -d "$CODE"
appel 'F21 expirée' 410 -X POST "$U/api/comptoir/ordonnances/$ID/delivrance" "${json[@]}" "${session[@]}" -H 'Prefer: code=410, example=expiree' -d "$CODE"
appel 'F21 annulée, à la demande de validation' 410 -X POST "$U/api/comptoir/ordonnances/$ID/demande-validation" "${json[@]}" "${session[@]}" -H 'Prefer: code=410, example=annulee' -d "$CODE"

if curl -s -o /dev/null "$M/api/medecin/ordonnances"; then
  appel 'F24 liste du médecin' 200 "$M/api/medecin/ordonnances" "${pro[@]}"
  appel 'F24 annulation' 200 -X POST "$M/api/medecin/ordonnances/$A/annulation" "${json[@]}" "${pro[@]}" -d '{"motif":"ERREUR_POSOLOGIE"}'
  appel 'F24 statut glissé dans le corps' 400 -X POST "$M/api/medecin/ordonnances/$A/annulation" "${json[@]}" "${pro[@]}" -d '{"motif":"ERREUR_POSOLOGIE","statut":"ANNULEE"}'
  appel 'F24 motif hors liste' 400 -X POST "$M/api/medecin/ordonnances/$A/annulation" "${json[@]}" "${pro[@]}" -d '{"motif":"CAPRICE"}'
  appel 'F24 déjà délivrée' 409 -X POST "$M/api/medecin/ordonnances/$A/annulation" "${json[@]}" "${pro[@]}" -H 'Prefer: code=409, example=dejaDelivree' -d '{"motif":"ERREUR_POSOLOGIE"}'
  appel 'F24 sans session médecin' 401 -X POST "$M/api/medecin/ordonnances/$A/annulation" "${json[@]}" -d '{"motif":"ERREUR_POSOLOGIE"}'
else
  printf '\n### IGNORE contrat médecin : aucun serveur sur %s\n' "$M"
fi

printf '\n%s échec(s)\n' "$echecs"
exit "$echecs"
