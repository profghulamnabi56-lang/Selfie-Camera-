/**
 * CAPACITOR NATIVE BRIDGE & OFFLINE ADAPTER
 * Uses bundled ES module imports (window.SCSNativePlugins) — zero deprecated global plugin registry access.
 * Degrades gracefully when opened directly in a desktop or mobile web browser.
 */
(function (global) {
  'use strict';

  const ALBUM_NAME = 'Selfie Camera Studio';

  function getNative() {
    return global.SCSNativePlugins || null;
  }

  function isNativeAndroid() {
    const n = getNative();
    if (n && n.Capacitor && typeof n.Capacitor.isNativePlatform === 'function') {
      return n.Capacitor.isNativePlatform();
    }
    return Boolean(
      global.Capacitor &&
      typeof global.Capacitor.isNativePlatform === 'function' &&
      global.Capacitor.isNativePlatform()
    );
  }

  /**
   * Request Android runtime camera permission via @capacitor/camera before getUserMedia.
   */
  async function ensureCameraPermission() {
    if (!isNativeAndroid()) return { granted: true, mode: 'browser' };
    const n = getNative();
    if (!n || !n.Camera) return { granted: true, mode: 'webview_default' };
    try {
      const status = await n.Camera.checkPermissions();
      if (status && status.camera === 'granted') {
        return { granted: true, mode: 'capacitor_camera' };
      }
      const req = await n.Camera.requestPermissions({ permissions: ['camera'] });
      if (req && req.camera === 'granted') {
        return { granted: true, mode: 'capacitor_camera' };
      }
      return {
        granted: false,
        error: 'Camera permission was denied. Please allow Camera access in Android Settings.'
      };
    } catch (err) {
      return { granted: false, error: err && err.message ? err.message : 'Camera permission check failed.' };
    }
  }

  /**
   * Register Android hardware Back button behavior when running inside Capacitor APK.
   */
  function registerBackButton(handler) {
    if (!isNativeAndroid()) return;
    const n = getNative();
    if (n && n.App && typeof n.App.addListener === 'function') {
      n.App.addListener('backButton', ({ canGoBack }) => {
        const handled = typeof handler === 'function' ? handler() : false;
        if (handled) return;
        if (canGoBack && window.history.length > 1) {
          window.history.back();
        } else if (typeof n.App.exitApp === 'function') {
          n.App.exitApp();
        }
      });
    }
  }

  /**
   * Native Android Camera fallback via @capacitor/camera if WebView getUserMedia is unavailable.
   */
  async function captureViaNativeCamera() {
    const n = getNative();
    if (!n || !n.Camera || typeof n.Camera.getPhoto !== 'function') {
      throw new Error('Native Capacitor Camera plugin is available only inside the built Android APK.');
    }
    const perm = await ensureCameraPermission();
    if (!perm.granted) {
      throw new Error(perm.error || 'Camera permission denied.');
    }
    const photo = await n.Camera.getPhoto({
      quality: 92,
      allowEditing: false,
      resultType: 'dataUrl',
      source: 'CAMERA',
      direction: 'FRONT'
    });
    return photo.dataUrl;
  }

  /**
   * Resolve or create the target album identifier required by @capacitor-community/media on Android.
   */
  async function resolveAndroidAlbumIdentifier(Media) {
    let albumsPath = '';
    if (typeof Media.getAlbumsPath === 'function') {
      try {
        const p = await Media.getAlbumsPath();
        albumsPath = (p && p.path) || '';
      } catch (_) {}
    }

    const pickMatch = (list) => {
      if (!Array.isArray(list) || !list.length) return null;
      if (albumsPath) {
        const exact = list.find((a) => a.name === ALBUM_NAME && a.identifier && a.identifier.startsWith(albumsPath));
        if (exact) return exact;
      }
      return (
        list.find((a) => a.name === ALBUM_NAME) ||
        list.find((a) => a.name === 'Camera') ||
        list.find((a) => a.name === 'Pictures') ||
        list.find((a) => a.name === 'DCIM') ||
        list[0]
      );
    };

    const existing = await Media.getAlbums();
    const list = (existing && existing.albums) || [];
    let target = list.find((a) => a.name === ALBUM_NAME && (!albumsPath || (a.identifier && a.identifier.startsWith(albumsPath))));

    if (!target) {
      try {
        await Media.createAlbum({ name: ALBUM_NAME });
      } catch (_) {}
      const refreshed = await Media.getAlbums();
      const refreshedList = (refreshed && refreshed.albums) || [];
      target = pickMatch(refreshedList);
    }

    if (target && target.identifier) {
      return target.identifier;
    }
    if (albumsPath) {
      return `${albumsPath.replace(/\/+$/, '')}/${ALBUM_NAME}`;
    }
    throw new Error('Could not resolve any Android Gallery album identifier.');
  }

  /**
   * Save an actual JPEG photograph to Android Photos/Gallery (MediaStore) via
   * @capacitor/filesystem (Directory.Cache) + @capacitor-community/media.
   */
  async function saveToNativeAndroidGallery(dataUrl, fileName) {
    if (!isNativeAndroid()) {
      return { nativeSaved: false, mode: 'browser_indexeddb' };
    }
    const n = getNative();
    if (!n || !n.Filesystem || !n.Media) {
      return {
        nativeSaved: false,
        mode: 'missing_native_plugins',
        error: 'Native Filesystem or Media plugin is not bundled. Run npm run build before npx cap sync android.'
      };
    }

    const cacheDir = (n.Directory && n.Directory.Cache) || 'CACHE';
    const base64Data = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
    const baseNameNoExt = String(fileName || ('selfie-' + Date.now())).replace(/\.[^/.]+$/, '');
    const tempFileName = `${baseNameNoExt}.jpg`;
    let tempWritten = false;

    try {
      const savedFile = await n.Filesystem.writeFile({
        path: tempFileName,
        data: base64Data,
        directory: cacheDir
      });
      tempWritten = true;

      const albumIdentifier = await resolveAndroidAlbumIdentifier(n.Media);
      await n.Media.savePhoto({
        path: savedFile.uri,
        albumIdentifier,
        fileName: baseNameNoExt
      });

      return { nativeSaved: true, mode: 'android_mediastore_gallery', album: ALBUM_NAME, fileName: baseNameNoExt };
    } catch (err) {
      return {
        nativeSaved: false,
        mode: 'android_mediastore_error',
        error: err && err.message ? err.message : 'Failed to write image to Android Gallery.'
      };
    } finally {
      if (tempWritten) {
        try {
          await n.Filesystem.deleteFile({ path: tempFileName, directory: cacheDir });
        } catch (_) {}
      }
    }
  }

  global.CSLCapacitor = {
    isNativeAndroid,
    ensureCameraPermission,
    registerBackButton,
    captureViaNativeCamera,
    saveToNativeAndroidGallery
  };
})(window);
