# Service du modèle de détection

Le notebook `plagiat_model_api.ipynb` charge le modèle, prépare le corpus et expose une API Flask.

## Contenu

- **DistilBERT affiné** (classification de paires de textes : plagiat / non plagiat), chargé depuis un checkpoint (`checkpoint-3500`).
- **Sentence-Transformers** `all-MiniLM-L6-v2` pour la similarité sémantique.
- **Corpus PAN 2011** (`external-detection-corpus`) comme base de documents sources.

## API

- `GET /` : état du service (nombre de documents sources, CPU ou GPU).
- `POST /predict` avec `{"text": "..."}` : renvoie le document source le plus proche, les scores détaillés et les 5 meilleures correspondances.

## Exécution

Le notebook est prévu pour Google Colab avec GPU :

1. Placer dans Google Drive le checkpoint du modèle et l'archive du corpus PAN 2011.
2. Ajuster `MODEL_PATH` et `ZIP_PATH` dans le notebook.
3. Exécuter les cellules : le serveur Flask démarre sur le port 5000, puis un tunnel public est ouvert.

Les poids du modèle (environ 250 Mo) et le corpus ne sont pas versionnés dans ce dépôt.
