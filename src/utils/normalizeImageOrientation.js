import {NativeModules, Platform} from 'react-native';

const {ImageOrientation} = NativeModules;

/**
 * Returns a URI whose pixels are already upright.
 *
 * Android photos carry their rotation in the EXIF orientation tag rather than in the pixels.
 * Fresco honours the tag so previews look right, but the server re-encodes uploads and drops it,
 * which lands sideways posts in the feed. Run every picked photo through this before previewing or
 * uploading it so the file we send is orientation-independent.
 *
 * Upright photos are returned untouched (no re-encode). iOS already hands us upright pixels, and
 * any failure falls back to the original URI, so this can only ever be a no-op - never a blocker.
 *
 * @param {string} uri - file://, content:// or bare path
 * @returns {Promise<string>} the same URI, or a file:// path to a rotated copy
 */
export async function normalizeImageOrientation(uri) {
  if (!uri || typeof uri !== 'string') return uri;
  if (Platform.OS !== 'android' || !ImageOrientation?.normalize) return uri;

  try {
    const normalized = await ImageOrientation.normalize(uri);
    return normalized || uri;
  } catch (e) {
    console.warn('normalizeImageOrientation failed:', e);
    return uri;
  }
}

export default normalizeImageOrientation;
