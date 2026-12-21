# Changelog

## 14 décembre 2026 · Marchés autonomes

- Ajout de `index2.html` à la racine. Le compilateur, les tests et la publication programmée ciblent ce fichier. `index.html` reste inchangé.
- Retrait complet des scripts et des cadres TradingView de cette version. Dix cartes, 19 historiques, quatre spreads et 14 liens vers les bourses. L’ancienne visualisation de CFD en séance cède la place à des observations datées.
- Ajout des prix USGC, de l’historique Henry Hub, des références BCE et de dix séries mensuelles de la Banque mondiale. Les taux BCE peuvent aussi être vérifiés manuellement.
- Import local de séries autorisées, dont PEG bid / TTF ask. Aucune transmission des saisies. Compression sans perte des dates et validation de chaque historique.

## 14 décembre 2026 · Première refonte

### Fonctionnalités

- **Desk** rassemble huit indicateurs, un graphique interactif, les observations appariées, des références rétrospectives et trois bilans physiques. Le registre filtrable expose les périodes et les statuts.
- **Scénarios** couvre PEG–TTF avec limites de capacité, trésorerie et perte, GNL Europe–Asie, spark et dark nets, parité métal, crack 3-2-1 et courbe mensuelle avec bid/ask.
- **Physique** ajoute utilisation des raffineries, essence livrée au marché et comparaison mensuelle cuivre, aluminium, nickel, zinc.

### Fiabilité et ergonomie

- Passage aux classeurs officiels EIA, priorité à la date d’observation et repli explicite. Contrôle des unités, temporisation réseau, écritures atomiques, calendrier EIA 2027 et URL du dépôt corrigée.
- Validation de journées électriques complètes à 23, 24 ou 25 heures. Séparation des contrôles par zone, de la prévision et de l’heure de livraison.
- Chargement à la demande, widgets isolés des entrées manuelles, CSV enrichi et conditionnement sans perte des séries Power.

### Vérifications

- Nouveaux tests de calcul, archivage, erreurs de source, navigation au clavier, scénarios, mobile et performances. Production d’une preview HTML en artefact du workflow de contrôle.
- [Rapport des mesures et limites](docs/review.md), [inventaire](docs/series.csv), [méthodes](methodology.md) et [journal](docs/agent-journal.md).
