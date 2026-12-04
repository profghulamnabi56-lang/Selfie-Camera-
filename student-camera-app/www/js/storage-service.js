/**
 * STUDENT SELFIE CAMERA — OFFLINE STORAGE SERVICE (INDEXEDDB + LOCALSTORAGE)
 * Stores actual captured and edited JPEG/PNG image files locally on the device.
 * Firebase is NOT connected in this phase; zero background uploads or transmissions.
 */
(function (global) {
  'use strict';

  const DB_NAME = 'SelfieCameraStudioOfflineDB';
  const DB_VERSION = 1;
  const STORE_PHOTOS = 'gallery_photos';
  const KEY_SETTINGS = 'scs_settings_v1';

  let dbPromise = null;
  const memoryFallback = [];

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!global.indexedDB) return reject(new Error('IndexedDB unavailable'));
      try {
        const req = global.indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains(STORE_PHOTOS)) {
            db.createObjectStore(STORE_PHOTOS, { keyPath: 'id' });
          }
        };
        req.onsuccess = (e) => resolve(e.target.result);
        req.onerror = () => reject(req.error);
      } catch (err) {
        reject(err);
      }
    });
    return dbPromise;
  }

  function estimateBytes(dataUrl) {
    if (!dataUrl) return 0;
    const idx = dataUrl.indexOf(',');
    const b64 = idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl;
    return Math.round((b64.length * 3) / 4);
  }

  function getSettings() {
    const defaults = {
      onboarded: false,
      mirrorFront: true,
      showGrid: false,
      futureCloudSyncEnabled: false, // Phase 2 opt-in only; Firebase NOT connected
      privacyNoticeAcceptedAt: null
    };
    try {
      const raw = global.localStorage.getItem(KEY_SETTINGS);
      return Object.assign(defaults, raw ? JSON.parse(raw) : {});
    } catch (_) {
      return defaults;
    }
  }

  function saveSettings(partial) {
    const next = Object.assign(getSettings(), partial);
    try {
      global.localStorage.setItem(KEY_SETTINGS, JSON.stringify(next));
    } catch (_) {}
    return next;
  }

  async function savePhoto({ dataUrl, filterName, beautyName, width, height, source }) {
    if (!dataUrl || !dataUrl.startsWith('data:image/')) {
      throw new Error('Invalid photograph data.');
    }
    const id = 'IMG_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6).toUpperCase();
    const fileName = `${id}.jpg`;
    const record = {
      id,
      fileName,
      filterName: filterName || 'Original',
      beautyName: beautyName || 'Off',
      width: width || 0,
      height: height || 0,
      sizeBytes: estimateBytes(dataUrl),
      source: source || 'camera',
      dataUrl,
      createdAt: new Date().toISOString()
    };

    try {
      const db = await openDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_PHOTOS, 'readwrite');
        tx.objectStore(STORE_PHOTOS).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {
      memoryFallback.unshift(record);
    }

    // If running inside Capacitor Android APK, also save the real image file to Android Gallery
    let nativeResult = { nativeSaved: false, mode: 'browser_indexeddb' };
    if (global.CSLCapacitor && typeof global.CSLCapacitor.saveToNativeAndroidGallery === 'function') {
      nativeResult = await global.CSLCapacitor.saveToNativeAndroidGallery(dataUrl, fileName);
    }

    return Object.assign({}, record, { nativeResult });
  }

  async function getPhotos() {
    try {
      const db = await openDB();
      const rows = await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_PHOTOS, 'readonly');
        const req = tx.objectStore(STORE_PHOTOS).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
      return rows.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } catch (_) {
      return memoryFallback.slice();
    }
  }

  async function deletePhoto(id) {
    try {
      const db = await openDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_PHOTOS, 'readwrite');
        tx.objectStore(STORE_PHOTOS).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {
      const idx = memoryFallback.findIndex((p) => p.id === id);
      if (idx >= 0) memoryFallback.splice(idx, 1);
    }
  }

  global.SCSStorage = {
    getSettings,
    saveSettings,
    savePhoto,
    getPhotos,
    deletePhoto
  };
})(window);
