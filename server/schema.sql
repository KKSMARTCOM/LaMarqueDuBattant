-- ============================================================
--  La Marque du Battant — Schéma PostgreSQL complet
--  À exécuter une seule fois sur ta base de données locale
--  psql -U postgres -d lamarquedubattant -f server/schema.sql
-- ============================================================

-- Extensions utiles
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ------------------------------------------------------------
-- UTILISATEURS ADMIN
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id           SERIAL PRIMARY KEY,
  email        VARCHAR(255) UNIQUE NOT NULL,
  password     VARCHAR(255) NOT NULL,       -- hashé bcrypt
  nom          VARCHAR(100),
  prenom       VARCHAR(100),
  role         VARCHAR(50)  NOT NULL DEFAULT 'admin', -- 'superadmin' | 'admin'
  actif        BOOLEAN      NOT NULL DEFAULT true,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------
-- FILTRES PRODUITS  (catégories, tailles, couleurs, sexe…)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS product_filters (
  id   SERIAL PRIMARY KEY,
  data JSONB NOT NULL   -- stocke tout l'objet productFilters.json
);

-- ------------------------------------------------------------
-- COLLECTIONS
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS collections (
  id                SERIAL PRIMARY KEY,
  nom               VARCHAR(255) NOT NULL,
  slogan            TEXT,
  categorie         VARCHAR(100),
  description       TEXT,
  annee             INTEGER,
  couleur_principale VARCHAR(20),
  date_lancement    DATE,
  visible           BOOLEAN      NOT NULL DEFAULT true,
  images            JSONB        NOT NULL DEFAULT '[]',  -- [{file, text, cloudinary_url}]
  articles          INTEGER[]    NOT NULL DEFAULT '{}',  -- IDs des articles liés
  created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------
-- ARTICLES
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS articles (
  id                SERIAL PRIMARY KEY,
  title             VARCHAR(255) NOT NULL,
  summary           TEXT,
  image             VARCHAR(500),          -- URL Cloudinary ou nom fichier legacy
  image_public_id   VARCHAR(255),          -- Cloudinary public_id pour suppression
  price             NUMERIC(12,2) NOT NULL DEFAULT 0,
  discount_price    NUMERIC(12,2),
  discount_percent  INTEGER       NOT NULL DEFAULT 0,
  category          VARCHAR(100),
  sexe              VARCHAR(50)   NOT NULL DEFAULT 'Unisexe',
  sizes             TEXT[]        NOT NULL DEFAULT '{}',
  available_colors  TEXT[]        NOT NULL DEFAULT '{}',  -- format "Nom:#hexcode"
  stock_quantity    INTEGER       NOT NULL DEFAULT 0,
  secondary_images  JSONB         NOT NULL DEFAULT '[]',  -- [{url, public_id}]
  collection_id     INTEGER       REFERENCES collections(id) ON DELETE SET NULL,
  status            VARCHAR(50)   NOT NULL DEFAULT 'draft',
  link              VARCHAR(500),
  date_added        TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  date_updated      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_articles_category      ON articles(category);
CREATE INDEX IF NOT EXISTS idx_articles_collection_id ON articles(collection_id);
CREATE INDEX IF NOT EXISTS idx_articles_status        ON articles(status);

-- ------------------------------------------------------------
-- ÉVÉNEMENTS
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS events (
  id                SERIAL PRIMARY KEY,
  titre             VARCHAR(255) NOT NULL,
  type              VARCHAR(100),
  date              DATE,
  lieu              VARCHAR(255),
  image             VARCHAR(500),         -- URL Cloudinary ou nom fichier legacy
  image_public_id   VARCHAR(255),
  description       TEXT,
  full_description  TEXT,
  cta               VARCHAR(255) DEFAULT 'Voir événement',
  places_left       INTEGER,
  details           TEXT,
  schedule          TEXT,
  price             VARCHAR(255),
  registration_link VARCHAR(500),
  contributors      JSONB        NOT NULL DEFAULT '[]',  -- [{name, role, avatar}]
  gallery           JSONB        NOT NULL DEFAULT '[]',  -- [{image, caption, public_id}]
  quote             TEXT,
  quote_author      VARCHAR(255),
  status            VARCHAR(50)  NOT NULL DEFAULT 'draft',
  date_added        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  date_updated      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_events_date   ON events(date);
CREATE INDEX IF NOT EXISTS idx_events_status ON events(status);

-- ------------------------------------------------------------
-- INFOS MARQUE (une seule ligne, id = 1 toujours)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS brand_info (
  id           INTEGER PRIMARY KEY DEFAULT 1,
  data         JSONB   NOT NULL,  -- tout l'objet brandInfo.json
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT single_row CHECK (id = 1)
);

-- ------------------------------------------------------------
-- FONCTIONS UTILITAIRES
-- ------------------------------------------------------------

-- Met à jour updated_at automatiquement
CREATE OR REPLACE FUNCTION trigger_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers updated_at
-- ── Trigger spécifique pour articles et events (colonne date_updated) ──
CREATE OR REPLACE FUNCTION trigger_set_date_updated()
RETURNS TRIGGER AS $$
BEGIN
  NEW.date_updated = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER set_date_updated_articles
  BEFORE UPDATE ON articles
  FOR EACH ROW EXECUTE FUNCTION trigger_set_date_updated();

CREATE OR REPLACE TRIGGER set_date_updated_events
  BEFORE UPDATE ON events
  FOR EACH ROW EXECUTE FUNCTION trigger_set_date_updated();

CREATE OR REPLACE TRIGGER set_updated_at_collections
  BEFORE UPDATE ON collections
  FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE OR REPLACE TRIGGER set_updated_at_users
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE OR REPLACE TRIGGER set_updated_at_brand_info
  BEFORE UPDATE ON brand_info
  FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();
