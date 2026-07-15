/**
 * fixTriggers.js
 * Corrige les triggers articles et events :
 * remplace la référence à updated_at par date_updated.
 * 
 * Usage : node server/scripts/fixTriggers.js
 */
require('dotenv').config({ path: __dirname + '/../.env' });
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: false,
});

const FN = `
CREATE OR REPLACE FUNCTION trigger_set_date_updated()
RETURNS TRIGGER AS $func$
BEGIN
  NEW.date_updated = NOW();
  RETURN NEW;
END;
$func$ LANGUAGE plpgsql;
`;

async function main() {
  const client = await pool.connect();
  try {
    console.log('Connexion OK — correction des triggers...');

    // 1. Supprimer les anciens triggers défectueux
    await client.query('DROP TRIGGER IF EXISTS set_updated_at_articles ON articles');
    await client.query('DROP TRIGGER IF EXISTS set_updated_at_events   ON events');
    console.log('  ✓ Anciens triggers supprimés');

    // 2. Créer la nouvelle fonction trigger
    await client.query(FN);
    console.log('  ✓ Fonction trigger_set_date_updated() créée');

    // 3. Trigger articles
    await client.query(`
      CREATE OR REPLACE TRIGGER set_date_updated_articles
        BEFORE UPDATE ON articles
        FOR EACH ROW EXECUTE FUNCTION trigger_set_date_updated()
    `);
    console.log('  ✓ Trigger articles créé');

    // 4. Trigger events
    await client.query(`
      CREATE OR REPLACE TRIGGER set_date_updated_events
        BEFORE UPDATE ON events
        FOR EACH ROW EXECUTE FUNCTION trigger_set_date_updated()
    `);
    console.log('  ✓ Trigger events créé');

    // 5. Test rapide : update d'un article (sans modifier de données)
    const { rows } = await client.query('SELECT id FROM articles LIMIT 1');
    if (rows.length) {
      const testId = rows[0].id;
      await client.query(
        'UPDATE articles SET title = title WHERE id = $1', [testId]
      );
      const { rows: check } = await client.query(
        'SELECT id, date_updated FROM articles WHERE id = $1', [testId]
      );
      console.log(`  ✓ Test update article #${testId} — date_updated: ${check[0].date_updated}`);
    }

    console.log('\n✅ Triggers corrigés avec succès !');
    console.log('   Tu peux maintenant modifier des articles depuis l\'admin.\n');
  } catch (err) {
    console.error('❌ Erreur :', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

main();
