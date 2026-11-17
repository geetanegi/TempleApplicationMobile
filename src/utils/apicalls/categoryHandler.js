import {getAuth} from './getApi';
import {API} from '../endpoints';
import {images} from '../../global/theme';

/**
 * Bundled artwork used when a category has no image uploaded yet. Only "Vidhi" currently has one
 * on the server, so without this fallback most tiles would render blank.
 */
const LOCAL_CATEGORY_IMAGES = {
  bhakti: images.bhakti,
  chalisa: images.chalisa,
  pujapath: images.pujapath,
  stotra: images.stotra,
  stuti: images.stuti,
  vidhi: images.vidhi,
  aarti: images.aarti,
  granth: images.aarti,
};

/** "Pooja path" -> "poojapath", so server spellings still match the bundled asset keys. */
const normalizeName = name => (name || '').toLowerCase().replace(/[^a-z]/g, '');

/** Server names drift from the asset names ("Storta" for Stotra, "Pooja path" for pujapath). */
const NAME_ALIASES = {
  storta: 'stotra',
  poojapath: 'pujapath',
  pujapath: 'pujapath',
};

function localImageFor(name) {
  const key = normalizeName(name);
  return LOCAL_CATEGORY_IMAGES[NAME_ALIASES[key] || key] || null;
}

/**
 * The API returns the image as raw base64 in `documentBytes` rather than a URL, so it has to be
 * wrapped in a data URI before <Image> will take it.
 */
function imageSourceFor(category) {
  const bytes = category?.documentBytes;
  if (bytes && typeof bytes === 'string') {
    // The row now carries its own MIME type; fall back to sniffing the old S3 filename for
    // categories created before the binary column existed.
    const mime =
      category?.imageContentType ||
      ((category?.categoryImage?.fileName || '').toLowerCase().endsWith('.png')
        ? 'image/png'
        : 'image/jpeg');
    return {uri: `data:${mime};base64,${bytes}`};
  }
  return localImageFor(category?.name);
}

/** Active categories, newest API shape flattened to what the grid needs. */
export const getCategories = async () => {
  const res = await getAuth(API.CATEGORIES());
  const list = Array.isArray(res) ? res : res?.data ?? [];
  return list
    .filter(c => c?.active !== false)
    .map(c => ({
      id: String(c.id),
      categoryId: c.id,
      title: c.name,
      image: imageSourceFor(c),
    }));
};

/** Sub categories of one category: the list shows titles, the detail screen shows the description. */
export const getSubCategories = async categoryId => {
  const res = await getAuth(API.SUB_CATEGORIES(categoryId));
  const list = Array.isArray(res) ? res : res?.data ?? [];
  return list.map(s => ({
    id: String(s.id),
    title: s.title,
    description: s.description,
  }));
};
