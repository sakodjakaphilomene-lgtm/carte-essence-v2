# ⛽ Carte Essence v2

**Trouvez le carburant le moins cher près de chez vous, partout en France, avec les prix officiels en temps réel.**

Projet réalisé par **DJAKA**, étudiante en BTS SIO option SLAM.

**🌐 Démo en ligne : [carte-essence-v2.vercel.app](https://carte-essence-v2.vercel.app)**

> Version 2 du projet [carte-essence](https://github.com/sakodjakaphilomene-lgtm/carte-essence), qui reste disponible tel qu'il a été rendu. La v1 affichait les stations d'Île-de-France à partir d'un fichier figé ; la v2 couvre toute la France en interrogeant l'API officielle, et ajoute la recherche, la géolocalisation et l'aide au choix.

## Fonctionnalités

| Fonctionnalité | Détail |
| --- | --- |
| Recherche par ville ou adresse | Suggestions au fil de la frappe, navigation au clavier (flèches, Entrée, Échap) |
| Me localiser | Géolocalisation du navigateur |
| Stations dans un rayon | 2, 5, 10 ou 20 km, triées par prix ou par distance |
| Meilleurs choix | « La moins chère » et « la plus proche » mises en avant |
| Rechercher dans cette zone | Apparaît quand on déplace la carte |
| Ouvert maintenant | Calculé à partir des horaires officiels, à l'heure de Paris, avec filtre |
| Fraîcheur des prix | « il y a 3 h » pour chaque carburant, ruptures de stock signalées |
| Coût du plein | Selon la taille du réservoir (30 à 70 L), avec l'économie possible dans le secteur |
| Moyenne nationale | Le prix moyen du secteur comparé à la moyenne de la France |
| Fiche station | Tous les prix, services, lien d'itinéraire |
| Carte colorée | Du vert (moins cher) au rouge (plus cher), stations fermées en transparence |
| Responsive | Panneau latéral sur ordinateur, panneau puis carte sur mobile |

## Architecture

```
Navigateur (React)                Serveur Next.js (Vercel)              Services publics
──────────────────                ────────────────────────              ────────────────
Recherche.js ──────────────────────────────────────────────────────────► Géoplateforme IGN
                                                                         (adresse → coordonnées)
Carte.js ── GET /api/stations?lat&lon&rayon ──► route.js
                                               └► lib/prix-carburants.js ► API prix des carburants
                                                  (filtre, pagination,     (data.economie.gouv.fr,
                                                   mise en forme, cache)    mise à jour /10 min)
         ── GET /api/moyennes ─────────────────► moyennes nationales (agrégat avg, cache 1 h)
Leaflet ◄──────────────────────────────────────────────────────────────── tuiles OpenStreetMap
```

**Pourquoi passer par notre propre API plutôt qu'appeler l'API officielle depuis le navigateur ?**

- On ne renvoie au navigateur que ce dont il a besoin, dans un format simple (`prix.gazole`, `horaires`…).
- Le cache serveur (10 minutes, la fréquence de mise à jour officielle) évite de solliciter l'API à chaque visite.
- Les paramètres sont validés (erreur 400) et une panne de l'API est gérée proprement (erreur 502, message à l'écran).
- Le front ne dépend pas du format de la source : si elle change, seul `lib/prix-carburants.js` est à adapter.

**Pas de base de données** : la donnée officielle est déjà à jour, filtrable par distance (`within_distance`) et agrégeable (`avg`). La stocker reviendrait à la recopier et à la laisser vieillir.

## Organisation du code

```
app/
  page.js                 Page d'accueil : en-tête, carte, pied de page
  layout.js               Mise en page commune, polices, métadonnées
  api/stations/route.js   GET /api/stations : stations autour d'un point
  api/moyennes/route.js   GET /api/moyennes : prix moyens en France
components/
  CarteChargee.js         Charge la carte uniquement côté navigateur (Leaflet a besoin de window)
  Carte.js                État de l'application, carte, marqueurs, fiche station
  Recherche.js            Barre de recherche avec suggestions et géolocalisation
  ListeStations.js        Panneau : meilleurs choix, économie, liste triée
lib/
  prix-carburants.js      Appels à l'API officielle, pagination, nettoyage, cache
  horaires.js             Ouvert / fermé maintenant à partir des horaires
  geo.js                  Distance (haversine), formats, géocodage
  stations.js             Liste des carburants, nom affiché d'une station
data/
  noms-stations.json      Noms et enseignes connus (l'API officielle ne les fournit pas)
tests/                    Tests unitaires (node:test)
```

## Technologies

- **Next.js 16** (App Router, Route Handlers, `'use cache'` + `cacheLife`)
- **React 19** (hooks : `useState`, `useEffect`, `useMemo`, `useRef`)
- **Leaflet / React Leaflet** pour la carte
- **Tailwind CSS 4** pour le style
- **API publiques** : prix des carburants (ministère de l'Économie), géocodage (IGN), OpenStreetMap
- **ESLint**, tests avec **node:test**, déploiement continu sur **Vercel**

## Lancer le projet

Prérequis : Node.js 20 ou plus.

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # tests unitaires
npm run lint     # vérification du code
npm run build    # version de production
```

Variable facultative : `PRIX_CARBURANTS_API` permet de pointer vers une autre URL (une fausse API de test, par exemple).

## API du projet

`GET /api/stations?lat=45.764&lon=4.836&rayon=5`

```json
[{
  "id": "69100001", "nom": null, "marque": null,
  "adresse": "145, Rue Anatole France", "ville": "Villeurbanne", "cp": "69100",
  "lat": 45.769, "lon": 4.884, "h24": false,
  "prix": { "gazole": 2.006, "sp95": null, "e10": 1.899, "sp98": 1.989, "e85": null, "gplc": null },
  "maj":  { "gazole": "2026-12-08T15:02:00+00:00", "...": "..." },
  "ruptures": [], "services": ["Lavage automatique"],
  "horaires": [{ "jour": "Lundi", "ferme": false, "plages": [["07.00", "21.00"]] }]
}]
```

`GET /api/moyennes` → `{ "gazole": 2.037, "sp95": 1.984, ... }`

## Pistes d'amélioration

- Historique des prix et graphique d'évolution
- Stations favorites enregistrées dans le navigateur
- Itinéraire : stations les moins chères sur un trajet
- Mode sombre, application installable (PWA)

## Sources des données

- Prix des carburants : [data.economie.gouv.fr](https://data.economie.gouv.fr/explore/dataset/prix-des-carburants-en-france-flux-instantane-v2/), Licence Ouverte
- Adresses : [Géoplateforme IGN](https://geoservices.ign.fr/)
- Fond de carte : © les contributeurs [OpenStreetMap](https://www.openstreetmap.org/copyright)

---

© 2026 DJAKA
