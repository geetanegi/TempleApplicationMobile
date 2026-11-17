package com.jainsansaar.jainapp

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.net.Uri
import android.util.Log
import androidx.exifinterface.media.ExifInterface
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File
import java.io.FileOutputStream
import java.io.InputStream
import java.util.UUID

/**
 * Bakes a photo's EXIF orientation into its pixels.
 *
 * Neither react-native-image-crop-picker nor a raw CameraRoll URI gives us upright pixels: the JPEG
 * stays as the sensor wrote it and the rotation lives only in the EXIF orientation tag. Fresco reads
 * that tag, so the in-app preview looks correct, but the backend re-encodes the upload and drops it —
 * which is why some posts come out sideways. Rewriting the pixels here makes the bytes we upload
 * orientation-independent, so it no longer matters whether a consumer reads EXIF.
 *
 * Photos that are already upright are passed straight through, so no re-encode happens in the
 * common case.
 */
class ImageOrientationModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

  override fun getName() = NAME

  @ReactMethod
  fun normalize(uriString: String?, promise: Promise) {
    if (uriString.isNullOrBlank()) {
      promise.resolve(uriString)
      return
    }
    try {
      promise.resolve(normalizeInternal(uriString))
    } catch (e: Throwable) {
      // A rotated upload beats a failed one: fall back to the URI we were handed.
      Log.w(NAME, "Could not normalise orientation for $uriString", e)
      promise.resolve(uriString)
    }
  }

  private fun normalizeInternal(uriString: String): String {
    val uri = if (uriString.startsWith("/")) Uri.fromFile(File(uriString)) else Uri.parse(uriString)

    val orientation =
        openStream(uri)?.use {
          ExifInterface(it).getAttributeInt(
              ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)
        } ?: ExifInterface.ORIENTATION_NORMAL

    // Already upright - hand back the original so we skip a pointless decode/encode round trip.
    val matrix = matrixFor(orientation) ?: return uriString

    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    openStream(uri)?.use { BitmapFactory.decodeStream(it, null, bounds) }
    if (bounds.outWidth <= 0 || bounds.outHeight <= 0) return uriString

    val options =
        BitmapFactory.Options().apply {
          inSampleSize = sampleSizeFor(bounds.outWidth, bounds.outHeight)
        }
    val source = openStream(uri)?.use { BitmapFactory.decodeStream(it, null, options) } ?: return uriString

    val upright =
        try {
          Bitmap.createBitmap(source, 0, 0, source.width, source.height, matrix, true)
        } catch (e: OutOfMemoryError) {
          source.recycle()
          Log.w(NAME, "Out of memory rotating $uriString", e)
          return uriString
        }

    val output = File(reactApplicationContext.cacheDir, "upright-${UUID.randomUUID()}.jpg")
    try {
      FileOutputStream(output).use { upright.compress(Bitmap.CompressFormat.JPEG, JPEG_QUALITY, it) }
    } finally {
      if (upright !== source) source.recycle()
      upright.recycle()
    }

    // Bitmap.compress writes no EXIF at all, so the new file has no orientation tag left to
    // rotate the pixels a second time.
    return "file://${output.absolutePath}"
  }

  private fun openStream(uri: Uri): InputStream? =
      reactApplicationContext.contentResolver.openInputStream(uri)

  /** Keeps the decode bounded so a 108MP phone photo cannot OOM us. */
  private fun sampleSizeFor(width: Int, height: Int): Int {
    var sample = 1
    while (maxOf(width, height) / sample > MAX_EDGE) sample *= 2
    return sample
  }

  private fun matrixFor(orientation: Int): Matrix? {
    val matrix = Matrix()
    when (orientation) {
      ExifInterface.ORIENTATION_ROTATE_90 -> matrix.postRotate(90f)
      ExifInterface.ORIENTATION_ROTATE_180 -> matrix.postRotate(180f)
      ExifInterface.ORIENTATION_ROTATE_270 -> matrix.postRotate(270f)
      ExifInterface.ORIENTATION_FLIP_HORIZONTAL -> matrix.postScale(-1f, 1f)
      ExifInterface.ORIENTATION_FLIP_VERTICAL -> matrix.postScale(1f, -1f)
      ExifInterface.ORIENTATION_TRANSPOSE -> {
        matrix.postRotate(90f)
        matrix.postScale(-1f, 1f)
      }
      ExifInterface.ORIENTATION_TRANSVERSE -> {
        matrix.postRotate(270f)
        matrix.postScale(-1f, 1f)
      }
      // ORIENTATION_NORMAL / ORIENTATION_UNDEFINED / anything unexpected.
      else -> return null
    }
    return matrix
  }

  companion object {
    const val NAME = "ImageOrientation"
    private const val JPEG_QUALITY = 95
    private const val MAX_EDGE = 4096
  }
}
