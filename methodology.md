# Méthodologie du Commodity Cockpit

## Ce que signifient les chiffres

| Étiquette | Sens | Exemple |
|---|---|---|
| Observé provisoire | Mesure publiée, susceptible de révision | Consommation et production RTE éCO2mix |
| Calculé | Opération déterministe sur des mesures datées | Demande résiduelle = consommation − éolien − solaire |
| Saisie locale | Prix fourni par le lecteur, sans validation externe du marché | PEG bid et TTF ask sur la même livraison |
| Repère daté | Publication officielle différée, sans prétention de temps réel | Spot Brent EIA, stockage GIE, récoltes USDA |
| Structurel | Estimation annuelle, inadaptée à un signal de séance | Production minière USGS |

Les niveaux de stockage, les débits, les cotations CFD, les prix spot quotidiens et les contrats à terme sont des objets distincts. Le site ne calcule pas de variation de prix à partir d'un seul chiffre physique. Les sources sans droit de rediffusion vérifié, notamment les cours live TTF, PEG, JKM et certains prix électriques, restent des liens explicites.

## Comparaisons de la vue Desk

Les timestamps de livraison restent en UTC jusqu’au regroupement dans le fuseau Europe/Paris. Les séries calendaires sans heure restent des dates civiles. Un prix spot Brent et un prix spot WTI n’entrent dans l’écart que si leurs dates sont identiques. Les doublons identiques se résument à une observation. En cas de conflit, l’appariement écarte la date. La dernière observation d’une jambe seule ne fait jamais avancer le spread.

Pour une fenêtre de D jours terminée en t, les références utilisent [t − D, t[. La courbe ajoute t au tracé. La variation porte sur la dernière paire disponible avec une tolérance maximale de cinq jours pour le pétrole, un jour pour les données quotidiennes et sept jours pour les relevés hebdomadaires. Les ruptures plus longues coupent le trait. Les taux de remplissage et d’utilisation varient en points. Les jours ouvrés du pétrole ne sont pas assimilés à des jours calendaires attendus.

- Moyenne arithmétique et écart-type d’échantillon avec dénominateur n − 1. Le z-score du dernier niveau vaut (xₜ − moyenne) / écart-type. Une dispersion nulle laisse ce score vide.
- Rang centile = 100 × (nombre de valeurs inférieures + moitié des égalités) / n. Z-score et centile requièrent 20 antécédents. Un percentile extrême peut refléter un changement durable de régime.
- Gaz France − UE = taux AGSI+ français moins taux UE, en points de capacité. La médiane saisonnière exige les trois mêmes dates civiles antérieures. L’UE contient la France. Un mouvement d’émission GNL compare deux blocs successifs de sept jours complets. Le débit envoyé au réseau et l’inventaire liquide restent séparés.
- Brut US = mouvement publié du stock hors réserve stratégique. L’indication de flux vaut 7 × (production + imports − exports − entrées nettes en raffinerie). Toutes les jambes doivent avoir la même fin de semaine. L’écart entre le mouvement du stock commercial et cette indication englobe notamment réserve stratégique, ajustements statistiques et arrondis.
- Power FR − DE-LU = différence des moyennes des deux jours locaux complets. Chaque zone doit couvrir tous ses intervalles à pas constant. Une livraison future déjà publiée reste une enchère day-ahead. Ni un trou dans la série ni une journée incomplète ne sont valorisés à zéro.
- Métaux = 100 × (moyenne mensuelle en USD/t / moyenne du même mois N−1 − 1). La variation de ce taux d’un mois à l’autre se lit en points. Un effet de base peut l’inverser par rapport à la variation du prix au comptant.

Ces distributions sont descriptives. Les historiques peuvent avoir été révisés et les dates de publication initiales ne sont pas toutes disponibles. Le retrait du dernier point protège la comparaison courante, sans reconstituer les données connues par le marché à chaque instant passé. Aucun backtest de rendement n’en est déduit.

## Scénarios locaux

Les exemples d’ouverture sont fictifs. L’utilisateur fixe les conditions commerciales. Les calculs gardent leur précision jusqu’à l’affichage. Des inputs vides, incohérents ou hors plage empêchent l’affichage d’un résultat.

### Gaz et transport du TTF au PEG

Achat à l’ask A et vente au bid B sur la même période et le même profil. Avec pertes fractionnelles l mesurées à l’entrée, les coûts en euros par MWh livré sont les suivants.

1. Coût rendu C = A / (1 − l) + transport + capacité marginale + équilibrage + autres frais.
2. Portage F = max(C, 0) × taux annuel × jours / 365. Aucun intérêt créditeur n’est supposé sur un prix d’achat négatif.
3. Seuil de vente = C + F. Spread minimal = C + F − A. Marge nette m = B − C − F.
4. Si C > 0, plafond de trésorerie = crédit / C. Avec une baisse hypothétique h du bid, si m − h < 0, plafond de risque = budget de perte / (h − m). Chaque limite inapplicable est laissée non contraignante.
5. Volume livré Q = minimum de la demande, de la capacité ferme déclarée et des deux plafonds. Achat = Q / (1 − l). Résultat = Q × m. Sous stress = Q × (m − h). La sensibilité à la congestion recalculée avant engagement redimensionne Q.

Exemple de contrôle fictif. A = 49, B = 53, pertes = 2 %, route complète = 1 €/MWh, portage de 36,5 jours à 10 %. Le coût rendu est de 51, le financement de 0,51 et la marge de 1,49 €/MWh. Un crédit de 51 000 € borne une demande de 3 000 MWh à 1 000 MWh avec 2 000 MWh de capacité. Une baisse du bid de 2,49 € et un budget de 250 € réduisent la limite à 250 MWh.

Le calcul suppose une route agrégée, par exemple via le réseau belge si les droits le permettent. Vérifier sens de flux, produits fermes ou interruptibles, coûts de chaque point, pouvoir calorifique, fuseau gazier, fenêtres de nomination et de renomination, crédit, marges et quantités réellement négociables. Une capacité déjà payée peut avoir une valeur d’opportunité. Ne la facturer qu’une fois. Le stress est un choc unique avant couverture de la vente. Il ne borne pas la perte maximale réelle.

### Destination GNL

Le chargement FOB est commun. Le prix européen comparable en $/MMBtu livré vaut (bid en €/MWh − coûts d’accès UE) × USD/EUR / 3,412141633. La fraction livrée vaut (1 − perte nette quotidienne) exposant jours de voyage. Chaque netback par MMBtu chargé vaut prix livré × fraction livrée − fret par unité chargée. La branche Asie déduit également le coût de déroutement. Le seuil DES Asie est le netback UE augmenté du fret et du déroutement Asie, divisé par la fraction livrée en Asie.

L’écart multiplié par l’énergie chargée donne l’avantage relatif du voyage asiatique. Corriger chaque bid pour sa fenêtre de livraison. Contrôler clauses de destination, qualité, terminal, slots, surestaries, reliquéfaction, change, soutes et retour du navire. Ne pas compter deux fois le gaz évaporé utilisé en propulsion. Le modèle garde le fret fixe dans la sensibilité de durée.

### Électricité et carbone

Coût marginal par MWh électrique = (combustible rendu en €/MWh thermique + EUA × tCO₂/MWh thermique) / rendement net + coût variable hors combustible. Spark et dark nets = prix électrique − coût gaz ou charbon. Le gaz à parité vaut (coût charbon complet − coût variable gaz) × rendement gaz − EUA × facteur gaz. Le seuil carbone est la différence des coûts hors carbone gaz moins charbon divisée par l’intensité électrique charbon moins gaz. En cas d’intensités égales le seuil est indéterminé. Des seuils négatifs sont signalés. Aucun coût de démarrage, minimum technique ou profil horaire n’est optimisé.

### Parité import de métal

Référence de fixation commune L en dollars par tonne. CIF = L + prime FOB + fret assuré. Coût rendu R = CIF × (1 + droits) + coûts locaux. Prime minimale = R × (1 + taux × jours/365) + coût du hedge − L. L’écart à la prime bid donne la marge unitaire. Les lots sont arrondis vers le bas pour éviter la surcouverture d’un achat fixe encore long face à une vente flottante. Une vente déjà fixée change cette exposition. La prime, les dates de fixation, la base, le change et la liquidité des appels de marge restent à gérer. Ajouter explicitement tout coût applicable de droits, de carbone, de conformité et de financement de TVA.

### Raffinage et courbes

Crack brut par baril = 42 × (2 × essence + distillat) / 3 − brut, produits en dollars par gallon US. La marge de scénario retranche conversion et ajustement rendu. Le ratio 3-2-1 ne décrit ni le rendement précis d’un site ni ses autres coupes.

Pour les contrats mensuels adjacents, mid = (bid + ask) / 2. Le spread affiché est proche moins lointain. Un signe positif correspond à la backwardation sur la paire. Le budget de portage = bid lointain − ask proche − frais des deux jambes. L’inverse = bid proche − ask lointain − frais. Appliquer le profil de livraison, les heures d’un lot, les pertes, la capacité de stockage, le débit d’injection et de soutirage, le financement et les coûts d’emprunt avant toute conclusion. Les montants sont unitaires.

## Power France

Source : [RTE éCO2mix national temps réel](https://opendata.reseaux-energies.fr/explore/dataset/eco2mix-national-tr/). L'ETL lit les pages les plus récentes, trie et valide les observations, puis conserve le dernier relevé de chaque heure UTC. Le fichier `data/power_fr.json` accumule les heures réellement reçues sur 365 jours glissants. Il ne remplit pas les trous. La première collecte ne crée donc pas artificiellement un an d'histoire. La courbe indique la couverture entre sa première et sa dernière observation affichées.

| Champ du site | Origine | Unité | Interprétation |
|---|---|---|---|
| Demande | `consommation` RTE | MW | Charge nationale observée |
| Gaz électrique | `gaz` RTE | MW | Puissance électrique produite à partir de gaz |
| Éolien + solaire | `eolien + solaire` RTE | MW | Somme de deux filières observées |
| Demande résiduelle | `consommation − eolien − solaire` | MW | Indicateur calculé de besoin restant ; ni prix ni production thermique obligée |
| Échanges nets | `ech_physiques` RTE | MW | Négatif : exportateur net ; positif : importateur net |

Le graphique 24 h de la page Power utilise les relevés au quart d'heure de l'instantané ou les derniers points RTE récupérés directement par le navigateur. Le graphique historique utilise les relevés horaires accumulés. Chaque graphique porte sa propre échelle ; deux courbes de graphiques différents ne sont pas directement comparables en hauteur. Une interruption de collecte n'est pas interpolée. Un relevé ancien est signalé comme archive.

Prévisions : ENTSO-E A65/A01 pour la France et DE-LU, avec le jeton du dépôt. Le pic affiché est la demande prévue, pas une consommation déjà réalisée. Les prix day-ahead ne sont pas déduits de ces prévisions.

Prix day-ahead : l'API Fraunhofer ISE Energy-Charts fournit les périodes de livraison France et DE-LU en EUR/MWh. L'ETL et la lecture directe du navigateur vérifient `CC BY 4.0`, l'unité, la cohérence des séries et leur fraîcheur avant publication ou affichage ; l'attribution exacte de la réponse (actuellement Bundesnetzagentur / SMARD) accompagne les chiffres. `data/power_prices.json` accumule les seules périodes effectivement reçues sur 365 jours glissants. Le navigateur vérifie à nouveau les deux zones à l'ouverture, puis toutes les 30 minutes lorsque la page reste visible ; si cet accès échoue, l'instantané GitHub ou le HTML embarqué reste affiché avec sa date. La moyenne de demain n'est calculée que si au moins 80 % des créneaux attendus sont disponibles ; elle est arithmétique. L'écart France − DE-LU apparie exclusivement des timestamps identiques. Les minutes à prix négatif utilisent la durée réelle du pas de la série. Les graphiques utilisent le même axe monétaire pour les deux zones. Les tuiles « repricing », « pointe » et « écart de zone » sont des différences arithmétiques, sans causalité attribuée. Le repère prix / demande résiduelle utilise les seuls créneaux avec un prix et une mesure RTE au même timestamp parmi les sept derniers jours ; il divise les observations à la médiane de la demande résiduelle et affiche les prix moyens, les effectifs et le seuil. Il décrit une association historique ; l'enchère de prix a eu lieu la veille des mesures RTE.

Le day-ahead est fixé la veille pour une période future. Le prix d'une période en cours n'est donc pas une cotation en direct. Le flux intraday continu EPEX n'a pas été collecté : ENTSO-E 12.1.d ne rend sa publication que facultative, et l'accès public à un résultat sur un site n'autorise pas automatiquement sa récupération ni sa redistribution. Le prix d'équilibrage / de règlement des écarts est un autre marché et n'est pas substitué à l'intraday. Les comparaisons avec la demande résiduelle RTE sont descriptives et portent sur la même période de livraison, sans prétendre démontrer une causalité.

## Autres séries et mise à jour

- Pétrole : prix spot quotidiens des classeurs EIA RBRTE et RWTC. Les historiques FRED ou le miroir public EIA prennent le relais en cas de panne. Le collecteur garde les trois années calendaires complètes précédentes et l'année courante. La comparaison Brent/WTI reste sur douze mois ; la comparaison annuelle du Brent superpose N, N−1, N−2 et N−3. Les jours sans cours restent absents. Pour les cases au même jour, une clôture du dernier jour ouvré précédent peut être retenue à quatre jours maximum, avec sa date.
- Gaz : stockage France/UE GIE AGSI+ en pourcentage, pagination complète depuis le 1er janvier N−3 (`from`, `to`, `size=300`, toutes les pages déclarées). La France est tracée par année sur un axe fixe 0–100 % ; les cases comparent des dates identiques. Un changement de capacité peut affecter la comparaison. Les terminaux GNL GIE ALSI restent en volume et en émission. Un soutirage net positif réduit le stock, une injection nette l'augmente.
- Agriculture : estimations mensuelles USDA WASDE ; conditions et avancement des récoltes USDA NASS, comparés respectivement à N−1 et à la moyenne cinq ans selon le champ du rapport. Les liens météo ne sont pas présentés comme des mesures de récolte.
- Métaux : variations mensuelles sur un an calculées sur les moyennes Banque mondiale et production annuelle estimée par l’USGS. Les inventaires LME restent des références externes.

## Prix comparés par année

Les quatre courbes sont alignées par mois/jour sur un calendrier commun de 365 jours. Le 29 février est omis de cette superposition, sans modifier les séries d'origine. Les légendes donnent les années explicites et permettent de masquer une courbe. Les ruptures dépassant le délai propre à chaque série restent visibles. Le repère blanc, sa valeur, sa fréquence et sa date sont affichés séparément.

**Power FR** : `history.power_prices_daily` dans l'instantané garde les moyennes des journées de livraison depuis le 1er janvier N−3. La source est la même API Energy-Charts / Bundesnetzagentur / SMARD, sous CC BY 4.0 vérifiée dans chaque réponse. Le calcul pondère chaque prix par la durée de son créneau ; les jours Paris de 23 et 25 heures et le changement de résolution horaire/quart-horaire sont conservés. Chaque pas attendu est obligatoire. Une lacune, un conflit de prix ou un pas irrégulier invalide le jour. Les années déjà complètes sont réutilisées ; dix jours récents sont relus à chaque collecte. Les requêtes du collecteur vers ce fournisseur sont espacées pour respecter sa limite. La ligne blanche indique la moyenne du jour complet si elle est disponible, à défaut la dernière moyenne publiée. Avant publication de l'enchère de demain, les cartes du haut montrent les chiffres d'aujourd'hui, avec des titres explicites.

**TTF spot NGP EEX** : le collecteur sait valider la journée gazière courante, l’heure LET et le statut final/provisoire du fichier public. Cependant, le téléchargement public ne donne pas un droit de republication systématique. Les [conditions du Market Data Hub](https://www.eex.com/en/market-data/market-data-hub) et les [licences EEX](https://www.eex.com/en/market-data/licensing-policies) ont été vérifiées le 12 octobre 2026. Le NGP est désactivé par défaut ; il ne peut être publié que si la variable `EEX_NGP_REDISTRIBUTION_ALLOWED=true` est configurée après obtention des droits. Sans droit, aucun NGP courant ni historique EEX n’est embarqué. Le TTF mensuel ci-dessous reste un repère distinct, pas un prix live.

**TTF historique long** : [Pink Sheet Banque mondiale](https://www.worldbank.org/en/research/commodity-markets), colonne « Natural gas, Europe » (TTF depuis avril 2015), moyennes **mensuelles**, $/MMBtu. Conversion calculée : €/MWh = $/MMBtu × 3,412141633 ÷ USD par EUR moyen du même mois, source BCE `EXR.M.USD.EUR.SP00.A`. Les valeurs d'origine et le change sont conservés dans `history.ttf_monthly`. Aucune observation quotidienne n'est déduite de ces moyennes. Si un NGP autorisé est connecté, la ligne blanche le distingue des moyennes mensuelles ; sinon, le dernier mois publié reste le repère affiché. Les références PEG et JKM restent des liens tant qu'un flux redistribuable n'est pas configuré.

GitHub Actions est programmé toutes les deux heures, mais GitHub peut retarder un déclenchement. Chaque source a son statut et sa date. Si une collecte échoue, la dernière mesure valide est conservée et marquée comme telle. Le HTML téléchargeable contient un instantané des données et l'historique Power ; son bouton « Actualiser les données » récupère les JSON les plus récents depuis GitHub si le navigateur peut y accéder. Sur la page Power visible, le navigateur tente aussi le relevé RTE public toutes les 15 minutes (la source publie au quart d'heure) et les prix day-ahead toutes les 30 minutes. Ces lectures exigent une connexion et un accès CORS autorisé par les sources ; un échec conserve l'archive datée. Le prix du créneau livré évolue avec les créneaux, mais chaque prix day-ahead a été fixé la veille. Les jetons restent dans les secrets GitHub Actions.

## Interface autonome et validation

Les sources HTML, CSS et JavaScript sont maintenues dans `app/`. Le compilateur Python embarque le code, les références vérifiées et les archives JSON dans `index2.html`. Le JSON est compacté et les délimiteurs HTML sont échappés ; une erreur de compilation conserve le dernier fichier valide. Les observations des historiques longs déjà vérifiés sont conservées dans `data/long_history.json`, puis fusionnées par date en donnant priorité aux nouvelles collectes. Les archives ne remplacent jamais une mesure plus récente.

Les graphiques SVG natifs montrent des axes numériques, unités, dates et valeurs au survol. Les ruptures de collecte restent visibles. La page Marchés propose un historique publié qui fonctionne sans widgets externes. Les tableaux physiques distinguent valeur, comparaison, période et commentaire ; aucune causalité instantanée n’est déduite automatiquement.

`validate-ui.yml` vérifie le rendu dans Chromium aux largeurs 1440, 820 (Desk, Marchés et Scénarios), 390 et 320 pixels, les tableaux, la navigation, les comparaisons annuelles et l’absence de débordement. Les captures et le rapport sont conservés sept jours dans les artefacts GitHub Actions. Les tests désactivent les appels externes pour contrôler réellement le repli hors connexion ; ils ne prétendent pas garantir la disponibilité des fournisseurs tiers.

## Mise à jour du 13 octobre : comparaison et instruments

Le graphique pétrole présente successivement Brent spot quotidien EIA sur quatre années, Brent/WTI spot sur douze mois, puis stocks commerciaux de brut US hors SPR sur quatre années (M bbl). Ces stocks sont hebdomadaires ; les dates mesurées sont conservées. Aucun stock quotidien ne se déduit de cette série.

Power compare France à DE-LU, Belgique ou Italie du Nord sur des créneaux de livraison identiques. Un écart n’est calculé que si les deux prix sont disponibles à la même heure. Les courbes annuelles, le repère du jour et les cases utilisent les mêmes moyennes quotidiennes pondérées, distinctes du prix du créneau actuel. Le mix décrit les parts des filières françaises affichées ; il exclut les imports du dénominateur. Les puissances sont converties de MW en GW par division par 1000 ; un solde négatif indique des exports nets.

## Marchés sur données embarquées

Le bandeau affiche le dernier niveau, l’unité et la période de chaque source. Le graphique complète le bandeau par la variation absolue. La variation relative vaut 100 × (dernier / précédent − 1). Elle disparaît si la base est négative ou nulle, si le nouveau niveau est négatif ou si la série est un écart. Au-delà de cinq jours ou de 31 jours pour les moyennes mensuelles, aucune variation à un pas n’est affichée. Les courbes conservent les interruptions. Les extrêmes, la moyenne arithmétique et la variation de période utilisent exclusivement les points visibles, chacun de même poids. La date de départ effective figure sous la courbe.

| Écart | Calcul par date ou mois commun | Limite économique |
|---|---|---|
| Brent − WTI | FOB Europe moins FOB Cushing, $/bbl | Qualité, transport et financement à ajouter |
| Crack brut 3-2-1 | 42 × (2 × essence regular + diesel ULSD) / 3 − WTI | Les produits sont USGC, le brut est à Cushing. Rendements normalisés, sans frais de route, énergie ni autres coûts variables |
| Diesel − essence | 42 × (ULSD − regular), $/bbl | Deux produits USGC. Écart de valorisation du distillat, hors contraintes de raffinage |
| TTF − Henry Hub | Moyennes mensuelles de la Banque mondiale, colonne Europe dans sa devise d’origine moins colonne US, $/MMBtu | Même période uniquement. Liquéfaction, gaz de procédé, fret, pertes, créneaux, regazéification et transport restent à chiffrer |

Le [repère EIA sur le 3-2-1](https://www.eia.gov/todayinenergy/includes/crackspread_explain.php) explique la conversion gallons/baril. Le 8 décembre 2026, 42 × (2 × 2,479 + 3,217) / 3 − 84,21 donne 30,24 $/bbl. La variation de prix de la matière première doit tenir compte de la base Cushing–USGC avant toute utilisation commerciale. En novembre 2026, le spread mensuel de gaz ressort à 28,37 − 2,94 = 25,43 $/MMBtu. La carte TTF en euros expose séparément le niveau converti au change moyen du mois.

### Saisie locale et contrôle des sources

L’import se fait par collage de cellules et n’exécute aucune formule. Une seule série est conservée en mémoire, hors export, sans journalisation des prix ni appel réseau. Les dates doivent être valides, uniques, croissantes et non futures. Une ligne invalide laisse la dernière série tracée intacte. L’utilisateur doit vérifier la cohérence de la livraison, de la qualité, du lieu et de l’heure de cotation. PEG bid − TTF ask est un écart brut avant coûts. Les imports restent distincts des scénarios.

L’encodage local du calendrier conserve les décalages exacts en jours et chaque valeur. La suite Node compare toutes les données décodées à la sortie du collecteur Python. Les prix de référence directs BCE sont contrôlés simultanément pour les trois devises, sur les mêmes dates, face à EUR. Aucune réponse plus ancienne ne doit remplacer une observation récente.
