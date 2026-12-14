# Commodity Dashboard

**Commodity Cockpit** rapproche les publications physiques et les prix datés, puis permet de tester une hypothèse économique. L’interface en français fonctionne dans un seul fichier HTML, sans serveur applicatif ni dépendance JavaScript à installer pour la consultation.

## Ouvrir la bonne version

- Sur une branche de travail, compiler les sources avec les commandes ci-dessous ou récupérer l’artefact `commodity-desk-preview` du contrôle d’interface lorsqu’il est disponible. L’artefact doit être décompressé avant ouverture.
- Sur [main](https://github.com/TheoTaillandier/Commodity-Dashboard), [télécharger le HTML publié](https://github.com/TheoTaillandier/Commodity-Dashboard/raw/refs/heads/main/index.html) et l’ouvrir dans un navigateur récent. Ce lien suit la production. Le fichier généré suivi dans Git appartient au robot de la branche principale.

```bash
python -m pip install -r requirements.txt
python scripts/build_dashboard.py
```

Ouvrir ensuite `index.html`. La reconstruction utilise les données du dépôt et fonctionne sans clé. Le fichier est autonome une fois construit. Ne pas lancer le collecteur pour une simple consultation.

## Parcours en trois minutes

1. **Desk** — Choisir Brent − WTI. Lire les deux prix spot du même jour, la variation depuis la dernière paire, puis comparer 30, 90 et 365 jours. Le trait doré marque la moyenne antérieure. Les flèches du clavier déplacent le curseur. Le registre permet de filtrer par identifiant, source ou état.
2. **Physique → Gaz** — Examiner le stockage France en saison, l’UE, les soutirages et le débit des terminaux. L’UE inclut la France. Une différence de remplissage en points ne donne aucun prix PEG.
3. **Scénarios → PEG / TTF** — Remplacer les hypothèses par deux côtés de marché cohérents, ajouter le coût de chaque tronçon puis tester un surcoût de congestion. Réduire la capacité ferme à zéro et observer l’effet sur le volume et le résultat.

| Vue | Usage et frontière de l’analyse |
|---|---|
| Desk | Huit indicateurs interactifs, statistiques descriptives, couvertures, contexte physique et contrôle des sources. |
| Marchés | Widgets indicatifs isolés, instruments exacts, accès fournisseurs, historiques officiels et agenda en heure de Paris. |
| Physique | Pétrole, gaz, GNL, agriculture et métaux. Quatre années civiles pour les séries disponibles, comparaisons de prix mensuels et données structurelles USGS. |
| Power FR | RTE, prévisions de demande, day-ahead FR, DE-LU, BE et IT-North. Les enchères fixent des prix de livraison. |
| Scénarios | Transport de gaz, arbitrage de destination GNL, coûts marginaux thermiques, import de métal, crack 3-2-1 et courbe mensuelle bid/ask. Exemples fictifs modifiables. |

**Courbe à terme.** Indiquer le produit, l’unité et l’heure de la coupe en UTC. Coller de 2 à 36 lignes Excel sans en-tête, avec un mois `AAAA-MM`, un bid et un ask séparés par des espaces, des tabulations ou des points-virgules. Les virgules décimales sont acceptées. Un mois absent, un ordre incohérent ou un bid supérieur à l’ask suspend le calcul. Les saisies restent en mémoire jusqu’au rechargement. L’export CSV porte sur les seules mesures publiées.

## Actualisation et repli

Le HTML embarque un instantané. À l’ouverture il vérifie la présence d’une collecte plus récente dans le dépôt. Un blocage réseau laisse la copie datée visible. Le bouton **Actualiser** force une vérification des trois fichiers. Les vues Power et Marchés disposent aussi de commandes d’actualisation. Power FR interroge Energy-Charts et RTE à l’ouverture de la vue, puis au plus toutes les 30 et 15 minutes en consultation passive. Les widgets TradingView sont chargés à la première visite de Marchés.

Les statuts et horodatages du registre distinguent mesure, période de livraison, publication connue et tentative de contrôle. Une mesure conservée après échec porte la mention de repli. Une source peut avoir répondu et rester ancienne. Une case vide indique une information non publiée ou absente. L’accès aux valeurs en séance, aux références de bourse et à leur redistribution dépend des fournisseurs.

## Architecture et contrôle

| Zone | Rôle |
|---|---|
| `app/template.html`, `styles.css`, `desk.css` | Structure, mise en page, styles adaptatifs et impression à l’écran. |
| `app/cockpit.js` | Navigation, synchronisation, marchés, physique et Power. |
| `app/analytics.js`, `power_metrics.js` | Fonctions de calcul indépendantes du DOM, contrôles et restitution des archives. |
| `app/desk.js`, `scenarios.js` | Comparaisons, registre, graphiques et scénarios en mémoire. |
| `scripts/update_data.py`, `physical_sources.py`, `eia.py`, `metals.py` | Collecte, contrôles et gestion des dernières observations vérifiées. |
| `data/` | Instantané, historique long, deux archives électriques et références datées EIA et métaux. Une référence ne doit jamais écraser une publication plus récente. |
| `scripts/build_dashboard.py` | Compilation des sources, échappement du JSON et encodage sans perte des archives électriques. |
| `scripts/audit.py` | Inventaire CSV par série, avec min, max, effectif, plus grand intervalle et lien source. |

Python 3.12 et Node 22 conviennent pour la validation. Le navigateur sert aux seuls tests d’interface.

```bash
python -m unittest discover -s tests -v
python scripts/build_dashboard.py
python -m scripts.audit > series-local.csv
npm test
npm install --ignore-scripts
npx playwright install chromium
npm run test:ui
```

`CHROMIUM_PATH` peut désigner un exécutable local compatible. `npm run test:live` est une sonde réseau distincte. Un échec garde les captures et les diagnostics dans `ui-report/`. La disponibilité des cotations tierces n’est jamais déduite des tests hors ligne.

Le collecteur de `main` est programmé toutes les deux heures. Chaque publication conserve sa cadence propre. Le workflow compile une première fois sur la dernière copie puis teste les archives après collecte. Les traitements de fond peuvent être retardés ou bloqués. Les secrets GIE_API_KEY et ENTSOE_API_TOKEN restent dans le collecteur. L’option EEX_NGP_REDISTRIBUTION_ALLOWED est désactivée par défaut et ne confère aucun droit. Sans authentification, la collecte retire les séries correspondantes. Tester une collecte locale dans une copie séparée.

## Références et limites

- [Méthodes, unités et conventions de calcul](methodology.md)
- [Registre des sources et accès](docs/source-register.md) et [inventaire daté des séries](docs/series.csv)
- [Rapport de validation, performances et priorités](docs/review.md)
- [Changelog](CHANGELOG.md) et [journal de maintenance](docs/agent-journal.md)

Aucun ordre, compte de courtage ou signal automatique. Le dashboard ne connaît ni les droits de transport d’un utilisateur, ni ses tarifs, ni les cotations réellement négociables. Utiliser uniquement des données autorisées, y compris dans les scénarios locaux.

<details>
<summary>Sources par famille et liens utiles</summary>

### Cotations, énergie et gaz

| Source | Données utilisées | Fréquence, nature et accès |
|---|---|---|
| [TradingView](https://www.tradingview.com/) — notamment OANDA et Capital.com | Cartes et graphiques de prix indicatifs ; FX et instruments sélectionnables. | Widgets externes. Cadence et délai propres au fournisseur et au symbole. Plusieurs instruments sont des CFD ; aucune API Capital.com directe n’est connectée. |
| [EIA Brent](https://www.eia.gov/dnav/pet/hist_xls/RBRTEd.xls), [WTI](https://www.eia.gov/dnav/pet/hist_xls/RWTCd.xls) et [Henry Hub](https://www.eia.gov/dnav/ng/NG_PRI_FUT_S1_D.htm) | Brent Europe, WTI Cushing, gaz Henry Hub. | Observations quotidiennes publiées avec décalage, en $/bbl ou $/MMBtu. Ce ne sont pas des cotations en séance. |
| [EIA — Weekly Petroleum Status Report](https://www.eia.gov/petroleum/supply/weekly/) | Stocks commerciaux de brut hors SPR, produits pétroliers et flux US. | Hebdomadaire. Stocks en volumes ; flux en volumes par jour. |
| [EIA — Weekly Natural Gas Storage Report](https://ir.eia.gov/ngs/ngs.html) | Stockage gazier US, variation et écart à la moyenne cinq ans. | Hebdomadaire, en Bcf. |
| [FRED](https://fred.stlouisfed.org/series/DCOILBRENTEU), repli [datasets/oil-prices](https://github.com/datasets/oil-prices) | Historique des séries Brent/WTI issues de l’EIA. | Quotidien publié. FRED est un diffuseur de ces séries ; le miroir est un repli technique identifié. Aucun prix inventé les jours sans observation. |
| [GIE AGSI+](https://agsi.gie.eu/) | Stockage gazier France/UE, remplissage et flux associés. | Quotidien selon publication : %, TWh, GWh/j. API avec clé GIE utilisée côté GitHub Actions. |
| [GIE ALSI](https://alsi.gie.eu/) | Stocks de GNL et send-out France/UE. | Quotidien. Stock liquide en milliers de m³ et send-out en GWh/j ; accès ALSI requis avec la clé GIE. |
| [Banque mondiale — Pink Sheet](https://www.worldbank.org/en/research/commodity-markets) | Série « Natural gas, Europe », référence TTF depuis avril 2015. | Moyennes **mensuelles**, initialement en $/MMBtu, utilisées pour l’historique et le repère publié. |
| [BCE — taux de change](https://data.ecb.europa.eu/) | Change moyen mensuel USD pour 1 EUR, série `EXR.M.USD.EUR.SP00.A`. | Conversion TTF : $/MMBtu × 3,412141633 ÷ USD/EUR = €/MWh, avec le change du même mois. |
| [EIA — Today in Energy](https://www.eia.gov/rss/todayinenergy.xml) | Articles de contexte datés pour les vues pétrole/gaz. | Flux RSS ; ce n’est pas un fil de marché en temps réel. |

### Agriculture et métaux

| Source | Données utilisées | Fréquence, nature et accès |
|---|---|---|
| [USDA — WASDE](https://www.usda.gov/about-usda/general-information/staff-offices/office-chief-economist/commodity-markets/wasde-report), repli [archive officielle NAL ESMIS](https://esmis.nal.usda.gov/publication/world-agricultural-supply-and-demand-estimates) | Bilans de production, consommation, échanges et stocks agricoles. | Estimations mensuelles par campagne. Les unités d’origine sont précisées dans les mesures. |
| [USDA NASS — Crop Progress](https://esmis.nal.usda.gov/publication/crop-progress) | État des cultures et progression des récoltes US. | Hebdomadaire en saison, en %. Semaine mesurée et date publiée distinctes ; une comparaison absente reste absente. Recherche des publications décalées après jour férié. |
| [FranceAgriMer — Céré’Obs](https://cereobs.franceagrimer.fr/) | Tableaux nationaux blé/maïs : semis, récolte, conditions. | Publications hebdomadaires XLS, mesures en %. Campagne de récolte explicite. Attribution FranceAgriMer conservée. |
| [USDA FAS — PS&D café](https://apps.fas.usda.gov/psdonline/downloads/psd_coffee_csv.zip) | Production et stocks finaux prévus de café au Brésil et au Vietnam. | Estimations par campagne et mises à jour PS&D. Milliers de sacs de 60 kg à la source, millions à l’écran. Ce ne sont pas les stocks certifiés ICE. |
| [ICCO — communiqué du bulletin trimestriel](https://www.icco.org/quarterly-bulletin-of-cocoa-statistics-2/) | Production mondiale de cacao, broyages et stocks finaux estimés. | Quelques faits du communiqué public, en millions de tonnes. Aucun bulletin payant collecté ; campagne affichée telle que publiée, même si elle est ancienne. |
| [USGS — Mineral Commodity Summaries](https://www.usgs.gov/centers/national-minerals-information-center/mineral-commodity-summaries) | Repères de production mondiale de cuivre et d’aluminium. | Estimations annuelles ; ce ne sont ni des cours ni des stocks d’entrepôts LME. |

### Électricité et références complémentaires

| Source | Données utilisées | Fréquence, nature et accès |
|---|---|---|
| [RTE / ODRE — éCO₂mix national temps réel](https://opendata.reseaux-energies.fr/explore/dataset/eco2mix-national-tr/) | Consommation, production par filière, échanges et intensité CO₂ France. | Mesures provisoires au quart d’heure, selon disponibilité. MW à la source, GW et parts du mix dans l’interface. Lecture publique directe et archive du collecteur. |
| [Fraunhofer ISE — Energy-Charts](https://www.energy-charts.info/charts/price_spot_market/chart.htm?c=FR) | Prix day-ahead FR, DE-LU, Belgique et Italie du Nord. | Créneaux en €/MWh. Licence CC BY 4.0 contrôlée dans les réponses ; attribution Bundesnetzagentur/SMARD conservée lorsqu’elle est fournie. |
| [ENTSO-E Transparency](https://transparency.entsoe.eu/) | Prévisions de demande day-ahead FR/DE-LU, documents A65/A01. | MW, prévisions datées. Jeton nécessaire, utilisé uniquement côté collecte. |
| [Sodir — production norvégienne](https://www.sodir.no/en/whats-new/news/production-figures/) | Repère de production pétrole, LGN et condensats. | Publication mensuelle provisoire. Repère documentaire daté ; collecte automatique non connectée. |

EEX, ICE, LME, EPEX et Trading Economics servent aussi de **liens de référence**. Un lien affiché ne signifie pas qu’un flux de données est intégré.


</details>
