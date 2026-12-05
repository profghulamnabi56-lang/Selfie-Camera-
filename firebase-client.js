/* Opt-In Firebase Cloud Sync Client — Student Selfie Camera App (Phase 2) */
(function (global) {
  'use strict';

  const CONSENT_KEY = 'scs_cloud_consent_v1';
  const DEVICE_KEY = 'scs_device_id_v1';
  const WORKSHOP_SYNC_KEY = 'scs_workshop_live_sync_v1';

  let fbApp = null;
  let fbAuth = null;
  let fbDb = null;
  let fbStorage = null;
  let currentUser = null;
  let cdnLoadPromise = null;

  function getDeviceId() {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = 'dev-' + Math.random().toString(36).slice(2, 10) + '-' + Date.now().toString(36);
      localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  }

  function getConsent() {
    return localStorage.getItem(CONSENT_KEY) === 'true';
  }

  function setConsent(val) {
    localStorage.setItem(CONSENT_KEY, val ? 'true' : 'false');
    if (!val) localStorage.setItem(WORKSHOP_SYNC_KEY, 'false');
  }

  function getWorkshopLiveSync() {
    return getConsent() && localStorage.getItem(WORKSHOP_SYNC_KEY) === 'true';
  }

  function setWorkshopLiveSync(val) {
    localStorage.setItem(WORKSHOP_SYNC_KEY, val ? 'true' : 'false');
  }

  function isSdkReady() {
    return Boolean(global.SCSFirebaseSDK && global.SCS_FIREBASE_CONFIG);
  }

  async function ensureSdkLoaded() {
    if (global.SCSFirebaseSDK) return global.SCSFirebaseSDK;
    if (!navigator.onLine) {
      throw new Error('Internet connection is required to sign in or sync with Firebase.');
    }
    if (!cdnLoadPromise) {
      cdnLoadPromise = (async () => {
        const [appMod, authMod, fsMod, stMod] = await Promise.all([
          import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),
          import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js'),
          import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js'),
          import('https://www.gstatic.com/firebasejs/10.14.1/firebase-storage.js')
        ]);
        global.SCSFirebaseSDK = {
          initializeApp: appMod.initializeApp,
          getApps: appMod.getApps,
          getAuth: authMod.getAuth,
          signInWithEmailAndPassword: authMod.signInWithEmailAndPassword,
          createUserWithEmailAndPassword: authMod.createUserWithEmailAndPassword,
          signOut: authMod.signOut,
          onAuthStateChanged: authMod.onAuthStateChanged,
          getFirestore: fsMod.getFirestore,
          collection: fsMod.collection,
          doc: fsMod.doc,
          setDoc: fsMod.setDoc,
          addDoc: fsMod.addDoc,
          serverTimestamp: fsMod.serverTimestamp,
          getStorage: stMod.getStorage,
          ref: stMod.ref,
          uploadString: stMod.uploadString,
          getDownloadURL: stMod.getDownloadURL
        };
        return global.SCSFirebaseSDK;
      })();
    }
    return cdnLoadPromise;
  }

  async function initAsync() {
    if (!global.SCS_FIREBASE_CONFIG) return false;
    if (fbApp) return true;
    const sdk = await ensureSdkLoaded();
    const apps = sdk.getApps();
    fbApp = apps.length ? apps[0] : sdk.initializeApp(global.SCS_FIREBASE_CONFIG);
    fbAuth = sdk.getAuth(fbApp);
    fbDb = sdk.getFirestore(fbApp);
    try {
      fbStorage = sdk.getStorage(fbApp);
    } catch (_) {
      fbStorage = null;
    }
    sdk.onAuthStateChanged(fbAuth, (user) => {
      currentUser = user || null;
      global.dispatchEvent(new CustomEvent('scs-auth-changed', { detail: { user: currentUser } }));
    });
    return true;
  }

  function init() {
    if (!isSdkReady()) return false;
    initAsync().catch(() => {});
    return true;
  }

  async function registerOrSignIn(email, password, studentName, isRegister) {
    await initAsync();
    const sdk = global.SCSFirebaseSDK;
    const cred = isRegister
      ? await sdk.createUserWithEmailAndPassword(fbAuth, email.trim(), password)
      : await sdk.signInWithEmailAndPassword(fbAuth, email.trim(), password);
    currentUser = cred.user;
    const deviceId = getDeviceId();

    await sdk.setDoc(sdk.doc(fbDb, 'users', currentUser.uid), {
      uid: currentUser.uid,
      email: currentUser.email,
      displayName: (studentName || currentUser.email.split('@')[0]).trim(),
      role: 'student',
      deviceId,
      consentGranted: getConsent(),
      updatedAt: sdk.serverTimestamp()
    }, { merge: true });

    await sdk.setDoc(sdk.doc(fbDb, 'devices', deviceId), {
      deviceId,
      ownerUid: currentUser.uid,
      ownerEmail: currentUser.email,
      platform: (global.CSLCapacitor && global.CSLCapacitor.isNativeAndroid()) ? 'Android APK' : 'Web Browser',
      userAgent: navigator.userAgent.slice(0, 120),
      lastSeenAt: sdk.serverTimestamp()
    }, { merge: true });

    await sdk.addDoc(sdk.collection(fbDb, 'activity_logs'), {
      uid: currentUser.uid,
      email: currentUser.email,
      deviceId,
      action: isRegister ? 'student_registered' : 'student_signed_in',
      createdAt: sdk.serverTimestamp()
    });

    return currentUser;
  }

  async function signOutStudent() {
    if (!fbAuth || !global.SCSFirebaseSDK) return;
    await global.SCSFirebaseSDK.signOut(fbAuth);
    currentUser = null;
  }

  function compressForFirestore(dataUrl, maxDim, quality) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(c.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Could not process image for sync.'));
      img.src = dataUrl;
    });
  }

  async function shareSelectedPhoto(photo) {
    await initAsync();
    if (!currentUser) {
      throw new Error('Please sign in under Settings -> Cloud Lab Sync first.');
    }
    if (!getConsent()) {
      throw new Error('Enable Cloud Sync Consent first before sharing any photo.');
    }
    if (!navigator.onLine) {
      throw new Error('You are offline. Connect to the internet to share this selected photo.');
    }

    const sdk = global.SCSFirebaseSDK;
    const deviceId = getDeviceId();
    const photoId = photo.id || ('photo-' + Date.now());
    let imageUrl = '';
    let storageMode = 'firestore_inline';

    if (fbStorage) {
      try {
        const storageRef = sdk.ref(fbStorage, `shared_photos/${currentUser.uid}/${photoId}.jpg`);
        await sdk.uploadString(storageRef, photo.dataUrl, 'data_url');
        imageUrl = await sdk.getDownloadURL(storageRef);
        storageMode = 'firebase_storage';
      } catch (_) {
        imageUrl = await compressForFirestore(photo.dataUrl, 720, 0.72);
        storageMode = 'firestore_spark_fallback';
      }
    } else {
      imageUrl = await compressForFirestore(photo.dataUrl, 720, 0.72);
    }

    await sdk.setDoc(sdk.doc(fbDb, 'shared_photos', photoId), {
      photoId,
      ownerUid: currentUser.uid,
      ownerEmail: currentUser.email,
      deviceId,
      filterName: photo.filterName || 'Original',
      beautyName: photo.beautyName || 'Off',
      width: photo.width || 0,
      height: photo.height || 0,
      imageUrl,
      storageMode,
      consentGranted: true,
      sharedAt: sdk.serverTimestamp()
    });

    await sdk.addDoc(sdk.collection(fbDb, 'upload_history'), {
      photoId,
      ownerUid: currentUser.uid,
      ownerEmail: currentUser.email,
      deviceId,
      filterName: photo.filterName || 'Original',
      storageMode,
      uploadedAt: sdk.serverTimestamp()
    });

    await sdk.addDoc(sdk.collection(fbDb, 'activity_logs'), {
      uid: currentUser.uid,
      email: currentUser.email,
      deviceId,
      action: 'photo_shared_with_consent',
      photoId,
      createdAt: sdk.serverTimestamp()
    });

    return { ok: true, storageMode };
  }

  init();

  global.SCSFirebase = {
    isSdkReady,
    getUser: () => currentUser,
    getConsent,
    setConsent,
    getWorkshopLiveSync,
    setWorkshopLiveSync,
    getDeviceId,
    registerOrSignIn,
    signOutStudent,
    shareSelectedPhoto
  };
})(window);
