# PlagioDetect — Détection de plagiat en contexte académique

Plateforme web qui permet aux enseignants de vérifier l'originalité des rapports déposés par les étudiants. Chaque rapport est comparé à un corpus de référence et reçoit des scores de similarité lexicale, structurelle et sémantique, complétés par un modèle d'apprentissage profond.

Projet tutoré réalisé en trinôme à l'ISGA Rabat (2e année du cycle ingénieur, 2025-2026).

## Architecture

```
Front-end React  ──>  API REST PHP  ──>  MySQL
                          │
                          └──>  Service du modèle (Python, Flask) : POST /predict
```

| Partie | Dossier | Technologies |
| --- | --- | --- |
| Front-end | racine (`src/`) | React, TypeScript, Vite, Tailwind CSS, shadcn/ui |
| API REST | `api/` | PHP 8, authentification JWT (HS256), PDO |
| Base de données | `database/` | MySQL (utilisateurs, promotions, modules, projets, rapports, analyses, notifications) |
| Modèle | `model/` | Python, PyTorch, Transformers (DistilBERT), Sentence-Transformers, Flask |

## Fonctionnalités

- **Étudiant** : consultation des modules et projets, dépôt des rapports, suivi des résultats.
- **Enseignant** : gestion des projets, ouverture, validation ou rejet des dépôts, lancement d'une analyse de plagiat, statistiques.
- **Administrateur** : gestion des étudiants, enseignants, promotions et modules ; configuration de l'adresse du service du modèle.
- Notifications, interface bilingue, thème clair et sombre.

## Analyse de plagiat

Le service du modèle compare le texte d'un rapport aux documents du corpus **PAN 2011** (11 093 documents sources) :

1. **Préfiltrage** : sélection des 10 documents les plus proches par indice de Jaccard.
2. **Scores détaillés** sur chaque candidat :
   - sémantique : similarité cosinus des embeddings `all-MiniLM-L6-v2` ;
   - structurel : `SequenceMatcher` ;
   - lexical : coefficient de Dice sur les mots ;
   - modèle : probabilité de plagiat d'un DistilBERT affiné sur des paires de textes.
3. **Score global** pondéré : 35 % sémantique, 30 % modèle, 20 % structurel, 15 % lexical, pénalisé pour les textes très courts.

L'API PHP appelle `POST /predict` et enregistre les scores en base.

## Installation locale

**Base de données et API** (XAMPP ou équivalent)

```bash
# 1. Importer le schéma
mysql -u root < database/plagiodetect_schema.sql

# 2. Placer le dossier api/ dans le serveur web : http://localhost/plagiodetect/api
cp api/config/secrets.example.php api/config/secrets.php   # puis définir JWT_SECRET
```

**Front-end**

```bash
npm install
npm run dev
```

**Service du modèle** : voir [`model/README.md`](model/README.md), puis renseigner son adresse dans la configuration administrateur.

## Limites

- Projet académique : la comparaison se fait uniquement avec le corpus PAN 2011, sans recherche de sources en ligne.
- Le service du modèle a été exécuté sur Google Colab (GPU), exposé temporairement par un tunnel ; il n'est pas déployé en continu.
