# Registre des sources

## État de la refonte du 14 décembre 2026

[Inventaire série par série](series.csv) issu de `python -m scripts.audit`. Les 104 lignes couvrent les 88 indicateurs de l’instantané, les moyennes TTF et Power France, quatre archives d’enchères et dix champs RTE par heure. Quand n vaut 1, le fichier embarque uniquement la dernière mesure de cet indicateur. Les dates de début et fin d’une série mensuelle représentent le mois. L’intervalle maximal inclut week-ends, changements de mois et jours de fermeture. Les espaces vides dénotent une information inconnue. Les liens externes restent séparés des observations locales. Les états d’octobre ci-dessous sont historiques.

### Contrôles de collecte

| Famille | Produit, droit et cadence | Validation et observation de la revue |
|---|---|---|
| EIA spot pétrole | [Brent Europe FOB](https://www.eia.gov/dnav/pet/hist_xls/RBRTEd.xls) et [WTI Cushing FOB](https://www.eia.gov/dnav/pet/hist_xls/RWTCd.xls), $/bbl, séances différées. [Réutilisation EIA](https://www.eia.gov/about/copyrights_reuse.php) | Vérification de Sourcekey, Date et Dollars per Barrel dans Data 1. Les deux classeurs ont confirmé le 8 décembre à 101,36 et 84,21. L’ancienne page HTML ne fournissait plus les lignes attendues. FRED et le miroir GitHub restent des replis identifiés. |
| EIA WPSR | [Publication](https://www.eia.gov/petroleum/supply/weekly/) et [calendrier](https://www.eia.gov/petroleum/supply/weekly/schedule.php). Hebdomadaire, semaine finissant le vendredi. Publication habituelle mercredi 10 h 30 New York, exceptions 2027 intégrées. | Les anciens CSV table1 et table4 répondaient 403. Treize classeurs officiels contrôlés pour la semaine au 4 décembre. Brut commercial également confirmé par [psw00.json](https://ir.eia.gov/wpsr/psw00.json) à 424,555 M bbl, publication du 9 décembre. |
| Gaz US | [Henry Hub](https://www.eia.gov/dnav/ng/NG_PRI_FUT_S1_D.htm) en $/MMBtu spot, [stockage](https://ir.eia.gov/ngs/ngs.html) en Bcf et [agenda](https://ir.eia.gov/ngs/schedule.html) | Lecture des colonnes et des dates. Le tableau gaz comporte aussi des futures, exclus du champ spot. Les publications de stock se font habituellement jeudi 10 h 30 New York, hors exceptions documentées. |
| Gaz UE et GNL | [AGSI+](https://agsi.gie.eu/) et [ALSI](https://alsi.gie.eu/), jour gazier. [GIE, règles de citation](https://iip.gie.eu/data-usage). Clé individuelle, attribution visible | FR et UE conservées au 13 décembre, dernières tentatives enregistrées en erreur. 1 443 points AGSI+ pour chaque zone, 14 valeurs ALSI par zone. Prochain appel ALSI limité à 90 lignes par zone, sans garantie de disponibilité. Les opérateurs indiquent le caractère estimé ou déclaré quand disponible. Les séries retirées en l’absence de clé ne sont pas ressuscitées par le navigateur. |
| TTF | [Banque mondiale](https://www.worldbank.org/en/research/commodity-markets), Natural gas, Europe, mensuel en $/MMBtu, [BCE](https://data.ecb.europa.eu/) EXR.M.USD.EUR.SP00.A, [réutilisation BCE](https://www.ecb.europa.eu/services/using-our-site/disclaimer/html/index.en.html) | 47 mois de janvier 2023 à novembre 2026. La description du classeur confirme TTF à compter d’avril 2015. Mois courant exclu. La conversion utilise le change du même mois. Le NGP spot reste soumis aux [droits EEX](https://www.eex.com/en/market-data/licensing-policies). |
| Électricité | [Energy-Charts](https://api.energy-charts.info/) et [Bundesnetzagentur / SMARD](https://www.smard.de/en/datennutzung), CC BY 4.0, enchères en EUR/MWh | 8 356 périodes FR, 8 452 DE-LU, 7 012 BE et 7 012 IT-North. Vérification du 21 novembre 2026 sur la [requête FR](https://api.energy-charts.info/price?bzn=FR&start=2026-11-20&end=2026-11-22). Les 96 prix de la journée sont nuls au sens JSON. Aucune interpolation. |
| RTE et ENTSO-E | [éCO2mix national](https://opendata.reseaux-energies.fr/explore/dataset/eco2mix-national-tr/) et [plateforme ENTSO-E](https://transparency.entsoe.eu/), lecture selon les conditions des jeux. Les prévisions A65/A01 exigent un jeton. | 2 046 observations horaires RTE sous forme de derniers relevés disponibles. Un trou de deux heures entre deux timestamps UTC autour du passage à l’heure d’hiver. Production nucléaire observée en MW, distincte de la disponibilité du parc. Maximum ENTSO-E des valeurs reçues sur 24 h, contrôle FR en erreur dans l’instantané. |
| Métaux | The World Bank, Commodity Prices, Pink Sheet, données de règlement LME agrégées par la Banque mondiale, Bloomberg Finance L.P., Engineering and Mining Journal, Platts Metals Week et Thomson Reuters Datastream selon la série. [Catalogue CC BY 4.0](https://datacatalog.worldbank.org/search/dataset/0038238/commodity-prices-history-and-projections), [conditions](https://www.worldbank.org/ext/en/legal/terms-conditions/datasets) | La vue Physique reprend les variations sur douze mois. Marchés présente séparément les moyennes mensuelles de la Banque mondiale. Colonnes Aluminum, Copper, Nickel et Zinc en dollars par tonne métrique contrôlées dans le [classeur mensuel](https://thedocs.worldbank.org/en/doc/74e8be41ceb20fa0da750cda2f6b9e4e-0050012026/related/CMO-Historical-Data-Monthly.xlsx). Aucune republication d’un flux [LME](https://www.lme.com/en/market-data/market-data-licensing/data-distribution), de spreads cash–3M, de stocks ou de primes. Les volumes USGS 2025 sont des repères structurels. |
| Agriculture | [WASDE](https://www.usda.gov/about-usda/general-information/staff-offices/office-chief-economist/commodity-markets/wasde-report), [NASS](https://esmis.nal.usda.gov/publication/crop-progress), [Céré’Obs](https://cereobs.franceagrimer.fr/), [USDA FAS](https://www.fas.usda.gov/data/commodities/coffee), [ICCO](https://www.icco.org/) | Rapport de décembre, estimations café de juillet et communiqué cacao d’août. Les comparaisons portent selon le champ sur le rapport précédent, N−1 ou une référence cinq ans. Crop Progress n’a pas fourni de lecture récente exploitable, contrôle dégradé et mesures anciennes signalées. Seuls agrégats et dates utiles sont conservés. |
| Écran Marchés | Dix cartes, 19 historiques, quatre spreads et saisie locale. | Tracés SVG intégrés. Les liens de contrats n’ouvrent une bourse que sur demande. Les CFD de la version précédente et les widgets TradingView sont absents de `index2.html`. |

### Séries natives dans index2.html

Le fichier [market_reference.json](../data/market_reference.json) contient les observations disponibles à la revue. Les chiffres proviennent du programme `python -m scripts.markets`, dont l’écriture se fait après validation des réponses. L’exploitation réutilise le classeur de la Banque mondiale déjà téléchargé par le collecteur. L’instantané récent est prioritaire. Les dates, unités et bornes sont dans [l’inventaire](series.csv).

| Série et référence | Cadence, contrôles et état au 14 décembre 2026 |
|---|---|
| U.S. Energy Information Administration · [RNGWHHD](https://www.eia.gov/dnav/ng/hist_xls/RNGWHHDd.xls) | Henry Hub Louisiana. 982 observations quotidiennes du 3 janvier 2023 au 8 décembre 2026. $/MMBtu. Repli sur la ligne spot du tableau EIA. |
| U.S. Energy Information Administration · [Essence regular FOB](https://www.eia.gov/dnav/pet/hist_xls/EER_EPMRU_PF4_RGC_DPGd.xls) et [ULSD n° 2](https://www.eia.gov/dnav/pet/hist_xls/EER_EPD2DXL0_PF4_RGC_DPGd.xls) | US Gulf Coast, $/gal, 982 observations par produit sur la même période. Identifiants, unités, dates Excel, minimum de 52 points et âge maximal de 12 jours à l’entrée. [Conditions de réutilisation EIA](https://www.eia.gov/about/copyrights_reuse.php). Les cours sont publiés avec délai. |
| Banque centrale européenne · [taux de référence](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html), [CSV complet](https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist.zip), [API de vérification](https://data-api.ecb.europa.eu/service/data/EXR/D.USD+GBP+JPY.EUR.SP00.A?lastNObservations=20&format=csvdata) | Devises par euro, 1 010 dates par devise du 2 janvier 2023 au 14 décembre 2026. Les trois derniers taux de l’API concordent avec le ZIP pour USD, GBP et JPY. Les variations et conversions sont calculées dans le cockpit. [Conditions BCE](https://www.ecb.europa.eu/services/using-our-site/disclaimer/html/index.en.html). |
| The World Bank · [Commodity Prices, Pink Sheet](https://www.worldbank.org/en/research/commodity-markets) · [catalogue](https://datacatalog.worldbank.org/search/dataset/0038238/commodity-prices-history-and-projections) | 47 moyennes mensuelles par instrument de janvier 2023 à novembre 2026. Vérification du nom, de l’unité et de la période. Mois courant exclu. Doublons et dates incohérentes refusés. Moyennes arrondies à six décimales au maximum, évolutions et spreads calculés. |

**Attribution des séries mensuelles.** The World Bank · Commodity Prices, Pink Sheet, onglet Description du classeur. [Licence CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) et [conditions applicables à transmettre en cas de réutilisation](https://www.worldbank.org/ext/en/legal/terms-conditions/datasets). Les agrégats mensuels sont distincts des flux sous-jacents, qui peuvent relever de droits propres.

- Énergie. TTF et Henry Hub, Bloomberg Finance L.P., World Gas Intelligence, Thomson Reuters Datastream, The Wall Street Journal et Banque mondiale.
- Agriculture. SRW n° 2 et maïs jaune n° 2, USDA et Bloomberg Finance L.P. Arabica autres doux et cacao, indicateurs ICO et ICCO, Complete Coffee Coverage, Thomson Reuters Datastream, Bloomberg Finance L.P. et Banque mondiale.
- Métaux. Sources indiquées dans le tableau de collecte pour les quatre métaux de base. Pour l’or, Bloomberg Finance L.P., Kitco, FMI, London Bullion Market, Metals Week, Platts Metals Week, Shearson Lehman Brothers, Thomson Reuters Datastream et Banque mondiale. À partir de juin 2025, moyenne des taux spot quotidiens. Auparavant, fixing londonien de l’après-midi.

**Disponibilité.** Le collecteur a lu les documents sans authentification. Le CSV de l’API BCE a répondu avec les trois calendriers et un en-tête autorisant les lectures inter-origines. Le navigateur de test n’a pas reçu la réponse à l’appel direct. Le test avec le CSV capturé valide le traitement de la réponse, et la panne a laissé les niveaux datés visibles. Les séries EIA et Banque mondiale passent par le collecteur. Aucun accès de marché ou droit de capacité n’est présumé.

### Détail des codes EIA

Les liens binaires exacts, dates et plages observées sont dans l’inventaire. Les stocks WCESTUS1, W_EPC0_SAX_YCUOK_MBBL, WCESTP31, WGTSTUS1, WDISTUS1, WKJSTUS1 et WCSSTUS1 sont divisés par 1 000 pour passer de milliers à millions de barils. Les flux WCRFPUS2, WCRIMUS2, WCREXUS2, WCRRIUS2 et WGFUPUS2 sont divisés par 1 000 pour obtenir des millions de barils par jour. WPULEUS3 est un pourcentage d’utilisation des capacités opérables. La [méthode WPSR](https://www.eia.gov/petroleum/supply/weekly/pdf/wpsr-methodology.pdf) explique la portée du product supplied. Cette mesure approche la demande intérieure en aval du système primaire.

Les références EIA et Banque mondiale conservées dans le dépôt sont datées. Les instantanés réguliers deviennent prioritaires dès qu’ils atteignent la même période. Le HTML présente les échecs historiques des routes remplacées à part dans le registre. Les appels EIA sont limités par l’âge du dernier contrôle et la date attendue du prochain rapport. Les défauts temporaires font l’objet d’au plus trois essais. Une interdiction d’accès ne déclenche pas de boucle de requêtes.

### Options testées et écartées

- Les [débits de stockage ODRÉ](https://odre.opendatasoft.com/explore/dataset/debit-quotidien-stockages-gaz/) de Storengy et Teréga et les [stocks](https://odre.opendatasoft.com/explore/dataset/stock-quotidien-stockages-gaz/) s’arrêtent au 31 octobre dans les réponses consultées. Ils permettent un futur rapprochement historique par PITS.
- Les [terminaux GNL ODRÉ](https://odre.opendatasoft.com/explore/dataset/evolution-journaliere-stocks-gnl-terminaux-methaniers/) remontent au 6 avril 2025 au plus récent. La série PEG consultée décrit un volume mensuel d’échange. Elle ne contient pas de bid/ask.
- [ENTSOG](https://transparency.entsog.eu/) reste une source à examiner par point directionnel et par opérateur avec des droits explicites. Un flux physique agrégé ne mesure pas à lui seul une capacité encore réservable. L’intégration n’est pas activée.
- Les cotations en séance PEG, TTF, JKM, NBP, EUA, les primes et les coûts de fret n’ont pas été transformées en série de marché en l’absence d’un flux exploitable et autorisé. Les scénarios acceptent les hypothèses saisies localement.

---

## Archives de la revue d’octobre 2026

État initial vérifié dans main le 12 octobre 2026, commit 2f57954843893dd0a342d4181e3d17050fccbe27. Ce registre décrit le code et l'instantané publiés ; il n'est pas une garantie permanente de disponibilité. Compléter les validations avec date et preuve lors des interventions.

| Données | Source / accès | Cadence et définition | État initial |
|---|---|---|---|
| Brent, WTI, gaz US, cuivre, or en séance | Widgets TradingView/OANDA | Cours indicatifs du fournisseur ; produit, horaire et délai à vérifier | Présents ; revoir la taille, le fond et les doublons |
| Brent Europe, WTI Cushing | https://www.eia.gov/dnav/pet/pet_pri_spt_s1_d.htm | Spot physique quotidien différé, $/bbl | Dernier jour affiché : 6 octobre 2026 |
| Henry Hub | https://www.eia.gov/dnav/ng/NG_PRI_FUT_S1_D.htm | Spot physique quotidien différé, $/MMBtu | Dernier jour affiché : 6 octobre 2026 |
| Historique pétrole | FRED DCOILBRENTEU/DCOILWTICO, repli datasets/oil-prices | Séries quotidiennes EIA ; jours sans observation absents | Environ un an ; N−2/N−3 à charger |
| Stocks et flux pétrole US | EIA WPSR, ir.eia.gov/wpsr | Hebdomadaire ; stocks et débits distincts | Période 2 octobre, publication 7 octobre 2026 |
| Stockage gaz US | EIA WNGSR, ir.eia.gov/ngs | Hebdomadaire ; bcf, variation, écart moyenne cinq ans | Période 2 octobre 2026 |
| Stockage France/UE | https://agsi.gie.eu/ API x-key, secret GIE_API_KEY | Quotidien ; % plein, TWh, GWh/j ; statut confirmé/estimé | 600 jours reçus par région, dernière journée 10 octobre ; 2023/2024 incomplets |
| Terminaux GNL France/UE | https://alsi.gie.eu/ même clé, accès ALSI requis | Quotidien ; stock liquide et send-out énergétique distincts | Dernière journée 10 octobre 2026 |
| Production Norvège | https://www.sodir.no/en/whats-new/news/production-figures/ | Publication mensuelle provisoire, pétrole + LGN + condensats | Repère août 2026 ; automatique indisponible |
| Bilans agricoles | USDA WASDE | Estimations mensuelles ; vérifier les colonnes de révision | Rapport octobre 2026 collecté |
| État et récoltes US | USDA NASS Crop Progress / esmis.nal.usda.gov | Hebdomadaire en saison ; état vs N−1, récolte vs moyenne cinq ans | Source en erreur ; dernière période conservée : 28 septembre |
| Métaux | USGS MCS 2026 | Estimations annuelles ; ce ne sont pas des stocks LME | Repères structurels 2025 |
| Actualités physiques | https://www.eia.gov/rss/todayinenergy.xml | Articles datés de contexte | Dernier article collecté : 7 octobre |
| Power FR physique | ODRE eco2mix-national-tr, https://odre.opendatasoft.com/api/explore/v2.1/catalog/datasets/eco2mix-national-tr/records | RTE provisoire au quart d'heure ; MW, échanges négatifs = export | Dernière mesure instantané : 12 octobre 05:30 UTC ; lecture directe navigateur |
| Prévisions de demande FR/DE-LU | ENTSO-E A65/A01 ; secret ENTSOE_API_TOKEN | Day-ahead ; MW, prévision datée | Deux zones collectées |
| Prix électriques FR/DE-LU | https://api.energy-charts.info/price | Prix day-ahead de chaque livraison, EUR/MWh ; exiger CC BY 4.0 dans chaque réponse | Attribution Bundesnetzagentur/SMARD ; lecture directe et archive, historique accumulé limité |
| Intraday France ID1/ID3 | EPEX | Marché différent du day-ahead et de l'équilibrage | Pas de flux ouvert réutilisable vérifié ; aucun prix de substitution |
| TTF, PEG, JKM | EEX/ICE, liens de référence | Indices ou futures selon produit | Liens uniquement dans la version initiale |

## Pistes déjà explorées, non encore livrées dans main
- GIE : pagination size=300 avec from/to depuis le 1er janvier N−3 ; toutes les pages déclarées, pour la comparaison annuelle France.
- Brent : étendre les séries quotidiennes EIA/FRED au 1er janvier N−3.
- Power FR : backfill annuel de l'API Energy-Charts ; moyennes quotidiennes pondérées par durée, journées Paris de 23/25 h et passage heure/quart d'heure.
- TTF courant : fichier public EEX https://gasandregistry.eex.com/Gas/NGP/TTF_NGP_15_Mins.csv ; vérifier statut final/provisoire, journée gazière, heure LET, disponibilité et conditions d'usage. Repli historique public sur 60 jours.
- TTF long : Pink Sheet Banque mondiale, colonne Natural gas, Europe ; moyennes mensuelles TTF depuis avril 2015, $/MMBtu. Conversion en €/MWh avec le change moyen du même mois BCE EXR.M.USD.EUR.SP00.A : multiplier par 3,412141633 puis diviser par USD/EUR. Ne pas inventer des clôtures quotidiennes à partir de ces moyennes.
- Référence de forme et de transparence des données : https://github.com/lptva/gb-power-dashboard ; l'adapter à la France et aux besoins du cockpit.

## Méthode de validation d'une nouvelle source
Documenter URL officielle, produit exact, unité, fréquence, observation/publication/collecte, authentification, conditions d'utilisation, limites de requêtes, couverture historique, contrôles, repli et date de la dernière vérification. Une source proposée reste marquée « à vérifier » tant qu'une réponse utilisable et les droits n'ont pas été établis.


## 12 octobre 2026 — Refonte en cours de validation
- Référence de présentation supplémentaire : https://github.com/ronysitepu/commodity-dashboard (pas de licence déclarée). Organisation observée : cartes compactes, tableaux et catégories. Interface réimplémentée indépendamment ; aucune copie de ses prix ni de son code.
- NGP EEX : accès public confirmé, mais republication systématique restreinte. Collecte désormais désactivée par défaut ; condition explicite de droits. Le TTF mensuel Banque mondiale/BCE reste affiché avec sa fréquence.
- Crop Progress : le rapport officiel du 5 octobre existe à https://esmis.nal.usda.gov/sites/default/release-files/796095/prog4026.txt. Collecte corrigée pour examiner les pages de publication datées et garder la plus récente réponse valide.
- Historiques longs : archive préparée le 2 octobre conservée séparément ; fusion par date avec priorité aux observations récentes. Le workflow doit confirmer le nouveau chargement complet GIE avant de présenter 2023/2024 comme reçues.

## Couverture livrée le 12 octobre 2026
- France/UE AGSI : 1379 observations par région, du 1er janvier 2023 au 10 octobre 2026. Les quatre courbes annuelles sont réellement disponibles.
- Brent/WTI : 951/937 observations quotidiennes depuis 2023, dernière date 6 octobre 2026.
- Power FR : 1381 moyennes quotidiennes de journées complètes depuis 2023 jusqu’au 12 octobre 2026 ; prix FR/DE-LU de demain reçus. Licence CC BY 4.0 contrôlée. RTE a livré une mesure du 12 octobre 14:15 UTC.
- Banque mondiale/BCE : 45 moyennes mensuelles TTF 2023–septembre 2026 ; ce sont des niveaux mensuels, explicitement séparés d’un cours en séance.
- USDA Crop Progress 5 octobre : les comparaisons N−1 sont absentes (« NA »). Le parseur doit conserver les valeurs actuelles sans inventer la comparaison. La semaine mesurée est le 4 octobre ; publication le 5. Aucun report de la comparaison N−1 du rapport précédent sur ce nouveau rapport.

## 13 octobre 2026 — Instruments, pétrole et comparateurs Power
- Sélecteur TradingView : ICEENDEX:TFM1!, NYMEX:JKM1!, LME:CA1!/AH1!, CBOT:ZW1!/ZC1!, EURONEXT:EBM1!/EMA1!, ICEUS:KC1!/CC1!, OANDA:EURUSD/EURGBP/EURJPY. Références mensuelles continues et unités affichées. Pages publiques LME/MATIF/TTF/JKM vérifiées ; l’accès à chaque instrument dans les widgets gratuits reste soumis au fournisseur. Pas de substitution COMEX → LME, ni de contrat mensuel → benchmark 3 mois.
- Trading Economics : https://widgets.tradingeconomics.com/getting-started et son application officielle demandent un Subscription Plan. Aucun service payant activé. Liens publics TTF et https://tradingeconomics.com/commodity/liquefied-natural-gas-japan-korea ajoutés.
- EIA WPSR psw00.json : 196 mesures hebdomadaires de stocks commerciaux hors SPR du 6 janvier 2023 au 2 octobre 2026. Le parseur conserve quatre années civiles ; valeurs supprimées, invalides et futures exclues.
- Energy-Charts /price : réponses BE et IT-North vérifiées le 13 octobre, 960 créneaux par zone reçus, dernière livraison 13 octobre 21:45 UTC. CC BY 4.0 / Bundesnetzagentur SMARD déclaré dans chaque réponse. FR/DE-LU restent conservés à leur date de collecte antérieure. Les quatre zones sont désormais collectées et comparables sans modifier les prévisions ENTSO-E FR/DE.

### Vérification réelle des widgets du 13 octobre
Les widgets publics refusent TTF ICE Endex, JKM NYMEX, cuivre/aluminium LME, CBOT blé/maïs et ICE US café/cacao, avec notification « Symbole disponible uniquement sur TradingView ». MATIF blé/maïs, Brent et EURJPY ont chargé en ligne. Les références refusées proposent un accès externe explicite. Les graphiques indicatifs blé/maïs OANDA et café/cacao Capital.com ont réellement chargé lors du contrôle fournisseur 38378069777. TTF et JKM en séance, cuivre/aluminium LME restent en accès externe ; le TTF mensuel embarqué reste consultable. Aucun benchmark officiel n’est remplacé silencieusement.

## 13 octobre 2026 — Deuxième ligne de cotations
- Cinq nouvelles cartes : OANDA:WHEATUSD, OANDA:CORNUSD, CAPITALCOM:COFFEE, CAPITALCOM:COCOA, CAPITALCOM:ALUMINUM. Prix et variations chargés dans les widgets publics Single Quote ; captures en ligne inspectées. Ce sont des CFD indicatifs ; l’aluminium ne représente pas le benchmark LME officiel. Les cinq cartes précédentes restent en première ligne.
- Distribution actuelle : widgets TradingView. Une cotation OANDA/Capital.com dans ce widget ne constitue pas une connexion directe à leur API.
- Autre diffusion étudiée : API officielle Capital.com https://open-api.capital.com/ (REST et WebSocket, environnement démo disponible). Authentification par compte et clé API nécessaire ; couverture des instruments et droits de réutilisation à vérifier avant connexion. Aucun compte, abonnement ni flux direct activé. Trading Economics nécessite un plan pour son intégration, comme indiqué plus haut.

## 14 octobre 2026 — Sources physiques supplémentaires vérifiées
- FranceAgriMer Céré’Obs : API publique `/cereobs-sp/api/public/publications/getPublicationParDerniereSemaine`, tableaux nationaux XLS via `rapportExcel?idPublication=…`. Seules les métadonnées et mesures nationales sont conservées ; les contacts régionaux présents dans l’index ne sont ni utilisés ni copiés dans le dépôt. Rapport mesuré au 5 octobre, publié le 9 : maïs récolte 2026 (récolté 84 %, bonnes/très bonnes 22 %), semis blé récolte 2027 (4 %). En-tête de reproduction : mention de la source obligatoire, attribution et lien conservés. L’archive data.gouv.fr maïs (Licence Ouverte 2.0) s’arrête à S35 ; elle n’est pas présentée comme la dernière semaine.
- USDA FAS café : https://apps.fas.usda.gov/psdonline/downloads/psd_coffee_csv.zip . PS&D café vert, données nationales Brésil/Vietnam. Unité originale : milliers de sacs de 60 kg ; conversion affichée en millions. Campagne 2026/27, mois de mise à jour du fichier juillet 2026. Production et stocks finaux prévus, comparaison à la campagne précédente ; aucune cotation live ni inventaire certifié ICE.
- ICCO : dernier communiqué trimestriel public via https://www.icco.org/quarterly-bulletin-of-cocoa-statistics-2/ . Communiqué du 31 août 2026 : production 4,733 Mt, broyages 4,649 Mt, stocks estimés 1,309 Mt, campagne 2024/25. Les chiffres 2025/26 sont temporairement retenus par la source ; ne pas les inventer. Trois faits du communiqué seulement, aucun bulletin payant téléchargé.
- USDA Crop Progress : la publication du mardi 13 octobre est réellement reçue (semaine du 11). L’index ancien ne doit pas arrêter la recherche avant les pages datées récentes. WASDE octobre : archive officielle https://esmis.nal.usda.gov/sites/default/release-files/796099/wasde1026.txt vérifiée comme repli à l’ancien endpoint USDA.
- LME : inventaires sous conditions d’accès/réutilisation, aucun flux automatique publiable vérifié dans ce passage. Capital.com REST/WebSocket : accès compte/clé et droits à établir, non connecté. Futures TTF/JKM/LME exacts restent externes ; CFD cuivre/aluminium sont explicitement distincts.
