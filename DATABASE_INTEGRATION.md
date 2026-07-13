# Guide d'intégration Base de Données — La Marque Du Battant

Ce document explique comment connecter une vraie base de données à l'application
pour remplacer les fichiers JSON statiques actuellement utilisés comme source de données.

---

## Architecture actuelle

```
React (front)
  ├── hooks/useArticles.js           → fetch('/data/articles.json')        ← JSON statique
  ├── hooks/useArticle.js            → fetch('/data/articles.json')        ← JSON statique
  ├── hooks/useEventDetails.js       → fetch('/data/events.json')          ← JSON statique
  ├── services/brandService.js       → fetch('/data/brandInfo.json')       ← JSON statique
  ├── services/collectionService.js  → fetch('/data/collection.json')      ← JSON statique
  ├── services/filterService.js      → fetch('/data/productFilters.json')  ← JSON statique
  │
  ├── services/articleService.js  → API_BASE_URL/articles   ← API Express
  ├── services/eventService.js    → API_BASE_URL/events     ← API Express
  └── services/siteInfoService.js → API_BASE_URL/site-info  ← API Express

Serveur Express (server/)
  └── Lit/écrit dans public/data/*.json  ← À remplacer par des requêtes BDD
```

---

## Étape 1 — Choisir ta base de données

Deux options principales sont détaillées ci-dessous. Choisis selon ton contexte :

| Critère | MongoDB | PostgreSQL |
|---|---|---|
| Structure des données | Flexible (JSON/documents) | Rigide (tables, colonnes fixes) |
| Requêtes complexes | Limitées | Très puissantes (JOINs, agrégations) |
| Courbe d'apprentissage | Faible | Moyenne |
| Hébergement cloud gratuit | MongoDB Atlas | Neon, Supabase, Railway |
| Convient à ce projet | ✅ Très bien | ✅ Très bien |

---

## Option A — MongoDB avec Mongoose

### Installation
```bash
# Dans le dossier server/
npm install mongoose dotenv
```

### Connexion — `server/db.js`
```js
const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connecté');
  } catch (err) {
    console.error('Erreur connexion MongoDB :', err.message);
    process.exit(1);
  }
};

module.exports = connectDB;
```

### Variable d'environnement — `server/.env`
```env
MONGO_URI=mongodb+srv://<user>:<password>@cluster0.mongodb.net/lamarquedubattant
```

### Appeler la connexion dans le serveur — `server/index.js`
```js
const connectDB = require('./db');
connectDB(); // À appeler avant de lancer Express
```

### Modèle Article — `server/models/Article.js`
```js
const mongoose = require('mongoose');

const ArticleSchema = new mongoose.Schema({
  title:           { type: String, required: true },
  summary:         { type: String },
  image:           { type: String },
  price:           { type: Number, required: true },
  discount_price:  { type: Number },
  discount_percent:{ type: Number },
  category:        { type: String },
  sexe:            { type: String },
  sizes:           [String],
  availableColors: [String],
  stockQuantity:   { type: Number, default: 0 },
  secondaryImages: [String],
  collectionId:    { type: Number },
  status:          { type: String, default: 'draft' },
  dateAdded:       { type: Date, default: Date.now },
  dateUpdated:     { type: Date, default: Date.now },
});

module.exports = mongoose.model('Article', ArticleSchema);
```

### Routes articles avec MongoDB — `server/routes/articles.js`
```js
const express = require('express');
const router = express.Router();
const Article = require('../models/Article');

// GET /api/articles — liste tous les articles
router.get('/', async (req, res) => {
  try {
    const articles = await Article.find();
    res.json(articles);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/articles/:id — un article par id
router.get('/:id', async (req, res) => {
  try {
    const article = await Article.findById(req.params.id);
    if (!article) return res.status(404).json({ error: 'Article non trouvé' });
    res.json(article);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/articles — créer un article
router.post('/', async (req, res) => {
  try {
    const article = new Article({ ...req.body, dateAdded: new Date(), dateUpdated: new Date() });
    await article.save();
    res.status(201).json(article);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT /api/articles/:id — mettre à jour
router.put('/:id', async (req, res) => {
  try {
    const article = await Article.findByIdAndUpdate(
      req.params.id,
      { ...req.body, dateUpdated: new Date() },
      { new: true, runValidators: true }
    );
    if (!article) return res.status(404).json({ error: 'Article non trouvé' });
    res.json(article);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/articles/:id — supprimer
router.delete('/:id', async (req, res) => {
  try {
    await Article.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
```

---

## Option B — PostgreSQL avec pg (node-postgres)

### Installation
```bash
# Dans le dossier server/
npm install pg dotenv
```

### Connexion — `server/db.js`
```js
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

pool.on('connect', () => console.log('PostgreSQL connecté'));
pool.on('error', (err) => console.error('Erreur pool PostgreSQL :', err.message));

module.exports = pool;
```

### Variable d'environnement — `server/.env`
```env
# Local
DATABASE_URL=postgresql://postgres:motdepasse@localhost:5432/lamarquedubattant

# Cloud (Neon, Supabase, Railway…)
DATABASE_URL=postgresql://<user>:<password>@<host>/<database>?sslmode=require
```

### Schéma SQL — à exécuter une fois pour créer les tables

```sql
-- Articles
CREATE TABLE articles (
  id               SERIAL PRIMARY KEY,
  title            VARCHAR(255) NOT NULL,
  summary          TEXT,
  image            VARCHAR(255),
  price            NUMERIC(10,2) NOT NULL,
  discount_price   NUMERIC(10,2),
  discount_percent INTEGER,
  category         VARCHAR(100),
  sexe             VARCHAR(50),
  sizes            TEXT[],
  available_colors TEXT[],
  stock_quantity   INTEGER DEFAULT 0,
  secondary_images TEXT[],
  collection_id    INTEGER,
  status           VARCHAR(50) DEFAULT 'draft',
  date_added       TIMESTAMP DEFAULT NOW(),
  date_updated     TIMESTAMP DEFAULT NOW()
);

-- Événements
CREATE TABLE events (
  id          SERIAL PRIMARY KEY,
  titre       VARCHAR(255) NOT NULL,
  type        VARCHAR(100),
  date        DATE,
  lieu        VARCHAR(255),
  description TEXT,
  image       VARCHAR(255),
  status      VARCHAR(50) DEFAULT 'draft',
  date_added  TIMESTAMP DEFAULT NOW()
);

-- Collections
CREATE TABLE collections (
  id               SERIAL PRIMARY KEY,
  nom              VARCHAR(255) NOT NULL,
  slogan           TEXT,
  categorie        VARCHAR(100),
  description      TEXT,
  annee            INTEGER,
  couleur_principale VARCHAR(20),
  date_lancement   DATE,
  visible          BOOLEAN DEFAULT true
);

-- Infos marque (une seule ligne)
CREATE TABLE brand_info (
  id        SERIAL PRIMARY KEY,
  data      JSONB NOT NULL  -- stocke tout l'objet brandInfo.json
);
```

> **Astuce** : pour `brand_info`, on utilise une colonne `JSONB` afin de conserver
> la flexibilité du fichier JSON actuel tout en bénéficiant de PostgreSQL.
> Si tu préfères une structure 100% relationnelle, éclate chaque section en table dédiée.

### Routes articles avec PostgreSQL — `server/routes/articles.js`
```js
const express = require('express');
const router = express.Router();
const pool = require('../db');

// GET /api/articles
router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM articles ORDER BY date_added DESC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/articles/:id
router.get('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM articles WHERE id = $1', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Article non trouvé' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/articles
router.post('/', async (req, res) => {
  const { title, summary, image, price, discount_price, discount_percent,
          category, sexe, sizes, available_colors, stock_quantity,
          secondary_images, collection_id, status } = req.body;
  try {
    const { rows } = await pool.query(
      `INSERT INTO articles
        (title, summary, image, price, discount_price, discount_percent,
         category, sexe, sizes, available_colors, stock_quantity,
         secondary_images, collection_id, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
       RETURNING *`,
      [title, summary, image, price, discount_price, discount_percent,
       category, sexe, sizes, available_colors, stock_quantity,
       secondary_images, collection_id, status]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT /api/articles/:id
router.put('/:id', async (req, res) => {
  const { title, summary, image, price, discount_price, discount_percent,
          category, sexe, sizes, available_colors, stock_quantity,
          secondary_images, collection_id, status } = req.body;
  try {
    const { rows } = await pool.query(
      `UPDATE articles SET
        title=$1, summary=$2, image=$3, price=$4, discount_price=$5,
        discount_percent=$6, category=$7, sexe=$8, sizes=$9,
        available_colors=$10, stock_quantity=$11, secondary_images=$12,
        collection_id=$13, status=$14, date_updated=NOW()
       WHERE id=$15 RETURNING *`,
      [title, summary, image, price, discount_price, discount_percent,
       category, sexe, sizes, available_colors, stock_quantity,
       secondary_images, collection_id, status, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Article non trouvé' });
    res.json(rows[0]);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/articles/:id
router.delete('/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM articles WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
```

---

## Étape 2 — Configurer l'URL de l'API (commun aux deux options)

Tout passe par un seul fichier : `src/services/apiConfig.js`

**En développement** — crée ou modifie `.env` à la racine du projet React :
```env
REACT_APP_API_URL=http://localhost:5000/api
```

**En production** (Netlify, Vercel…) — crée `.env.production` :
```env
REACT_APP_API_URL=https://ton-backend.com/api
```

> Tu n'as aucun autre fichier React à modifier pour changer l'URL.

---

## Étape 3 — Migrer les hooks React (données de lecture publique)

Les hooks sont déjà préparés avec des blocs `TODO [DB]`. Il suffit de :

### `useArticles.js` et `useArticle.js`
1. Décommenter `import { getAllArticles } from '../services/articleService';`
2. Commenter le bloc `fetchData('/data/articles.json')`
3. Décommenter le bloc `getAllArticles()` / `getArticleById(id)`

### `useEventDetails.js`
1. Décommenter `import { getEventById } from '../services/eventService';`
2. Commenter les deux lignes `fetchData` + `data.find(...)`
3. Décommenter `const foundEvent = await getEventById(id);`

---

## Étape 4 — Migrer les services de configuration (brandInfo, collections, filters)

### `brandService.js`
- Créer les endpoints serveur : `GET /api/brand-info` et `PUT /api/brand-info`
- Décommenter le bloc `TODO [DB]` dans `fetchBrandData()`
- Appeler `invalidateBrandCache()` après chaque PUT pour vider le cache mémoire

### `collectionService.js`
- Créer les endpoints : `GET /api/collections`, `GET /api/collections/:id`
- Décommenter les blocs `TODO [DB]` dans `loadCollections()` et `getCollectionById()`

### `filterService.js`
- Créer l'endpoint : `GET /api/filters`
- Décommenter le bloc `TODO [DB]` dans `loadProductFilters()`
- Appeler `invalidateFiltersCache()` si les filtres peuvent changer dynamiquement

---

## Étape 5 — Authentification admin

`src/context/AuthContext.js` utilise des credentials **hardcodés**. À migrer vers l'API :

```js
// Remplacer la vérification locale par un appel API :
const response = await fetch(`${API_BASE_URL}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password }),
});
const data = await response.json();
if (data.token) {
  localStorage.setItem('adminToken', data.token);
}
```

Côté serveur, utilise `bcrypt` pour le hashage des mots de passe et `jsonwebtoken`
pour émettre des tokens JWT :
```bash
npm install bcrypt jsonwebtoken
```

**Avec MongoDB** — modèle User :
```js
const UserSchema = new mongoose.Schema({
  email:    { type: String, required: true, unique: true },
  password: { type: String, required: true },  // stocké hashé
  role:     { type: String, default: 'admin' },
});
```

**Avec PostgreSQL** — table users :
```sql
CREATE TABLE users (
  id         SERIAL PRIMARY KEY,
  email      VARCHAR(255) UNIQUE NOT NULL,
  password   VARCHAR(255) NOT NULL,  -- hashé avec bcrypt
  role       VARCHAR(50) DEFAULT 'admin',
  created_at TIMESTAMP DEFAULT NOW()
);
```

---

## Étape 6 — Migration des données existantes (import initial)

Pour importer les données JSON actuelles dans ta BDD :

### MongoDB — script d'import `server/scripts/importData.js`
```js
const mongoose = require('mongoose');
const Article = require('../models/Article');
const articles = require('../../public/data/articles.json');
require('dotenv').config();

async function importArticles() {
  await mongoose.connect(process.env.MONGO_URI);
  await Article.deleteMany({});          // vide la collection
  await Article.insertMany(articles);    // insère toutes les données
  console.log(`${articles.length} articles importés`);
  process.exit();
}

importArticles().catch(console.error);
```
```bash
node server/scripts/importData.js
```

### PostgreSQL — script d'import `server/scripts/importData.js`
```js
const pool = require('../db');
const articles = require('../../public/data/articles.json');
require('dotenv').config();

async function importArticles() {
  for (const a of articles) {
    await pool.query(
      `INSERT INTO articles (id, title, summary, image, price, discount_price,
        discount_percent, category, sexe, sizes, available_colors, stock_quantity,
        secondary_images, collection_id, status, date_added)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
       ON CONFLICT (id) DO NOTHING`,
      [a.id, a.title, a.summary, a.image, a.price, a.discount_price,
       a.discount_percent, a.category, a.sexe, a.sizes, a.availableColors,
       a.stockQuantity, a.secondaryImages, a.collectionId, a.status || 'draft', a.dateAdded]
    );
  }
  console.log(`${articles.length} articles importés`);
  process.exit();
}

importArticles().catch(console.error);
```

---

## Récapitulatif des fichiers à modifier

| Fichier | Priorité | Action |
|---|---|---|
| `src/services/apiConfig.js` | ★★★ | Mettre à jour `REACT_APP_API_URL` dans `.env` |
| `server/db.js` | ★★★ | Créer la connexion BDD (MongoDB ou PostgreSQL) |
| `server/routes/articles.js` | ★★★ | Remplacer JSON par requêtes BDD |
| `server/routes/events.js` | ★★★ | Remplacer JSON par requêtes BDD |
| `src/hooks/useArticles.js` | ★★★ | Décommenter bloc `TODO [DB]` |
| `src/hooks/useArticle.js` | ★★★ | Décommenter bloc `TODO [DB]` |
| `src/hooks/useEventDetails.js` | ★★★ | Décommenter bloc `TODO [DB]` |
| `src/context/AuthContext.js` | ★★☆ | Remplacer credentials hardcodés par API |
| `src/services/brandService.js` | ★★☆ | Décommenter bloc `TODO [DB]` + endpoint serveur |
| `src/services/collectionService.js` | ★☆☆ | Décommenter blocs `TODO [DB]` + endpoints serveur |
| `src/services/filterService.js` | ★☆☆ | Décommenter bloc `TODO [DB]` + endpoint serveur |

---

## Structure de données attendue par l'API

L'API doit retourner des objets conformes aux structures utilisées dans les composants.
Consulte les fichiers JSON actuels pour connaître la structure exacte :

- `public/data/articles.json` → structure d'un article
- `public/data/events.json` → structure d'un événement
- `public/data/collection.json` → structure d'une collection
- `public/data/brandInfo.json` → structure des infos marque
- `public/data/productFilters.json` → structure des filtres
