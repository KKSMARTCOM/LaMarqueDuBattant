require('dotenv').config({ path: __dirname + '/../.env' });
const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: false });

async function main() {
  // Vérifier article 3 secondaryImages brut
  const { rows } = await pool.query('SELECT id, image, secondary_images FROM articles WHERE id IN (1,3,21)');
  console.log('\n=== secondary_images brut en BDD ===');
  rows.forEach(r => {
    console.log(`  id=${r.id}`);
    console.log(`    image: ${r.image}`);
    console.log(`    secondary_images: ${JSON.stringify(r.secondary_images)}`);
    console.log(`    type: ${typeof r.secondary_images}, isArray: ${Array.isArray(r.secondary_images)}`);
    if (Array.isArray(r.secondary_images) && r.secondary_images.length) {
      console.log(`    premier élément type: ${typeof r.secondary_images[0]}`);
      console.log(`    premier élément: ${JSON.stringify(r.secondary_images[0])}`);
    }
  });
  await pool.end();
}
main().catch(e => { console.error(e.message); pool.end(); });
