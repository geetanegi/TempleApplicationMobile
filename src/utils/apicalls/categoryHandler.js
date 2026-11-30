import AsyncStorage from '@react-native-async-storage/async-storage';
import {getAuth} from './getApi';
import {API} from '../endpoints';
import {images} from '../../global/theme';

const CATEGORY_CACHE_KEY = 'jeevani.categories.v1';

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

function imageKeyFor(name) {
  const key = normalizeName(name);
  const resolved = NAME_ALIASES[key] || key;
  return LOCAL_CATEGORY_IMAGES[resolved] ? resolved : null;
}

function localImageForKey(imageKey) {
  return imageKey ? LOCAL_CATEGORY_IMAGES[imageKey] || null : null;
}

/**
 * The list must stay names-only. Server photos are a separate URL so the image cache can keep
 * them, and the version query changes only when that category row changes.
 */
function toCategoryItem(category) {
  const imageKey = imageKeyFor(category?.name);
  const hasServerImage = Boolean(category?.hasImage || category?.documentBytes);
  let imageUri = null;
  if (hasServerImage && category?.id != null) {
    const version = category.imageVersion ? `?v=${encodeURIComponent(category.imageVersion)}` : '';
    imageUri = `${API.CATEGORY_IMAGE(category.id)}${version}`;
  }
  return {
    id: String(category.id),
    categoryId: category.id,
    title: category.name,
    imageKey,
    imageUri,
  };
}

function withLocalImage(item) {
  return {
    ...item,
    localImage: localImageForKey(item?.imageKey),
  };
}

let memoryCategories = null;

/** Last list this process already showed. Safe to render before the network returns. */
export function getMemoryCategories() {
  return memoryCategories;
}

/** Last list saved on disk, for the next cold start. */
export async function readCachedCategories() {
  if (memoryCategories) return memoryCategories;
  try {
    const raw = await AsyncStorage.getItem(CATEGORY_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    memoryCategories = parsed.map(withLocalImage);
    return memoryCategories;
  } catch {
    return null;
  }
}

/** Active categories, flattened to what the grid needs. Does not keep image bytes. */
export const getCategories = async () => {
  const res = await getAuth(API.CATEGORIES());
  const list = Array.isArray(res) ? res : res?.data ?? [];
  const items = list
    .filter(c => c?.active !== false)
    .map(toCategoryItem);
  memoryCategories = items.map(withLocalImage);
  AsyncStorage.setItem(CATEGORY_CACHE_KEY, JSON.stringify(items)).catch(() => {});
  return memoryCategories;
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
