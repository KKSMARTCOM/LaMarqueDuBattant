/**
 * scripts/migrate.js
 * Migre toutes les données JSON existantes vers PostgreSQL.
 *
 * Usage :
 *   node server/scripts/migrate.js
 *
 * Ordre d'exécution :
 *   1. Crée la BDD si absente (psql doit être accessible)
 *   2. Applique le schéma SQL (schema.sql)
 *   3. Insère le superadmin par défaut
 *   4. Importe brandInfo.json   → brand_info
 *   5. Importe productFilters.json → product_filters
 *   6. Importe collection.json  → collections
 *   7. Importe articles.json    → articles
 *   8. Importe events.json      → events
 */

require('dotenv').config({ path: __dirname + '/../.env' });

const fs      = require('fs');
const path    = require('path');
const bcrypt  = require('bcrypt');
const { Pool } = require('pg');

/* ── Chemins des fichiers JSON ── */
const DATA_DIR     = path.join(__dirname, '../../public/data');
const SCHEMA_FILE  = path.join(__dirname, '../schema.sql');

const FILES = {
  brandInfo:      path.join(DATA_DIR, 'brandInfo.json'),
  filters:        path.join(DATA_DIR, 'productFilters.json'),
  collections:    path.join(DATA_DIR, 'collection.json'),
  articles:       path.join(DATA_DIR, 'articles.json'),
  events:         path.join(DATA_DIR, 'events.json'),
};

/* ── Pool sans base nommée (pour CREATE DATABASE si besoin) ── */
const adminPool = new Pool({
  connectionString: process.env.DATABASE_URL.replace(/\/[^/]+$/, '/postgres'),
  ssl: false,
});

/* ── Pool principal ── */
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: false,
});

/* ── helpers ── */
const log  = (msg)       => console.log(`  ✓ ${msg}`);
const warn = (msg)       => console.warn(`  ⚠ ${msg}`);
const err  = (msg, e)    => { console.error(`  ✗ ${msg}`, e?.message || ''); };
const readJSON = (file)  => {
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, 'utf8'));
};
const toArr = (v) => Array.isArray(v) ? v : [];

/* ══════════════════════════════════════════════════════════
   ÉTAPE 0 — Créer la base de données si elle n'existe pas
══════════════════════════════════════════════════════════ */
async function ensureDatabase() {
  const dbName = process.env.DATABASE_URL.match(/\/([^/?]+)(\?|$)/)?.[1];
  if (!dbName) throw new Error('Impossible de parser le nom de la BDD depuis DATABASE_URL');

  const { rows } = await adminPool.query(
    'SELECT 1 FROM pg_database WHERE datname = $1', [dbName]
  );
  if (!rows.length) {
    await adminPool.query(`CREATE DATABASE "${dbName}"`);
    log(`Base de données "${dbName}" créée`);
  } else {
    log(`Base de données "${dbName}" déjà existante`);
  }
}

/* ══════════════════════════════════════════════════════════
   ÉTAPE 1 — Appliquer le schéma SQL
══════════════════════════════════════════════════════════ */
async function applySchema() {
  const sql = fs.readFileSync(SCHEMA_FILE, 'utf8');
  await pool.query(sql);
  log('Schéma SQL appliqué (tables, index, triggers)');
}

/* ══════════════════════════════════════════════════════════
   ÉTAPE 2 — Créer le superadmin par défaut
══════════════════════════════════════════════════════════ */
async function seedSuperAdmin() {
  const { rows } = await pool.query("SELECT id FROM users WHERE role = 'superadmin' LIMIT 1");
  if (rows.length) {
    log('Superadmin déjà existant — ignoré');
    return;
  }

  const password = await bcrypt.hash('Admin@LMDB2024!', 12);
  await pool.query(
    `INSERT INTO users (email, password, nom, prenom, role)
     VALUES ($1, $2, $3, $4, $5)`,
    ['directeur@lamarquedubattant.com', password, 'Directeur', 'Admin', 'superadmin']
  );
  log('Superadmin créé : directeur@lamarquedubattant.com / Admin@LMDB2024!');
  console.log('\n  ⚠️  CHANGEZ CE MOT DE PASSE EN PRODUCTION !\n');
}

/* ══════════════════════════════════════════════════════════
   ÉTAPE 3 — Migrer brandInfo.json → brand_info
══════════════════════════════════════════════════════════ */
async function migrateBrandInfo() {
  const data = readJSON(FILES.brandInfo);
  if (!data) { warn('brandInfo.json introuvable — ignoré'); return; }

  await pool.query(
    `INSERT INTO brand_info (id, data)
     VALUES (1, $1)
     ON CONFLICT (id) DO UPDATE SET data = $1, updated_at = NOW()`,
    [JSON.stringify(data)]
  );
  log('brandInfo.json → brand_info');
}

/* ══════════════════════════════════════════════════════════
   ÉTAPE 4 — Migrer productFilters.json → product_filters
══════════════════════════════════════════════════════════ */
async function migrateFilters() {
  const data = readJSON(FILES.filters);
  if (!data) { warn('productFilters.json introuvable — ignoré'); return; }

  await pool.query(
    `INSERT INTO product_filters (id, data)
     VALUES (1, $1)
     ON CONFLICT (id) DO UPDATE SET data = $1`,
    [JSON.stringify(data)]
  );
  log('productFilters.json → product_filters');
}

/* ══════════════════════════════════════════════════════════
   ÉTAPE 5 — Migrer collection.json → collections
══════════════════════════════════════════════════════════ */
async function migrateCollections() {
  const data = readJSON(FILES.collections);
  if (!data) { warn('collection.json introuvable — ignoré'); return; }

  let inserted = 0;
  for (const c of data) {
    await pool.query(
      `INSERT INTO collections
        (id, nom, slogan, categorie, description, annee, couleur_principale,
         date_lancement, visible, images, articles)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       ON CONFLICT (id) DO UPDATE SET
         nom=$2, slogan=$3, categorie=$4, description=$5, annee=$6,
         couleur_principale=$7, date_lancement=$8, visible=$9, images=$10, articles=$11`,
      [
        c.id,
        c.nom,
        c.slogan            || null,
        c.categorie         || null,
        c.description       || null,
        c.annee             || null,
        c.couleur_principale || null,
        c.date_lancement    || null,
        c.visible !== false,
        JSON.stringify(toArr(c.images)),
        toArr(c.articles),
      ]
    );
    inserted++;
  }
  // Resynchroniser la séquence SERIAL
  await pool.query(`SELECT setval('collections_id_seq', (SELECT MAX(id) FROM collections))`);
  log(`collection.json → collections (${inserted} entrées)`);
}

/* ══════════════════════════════════════════════════════════
   ÉTAPE 6 — Migrer articles.json → articles
══════════════════════════════════════════════════════════ */
async function migrateArticles() {
  const data = readJSON(FILES.articles);
  if (!data) { warn('articles.json introuvable — ignoré'); return; }

  let inserted = 0;
  for (const a of data) {
    // secondary_images : convertir tableau de strings → [{url, public_id: null}]
    const secondaryImages = toArr(a.secondaryImages).map(img =>
      typeof img === 'string' ? { url: img, public_id: null } : img
    );

    await pool.query(
      `INSERT INTO articles
        (id, title, summary, image, price, discount_price, discount_percent,
         category, sexe, sizes, available_colors, stock_quantity,
         secondary_images, collection_id, status, link, date_added)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
       ON CONFLICT (id) DO UPDATE SET
         title=$2, summary=$3, image=$4, price=$5, discount_price=$6,
         discount_percent=$7, category=$8, sexe=$9, sizes=$10,
         available_colors=$11, stock_quantity=$12, secondary_images=$13,
         collection_id=$14, status=$15, link=$16`,
      [
        a.id,
        a.title,
        a.summary           || null,
        a.image             || null,
        parseFloat(a.price)             || 0,
        parseFloat(a.discount_price)    || null,
        parseInt(a.discount_percent, 10) || 0,
        a.category          || null,
        a.sexe              || 'Unisexe',
        toArr(a.sizes),
        toArr(a.availableColors),
        parseInt(a.stockQuantity, 10) || 0,
        JSON.stringify(secondaryImages),
        a.collectionId      ? parseInt(a.collectionId, 10) : null,
        a.status            || 'draft',
        a.link              || null,
        a.dateAdded         ? new Date(a.dateAdded) : new Date(),
      ]
    );
    inserted++;
  }
  await pool.query(`SELECT setval('articles_id_seq', (SELECT MAX(id) FROM articles))`);
  log(`articles.json → articles (${inserted} entrées)`);
}

/* ══════════════════════════════════════════════════════════
   ÉTAPE 7 — Migrer events.json → events
══════════════════════════════════════════════════════════ */
async function migrateEvents() {
  const data = readJSON(FILES.events);
  if (!data) { warn('events.json introuvable — ignoré'); return; }

  let inserted = 0;
  for (const e of data) {
    await pool.query(
      `INSERT INTO events
        (id, titre, type, date, lieu, image, description, full_description,
         cta, places_left, details, schedule, price, registration_link,
         contributors, gallery, quote, quote_author, status, date_added)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)
       ON CONFLICT (id) DO UPDATE SET
         titre=$2, type=$3, date=$4, lieu=$5, image=$6, description=$7,
         full_description=$8, cta=$9, places_left=$10, details=$11,
         schedule=$12, price=$13, registration_link=$14,
         contributors=$15, gallery=$16, quote=$17, quote_author=$18, status=$19`,
      [
        e.id,
        e.titre,
        e.type              || null,
        e.date              || null,
        e.lieu              || null,
        e.image             || null,
        e.description       || null,
        e.fullDescription   || null,
        e.cta               || 'Voir événement',
        e.placesLeft        !== undefined ? parseInt(e.placesLeft, 10) : null,
        e.details           || null,
        e.schedule          || null,
        e.price             || null,
        e.registrationLink  || null,
        JSON.stringify(toArr(e.contributors)),
        JSON.stringify(toArr(e.gallery)),
        e.quote             || null,
        e.quoteAuthor       || null,
        e.status            || 'draft',
        e.dateAdded         ? new Date(e.dateAdded) : new Date(),
      ]
    );
    inserted++;
  }
  await pool.query(`SELECT setval('events_id_seq', (SELECT MAX(id) FROM events))`);
  log(`events.json → events (${inserted} entrées)`);
}

/* ══════════════════════════════════════════════════════════
   MAIN
══════════════════════════════════════════════════════════ */
async function main() {
  console.log('\n════════════════════════════════════════════════');
  console.log('  Migration JSON → PostgreSQL — La Marque du Battant');
  console.log('════════════════════════════════════════════════\n');

  try {
    console.log('0. Vérification de la base de données...');
    await ensureDatabase();

    console.log('\n1. Application du schéma SQL...');
    await applySchema();

    console.log('\n2. Création du superadmin...');
    await seedSuperAdmin();

    console.log('\n3. Migration brandInfo...');
    await migrateBrandInfo();

    console.log('\n4. Migration filtres produits...');
    await migrateFilters();

    console.log('\n5. Migration collections...');
    await migrateCollections();

    console.log('\n6. Migration articles...');
    await migrateArticles();

    console.log('\n7. Migration événements...');
    await migrateEvents();

    console.log('\n════════════════════════════════════════════════');
    console.log('  ✅ Migration terminée avec succès !');
    console.log('════════════════════════════════════════════════');
    console.log('\n  Prochaine étape :');
    console.log('  → npm run server  (pour démarrer le serveur)');
    console.log('  → Se connecter avec : directeur@lamarquedubattant.com\n');

  } catch (e) {
    console.error('\n  ❌ Erreur fatale :', e.message);
    console.error(e.stack);
    process.exit(1);
  } finally {
    await adminPool.end().catch(() => {});
    await pool.end().catch(() => {});
  }
}

main();
