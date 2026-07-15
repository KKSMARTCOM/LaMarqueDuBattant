-- Supprimer les anciens triggers qui référencent la mauvaise colonne (updated_at)
DROP TRIGGER IF EXISTS set_updated_at_articles ON articles;
DROP TRIGGER IF EXISTS set_updated_at_events   ON events;

-- Fonction trigger pour date_updated (articles et events)
CREATE OR REPLACE FUNCTION trigger_set_date_updated()
RETURNS TRIGGER AS $$
BEGIN
  NEW.date_updated = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger articles
CREATE OR REPLACE TRIGGER set_date_updated_articles
  BEFORE UPDATE ON articles
  FOR EACH ROW EXECUTE FUNCTION trigger_set_date_updated();

-- Trigger events
CREATE OR REPLACE TRIGGER set_date_updated_events
  BEFORE UPDATE ON events
  FOR EACH ROW EXECUTE FUNCTION trigger_set_date_updated();

SELECT 'Triggers articles et events corrigés avec succès' AS resultat;
