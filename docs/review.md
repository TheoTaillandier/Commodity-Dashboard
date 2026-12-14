# Revue du 14 décembre 2026

**Version à ouvrir** — [index2.html](../index2.html), fichier autonome sur la branche dédiée. Le code historique et le HTML de production restent sur la branche principale jusqu’à décision de fusion. La vérification locale couvre les cinq onglets. Les contrôles distants et la collecte authentifiée restent à confirmer.

## Remplacement de TradingView

Les dix cartes conservent leurs sous-jacents. La fréquence et la définition ont changé. L’EIA fournit les spots énergie différés, la BCE les références quotidiennes de change et la Banque mondiale les moyennes mensuelles des métaux et des produits agricoles. Les CFD et l’ancien bouton « En séance » ont été retirés. Les fiches de contrats chez les bourses et le collage d’une série Excel autorisée complètent les 19 séries et quatre spreads. Les dix cartes sont renseignées sans connexion.

La simulation PEG–TTF garde ses paramètres propres. Pour examiner une série historique autorisée, ouvrir Marchés, importer deux cotations par date et contrôler la période de livraison. Les dates de comparaison sont communes. Une marge exécutable demanderait encore des capacités et des coûts documentés.

## Ce qui change sur un desk

1. **Trier les observations** avant d’interpréter un mouvement. Les deux anciens écrans de spot conservaient les prix du 20 octobre alors que l’archive avait avancé. Les classeurs RBRTE et RWTC confirment 101,36 et 84,21 $/bbl le 8 décembre. L’écart de 17,15 $/bbl met en regard deux produits et deux lieux. Il reste à couvrir la base logistique pour une opération physique.
2. **Expliquer un écart**. Le 13 décembre, les dernières valeurs conservées GIE donnent 54,64 % en France et 57,42 % dans l’UE, soit −2,78 points. Les statuts sont en repli. La fenêtre glissante de 14 observations GNL ne suffit pas pour produire un z-score robuste. Le tableau distingue le débit, l’inventaire et le stockage souterrain.
3. **Tester le renversement d’une décision**. Dans l’exemple entièrement fictif PEG–TTF, un écart brut de 1,20 €/MWh laisse environ 0,25 €/MWh avant choc. Ajouter 0,25 €/MWh de congestion et son financement suffit à absorber cette marge. Le résultat varie aussi avec le plafond de perte et la capacité ferme.

## Priorités traitées

| Priorité | Risque observé | Traitement |
|---|---|---|
| P0 | Page spot EIA modifiée, anciens CSV en refus d’accès, synchronisation vers l’ancien nom du dépôt | Quinze séries EIA identifiées séparément. Contrôle du code, de l’unité et de la période. URL corrigée et conservation de l’historique récent. |
| P0 | Jour de 25 h incomplet accepté à 99 %, mauvais report d’une dernière livraison dans un trou, pic ENTSO-E traité comme une date de publication | Validation exacte du jour local, contrôle du créneau et séparation de la cible d’une prévision. |
| P0 | Scripts tiers et accès intermittents, doublons et export de texte non neutralisé | Suppression des cadres et scripts externes, refus des entrées incohérentes et échappement du JSON et des cellules texte sensibles. |
| P1 | Lecture Direction/variation trop rapide, absence de coûts exécutables | Statistiques rétrospectives, contrôles d’appariement, saisonnalité gaz, bilans pétrole et six modèles hypothétiques. |
| P1 | Peu d’éléments comparables sur les métaux | Variations sur un an des moyennes mensuelles en dollars et parité import avec financement et lots. |
| P2 | HTML lourd, calculs et appels déclenchés avant consultation | Séries électriques encodées par blocs contigus, formats de dates réutilisés et rendu des vues à la demande. |

## Mesures reproductibles

Base de départ `c58cf6f`. Chromium 158.0.8127.0, fenêtre 1 440 × 960, fuseau de Paris, chargement local par URL fichier, HTTPS bloqué. Les deux versions utilisent les mêmes archives Power. La nouvelle copie intègre aussi les références EIA et Banque mondiale. Les pages d’accueil diffèrent. Les temps ne préjugent ni du réseau ni des performances d’un autre ordinateur.

| Mesure | Production initiale | Première preview | index2.html |
|---|---:|---:|---:|
| HTML, octets | 2 390 712 | 969 491 | 816 790 |
| Éléments DOM à l’ouverture | 1 226 | 468 | 500 |
| Médiane DOMContentLoaded, ms | 570,4 | 103,3 | 104,6 |
| Médiane du premier rendu de Power après clic, ms | 558,1 | 94,9 | 92,8 |

Une exécution de chauffe et huit mesures par version, en alternant l’ordre. Le premier clic mesure le traitement synchrone jusqu’au calcul de mise en page. Face à la première preview, le fichier diminue de 15,8 % avec un temps d’ouverture comparable. Pour reproduire la comparaison depuis la racine du dépôt, disposer du commit de base en local.

```bash
git show c58cf6fdc1e9735e5e28ba844edfa9d3854ee8b0:index.html > ../baseline.html
python scripts/build_dashboard.py
node tests/benchmark.cjs ../baseline.html index2.html
```

## Validation et limites

- 58 tests Python réussis, suite de calcul Power et 15 tests Node réussis. Contrôle de l’égalité exacte entre archives sources et données décompactées, lacunes incluses.
- 27 contrôles historiques d’interface réussis sur trois largeurs. Desk, Marchés et les six scénarios ont été exercés à 1 440, 820, 390 et 320 pixels. Tests clavier, CSV, visibilité des mesures, changement de zone, champ invalide, charge utile défectueuse, absence de débordement horizontal du document et de requête de scénario.
- Collecte publique dans une copie de travail sans les références EIA préchargées et sans les secrets GIE ou ENTSO-E. 31 tâches ont renvoyé un résultat analysable, dont les 15 séries EIA. Crop Progress a échoué. Les valeurs sous clé de la version de revue viennent du dépôt, jamais de cet essai. La seconde collecte ciblée a validé les cinq flux supplémentaires ou refondus. Les 88 mesures et les 16 séries complémentaires figurent dans [l’inventaire](series.csv).
- Six accès en erreur dans la copie datée, dont quatre GIE, la prévision française ENTSO-E et USDA Crop Progress. Le 21 novembre, les 96 prix français sont absents de la réponse day-ahead. L’observation RTE manquante autour du changement d’heure n’est pas reconstituée.
- L’ancienne sonde de widgets a été remplacée par une vérification d’absence de code distant, des imports et des erreurs de saisie. Les contrôles sans réseau ont exercé les 23 sélections. L’API BCE a fonctionné au niveau du collecteur. Dans le navigateur, le test sur réponse enregistrée est concluant et la requête directe a échoué. Les contrôles GitHub à distance restent indépendants.
- Aucun passage d’ordre, backtest de rendement ni prétention de trading exécutable. Les données révisables, l’absence de pistes bid/ask contemporaines et les droits de capacité non observés l’interdisent à ce stade.

## Suite utile

1. Capturer des millésimes immuables des publications avec heure de disponibilité et heure de révision. Mesurer la dérive de chaque source avant de tester une règle de décision.
2. Choisir un seul trajet TTF vers PEG, documenter son chemin contractuel et ses tarifs d’entrée/sortie, puis vérifier les produits de capacité effectivement réservables. Comparer les coûts modélisés aux factures simulées sur des données autorisées.
3. Pour les métaux, rapprocher une prime de vente régionale et une prime d’origine sous droits, à qualité et période de fixation identiques, avant d’ajouter des signaux de stocks ou une couverture de spread.
