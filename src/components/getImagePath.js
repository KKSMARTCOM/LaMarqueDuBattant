/**
 * getImagePath — résout le chemin d'affichage d'une image.
 *
 * Cas gérés :
 *  1. Objet Cloudinary  { url, public_id }  → retourne url directement
 *  2. URL absolue (http/https/blob/data)    → retourne telle quelle
 *  3. Nom de fichier legacy "photo.jpg"     → construit /assets/images/<folder>/photo.jpg
 */
function getImagePath(imageName, type = '') {
  // Cas 1 — objet { url, public_id } (secondaryImages Cloudinary ou migré)
  // On réappelle récursivement pour résoudre l'url (qui peut être legacy ou absolue)
  if (imageName && typeof imageName === 'object') {
    return getImagePath(imageName.url || '', type);
  }

  // Cas null / undefined / vide
  if (!imageName || typeof imageName !== 'string') return '';

  // Cas 2 — URL absolue ou blob/data URI → retourner telle quelle
  if (
    imageName.startsWith('http://') ||
    imageName.startsWith('https://') ||
    imageName.startsWith('blob:') ||
    imageName.startsWith('data:') ||
    imageName.startsWith('/')
  ) {
    return imageName;
  }

  // Cas 3 — nom de fichier legacy → construire le chemin statique absolu
  let basePath = '/assets/images/';
  switch (type.toLowerCase()) {
    case 'cover':    basePath += 'CoverImage/';     break;
    case 'products': basePath += 'ProductsImages/'; break;
    case 'events':   basePath += 'EventsImages/';   break;
    case 'logo':     basePath += 'Logo/';           break;
    default: break;
  }

  // Encoder chaque segment (gère espaces et caractères spéciaux)
  const encoded = imageName
    .split('/')
    .map(seg => encodeURIComponent(seg))
    .join('/');

  return `${basePath}${encoded}`;
}

export default getImagePath;
