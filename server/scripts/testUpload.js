/**
 * testUpload.js — teste l'endpoint /api/upload/articles
 * Usage : node server/scripts/testUpload.js
 */
require('dotenv').config({ path: __dirname + '/../.env' });
const fs   = require('fs');
const path = require('path');
const http = require('http');

const BASE = `http://localhost:5000`;

async function main() {
  // 1. Login
  const loginRes = await new Promise((resolve, reject) => {
    const body = JSON.stringify({ email: 'directeur@lamarquedubattant.com', password: 'Admin@LMDB2024!' });
    const req = http.request({ hostname: 'localhost', port: 5000, path: '/api/auth/login', method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
    }, res => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => resolve(JSON.parse(data)));
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });

  if (!loginRes.token) { console.error('Login échoué:', loginRes); process.exit(1); }
  const token = loginRes.token;
  console.log('✓ Login OK, token obtenu');

  // 2. Utiliser une vraie image du projet
  const testImagePath = path.join(__dirname, '../../public/assets/images/CoverImage/Collection/Futuristic-Performer.png');
  if (!fs.existsSync(testImagePath)) { console.error('Image test non trouvée'); process.exit(1); }
  console.log(`  Fichier test : ${path.basename(testImagePath)} (${(fs.statSync(testImagePath).size / 1024).toFixed(0)} Ko)`);

  // 3. Upload via FormData natif
  const boundary = `----FormBoundary${Date.now()}`;
  const filename  = path.basename(testImagePath);
  const fileData  = fs.readFileSync(testImagePath);
  const mimeType  = filename.endsWith('.png') ? 'image/png' : 'image/jpeg';

  const parts = Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: ${mimeType}\r\n\r\n`),
    fileData,
    Buffer.from(`\r\n--${boundary}--\r\n`),
  ]);

  const uploadRes = await new Promise((resolve, reject) => {
    const req = http.request({
      hostname: 'localhost', port: 5000,
      path: '/api/upload/articles', method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type':  `multipart/form-data; boundary=${boundary}`,
        'Content-Length': parts.length,
      }
    }, res => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        console.log(`HTTP Status: ${res.statusCode}`);
        try { resolve(JSON.parse(data)); } catch { resolve(data); }
      });
    });
    req.on('error', reject);
    req.write(parts);
    req.end();
  });

  console.log('Réponse upload:', JSON.stringify(uploadRes, null, 2));

  // Nettoyer — rien à nettoyer, on a utilisé un vrai fichier du projet

  if (uploadRes.url) {
    console.log('\n✅ Upload OK ! URL Cloudinary:', uploadRes.url);
  } else {
    console.error('\n❌ Upload échoué - voir réponse ci-dessus');
  }
}

main().catch(e => { console.error('Erreur fatale:', e.message); process.exit(1); });
