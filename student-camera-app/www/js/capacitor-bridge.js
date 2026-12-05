/**
 * CAPACITOR NATIVE BRIDGE & OFFLINE ADAPTER
 * Saves captured/edited JPEGs to App Gallery (IndexedDB) and Android Device Storage (Documents/SelfieCameraStudio)
 * via @capacitor/filesystem without relying on fragile MediaStore album identifiers.
 */
(function (global) {
  'use strict';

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
   * Save JPEG directly to Android Documents/SelfieCameraStudio via @capacitor/filesystem.
   * Reliable across Android 10-14 without Media.getAlbums() / albumIdentifier issues.
   */
  async function saveToNativeAndroidGallery(dataUrl, fileName) {
    if (!isNativeAndroid()) {
      return { nativeSaved: false, mode: 'browser_indexeddb' };
    }
    const n = getNative();
    if (!n || !n.Filesystem) {
      return { nativeSaved: false, mode: 'no_filesystem_plugin' };
    }
    const base64Data = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
    const baseName = String(fileName || ('selfie-' + Date.now())).replace(/\.[^/.]+$/, '');
    const targetPath = `SelfieCameraStudio/${baseName}.jpg`;
    const docsDir = (n.Directory && n.Directory.Documents) || 'DOCUMENTS';

    try {
      const res = await n.Filesystem.writeFile({
        path: targetPath,
        data: base64Data,
        directory: docsDir,
        recursive: true
      });
      return { nativeSaved: true, mode: 'android_documents', uri: res && res.uri ? res.uri : targetPath };
    } catch (err) {
      return {
        nativeSaved: false,
        mode: 'android_filesystem_error',
        error: err && err.message ? err.message : 'Device storage write failed.'
      };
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
