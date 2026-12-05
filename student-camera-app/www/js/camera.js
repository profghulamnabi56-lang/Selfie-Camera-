/**
 * SELFIE CAMERA STUDIO — STANDALONE OFFLINE CAMERA CONTROLLER
 * Real getUserMedia live viewfinder + Capacitor native camera fallback,
 * front/rear switching, flash/torch, zoom, timer, beauty effects, 108 live filters,
 * and Capture Preview with ONLY [RETAKE] and [SAVE TO GALLERY].
 */
(function (global) {
  'use strict';

  const TIMER_STEPS = [0, 3, 5, 10];
  const BEAUTY_PRESETS = {
    off:       { label: 'Off',         css: '',                                              tint: null },
    soft:      { label: 'Soft Glow',   css: 'brightness(106%) contrast(96%) saturate(104%)', tint: 'rgba(255,245,235,0.10)' },
    porcelain: { label: 'Porcelain',   css: 'brightness(110%) contrast(95%) saturate(102%)', tint: 'rgba(255,228,230,0.12)' },
    peach:     { label: 'Peach Tone',  css: 'brightness(106%) contrast(98%) saturate(110%)', tint: 'rgba(253,186,116,0.11)' },
    smooth:    { label: 'Smooth Skin', css: 'brightness(107%) contrast(93%) blur(0.35px)',   tint: 'rgba(255,255,255,0.09)' },
    radiant:   { label: 'Radiant',     css: 'brightness(112%) contrast(102%) saturate(108%)',tint: 'rgba(254,240,138,0.10)' }
  };

  let currentStream = null;
  let facingMode = 'user';
  let flashEnabled = false;
  let timerIdx = 0;
  let zoomLevel = 1;
  let mirrorFront = true;
  let activeCategory = 'All';
  let activeFilterId = 'original';
  let activeBeautyId = 'off';
  let capturedDataUrl = '';
  let capturedWidth = 0;
  let capturedHeight = 0;
  let isCapturing = false;

  const els = {};

  function cache() {
    els.video = document.getElementById('cameraVideo');
    els.tintOverlay = document.getElementById('cameraTintOverlay');
    els.vigOverlay = document.getElementById('cameraVignetteOverlay');
    els.gridOverlay = document.getElementById('cameraGridOverlay');
    els.countdown = document.getElementById('countdownOverlay');
    els.screenFlash = document.getElementById('screenFlashOverlay');
    els.statusOverlay = document.getElementById('cameraStatusOverlay');
    els.statusTitle = document.getElementById('cameraStatusTitle');
    els.statusMsg = document.getElementById('cameraStatusMsg');
    els.nativeFallbackBtn = document.getElementById('btnNativeCameraFallback');
    els.activeChip = document.getElementById('activeFilterChip');
    els.beautyBar = document.getElementById('beautyEffectsBar');
    els.catStrip = document.getElementById('camCategoryStrip');
    els.carousel = document.getElementById('camFilterCarousel');
    els.previewOverlay = document.getElementById('capturePreviewOverlay');
    els.previewImg = document.getElementById('capturedImagePreview');
    els.galleryBtn = document.getElementById('btnGalleryShortcut');
    els.settingsBackdrop = document.getElementById('settingsSheetBackdrop');
    els.onboardingModal = document.getElementById('onboardingModal');
  }

  function stopCameraTracks() {
    if (currentStream) {
      currentStream.getTracks().forEach((t) => t.stop());
      currentStream = null;
    }
    if (els.video) els.video.srcObject = null;
  }

  function getCombinedCssFilter() {
    const preset = global.CSLFilters.getById(activeFilterId);
    const beauty = BEAUTY_PRESETS[activeBeautyId] || BEAUTY_PRESETS.off;
    const parts = [];
    if (preset && preset.css && preset.css !== 'none') parts.push(preset.css);
    if (beauty && beauty.css) parts.push(beauty.css);
    return parts.length ? parts.join(' ') : 'none';
  }

  function applyLiveVisuals() {
    const preset = global.CSLFilters.getById(activeFilterId);
    const beauty = BEAUTY_PRESETS[activeBeautyId] || BEAUTY_PRESETS.off;
    if (els.video) els.video.style.filter = getCombinedCssFilter();

    if (els.tintOverlay) {
      const tint = preset.tint || beauty.tint;
      if (tint) {
        els.tintOverlay.style.background = tint;
        els.tintOverlay.style.mixBlendMode = preset.tint
          ? (preset.blend === 'source-over' ? 'normal' : preset.blend)
          : 'screen';
      } else {
        els.tintOverlay.style.background = 'transparent';
      }
    }

    if (els.vigOverlay) {
      els.vigOverlay.style.background = preset.vignette > 0
        ? `radial-gradient(circle, rgba(0,0,0,0) 46%, rgba(0,0,0,${preset.vignette}) 100%)`
        : 'none';
    }

    if (els.activeChip) {
      const bTag = activeBeautyId !== 'off' ? ` • Beauty: ${beauty.label}` : '';
      els.activeChip.textContent = `${preset.name}${bTag}`;
    }
  }

  function applyVideoTransform() {
    if (!els.video) return;
    const flip = facingMode === 'user' && mirrorFront ? -1 : 1;
    els.video.style.transform = `scaleX(${flip * zoomLevel}) scaleY(${zoomLevel})`;
  }

  async function applyHardwareCapabilities() {
    if (!currentStream) return;
    const track = currentStream.getVideoTracks()[0];
    if (!track || typeof track.getCapabilities !== 'function') return;
    try {
      const caps = track.getCapabilities();
      if (caps.zoom) {
        const clamped = Math.max(caps.zoom.min, Math.min(caps.zoom.max, zoomLevel));
        await track.applyConstraints({ advanced: [{ zoom: clamped }] });
      }
      if (caps.torch && facingMode === 'environment') {
        await track.applyConstraints({ advanced: [{ torch: flashEnabled }] });
      }
    } catch (_) {}
  }

  async function startCamera() {
    stopCameraTracks();
    if (global.CSLCapacitor && typeof global.CSLCapacitor.ensureCameraPermission === 'function') {
      const perm = await global.CSLCapacitor.ensureCameraPermission();
      if (!perm.granted) {
        showCameraError('Camera Permission Required', perm.error || 'Please grant Camera permission in Android Settings.');
        return;
      }
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showCameraError(
        'Camera Unavailable',
        'Live camera requires HTTPS, localhost, or the Capacitor Android APK with camera permission enabled.'
      );
      return;
    }

    try {
      currentStream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 960 }
        }
      });
      els.video.srcObject = currentStream;
      await els.video.play();
      els.statusOverlay.classList.add('hidden');
      applyVideoTransform();
      applyLiveVisuals();
      await applyHardwareCapabilities();
    } catch (err) {
      let msg = err && err.message ? err.message : 'Unable to start camera.';
      if (err && err.name === 'NotAllowedError') {
        msg = 'Camera permission was denied. Enable camera access in browser or Android app settings, then tap Enable Camera.';
      } else if (err && err.name === 'NotFoundError') {
        msg = 'No camera was detected on this device.';
      }
      showCameraError('Camera Could Not Start', msg);
    }
  }

  function showCameraError(title, msg) {
    els.statusTitle.textContent = title;
    els.statusMsg.textContent = msg;
    if (els.nativeFallbackBtn) {
      els.nativeFallbackBtn.style.display = global.CSLCapacitor.isNativeAndroid() ? 'inline-flex' : 'none';
    }
    els.statusOverlay.classList.remove('hidden');
  }

  function renderFilterCategories() {
    els.catStrip.innerHTML = global.CSLFilters.CATEGORIES.map((cat) => {
      const cls = cat === activeCategory ? 'cam-cat-pill active' : 'cam-cat-pill';
      return `<button type="button" class="${cls}" data-cat="${global.CSLUtils.escapeHtml(cat)}">${global.CSLUtils.escapeHtml(cat)}</button>`;
    }).join('');
  }

  function renderFilterCarousel() {
    const list = global.CSLFilters.LIST.filter(
      (x) => activeCategory === 'All' || x.category === activeCategory || x.id === 'original'
    );
    els.carousel.innerHTML = list.map((item) => {
      const active = item.id === activeFilterId ? ' active' : '';
      return (
        `<button type="button" class="filter-bubble${active}" data-filter-id="${item.id}">` +
        `<span class="filter-orb" style="background:linear-gradient(135deg, ${item.swatch}, #0f172a);filter:${item.css};">${global.CSLUtils.escapeHtml(item.name.slice(0, 2).toUpperCase())}</span>` +
        `<span class="filter-bubble-name">${global.CSLUtils.escapeHtml(item.name)}</span>` +
        `</button>`
      );
    }).join('');
  }

  async function refreshGalleryShortcut() {
    const photos = await global.SCSStorage.getPhotos();
    if (photos.length && els.galleryBtn) {
      els.galleryBtn.innerHTML =
        `<img src="${photos[0].dataUrl}" alt="Latest photo">` +
        `<span class="dock-count-badge">${photos.length}</span>`;
    }
  }

  function captureLiveFrame() {
    if (!currentStream || !els.video || els.video.readyState < 2) {
      global.CSLUtils.showToast('Enable the live camera first.', 'warning');
      return;
    }
    const preset = global.CSLFilters.getById(activeFilterId);
    const beauty = BEAUTY_PRESETS[activeBeautyId] || BEAUTY_PRESETS.off;
    const vw = els.video.videoWidth || 1280;
    const vh = els.video.videoHeight || 720;

    const sw = Math.round(vw / zoomLevel);
    const sh = Math.round(vh / zoomLevel);
    const sx = Math.round((vw - sw) / 2);
    const sy = Math.round((vh - sh) / 2);

    const c = document.createElement('canvas');
    c.width = vw;
    c.height = vh;
    const ctx = c.getContext('2d');

    ctx.save();
    ctx.filter = getCombinedCssFilter();
    if (facingMode === 'user' && mirrorFront) {
      ctx.translate(vw, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(els.video, sx, sy, sw, sh, 0, 0, vw, vh);
    ctx.restore();

    const tint = preset.tint || beauty.tint;
    if (tint) {
      ctx.save();
      ctx.globalCompositeOperation = preset.tint ? (preset.blend || 'soft-light') : 'screen';
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, vw, vh);
      ctx.restore();
    }
    if (preset.vignette > 0) {
      ctx.save();
      const grad = ctx.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.28, vw / 2, vh / 2, Math.max(vw, vh) * 0.72);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, `rgba(0,0,0,${preset.vignette})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, vw, vh);
      ctx.restore();
    }

    capturedDataUrl = c.toDataURL('image/jpeg', 0.92);
    capturedWidth = vw;
    capturedHeight = vh;
    els.previewImg.src = capturedDataUrl;
    els.previewOverlay.classList.add('open');
  }

  async function triggerCapture() {
    if (isCapturing) return;
    if (!currentStream) {
      global.CSLUtils.showToast('Enable the live camera first.', 'warning');
      return;
    }
    isCapturing = true;
    const waitSec = TIMER_STEPS[timerIdx];
    if (waitSec > 0) {
      els.countdown.classList.add('active');
      for (let i = waitSec; i >= 1; i--) {
        els.countdown.textContent = String(i);
        await new Promise((r) => setTimeout(r, 950));
      }
      els.countdown.classList.remove('active');
    }

    if (flashEnabled && facingMode === 'user') {
      els.screenFlash.classList.add('flash-on');
      await new Promise((r) => setTimeout(r, 140));
      captureLiveFrame();
      setTimeout(() => els.screenFlash.classList.remove('flash-on'), 180);
    } else {
      captureLiveFrame();
    }
    isCapturing = false;
  }


  function showCloudMsg(text, isError) {
    const box = document.getElementById('fbAuthMsg');
    if (box) {
      box.textContent = text;
      box.style.display = text ? 'block' : 'none';
      box.style.background = isError ? 'rgba(239,68,68,0.16)' : 'rgba(16,185,129,0.16)';
      box.style.color = isError ? '#fca5a5' : '#6ee7b7';
      box.style.border = isError ? '1px solid rgba(239,68,68,0.4)' : '1px solid rgba(16,185,129,0.4)';
    }
  }

  function syncCloudUI() {
    const fb = global.SCSFirebase;
    const outBox = document.getElementById('cloudSignedOutBox');
    const inBox = document.getElementById('cloudSignedInBox');
    const lbl = document.getElementById('fbUserLabel');
    const chk = document.getElementById('chkCloudConsent');
    const chkLive = document.getElementById('chkWorkshopLiveSync');
    const badge = document.getElementById('workshopSyncBadge');
    if (!outBox || !inBox || !fb) return;
    const user = fb.getUser();
    if (user) {
      outBox.style.display = 'none';
      inBox.style.display = 'grid';
      lbl.textContent = 'Signed in: ' + (user.email || 'Student');
      if (chk) chk.checked = fb.getConsent();
      if (chkLive) {
        chkLive.checked = fb.getWorkshopLiveSync();
        chkLive.disabled = !fb.getConsent();
      }
      if (badge) badge.style.display = fb.getWorkshopLiveSync() ? 'inline-flex' : 'none';
    } else {
      outBox.style.display = 'grid';
      inBox.style.display = 'none';
      if (badge) badge.style.display = 'none';
    }
  }

  async function handleCloudAuth(isRegister) {
    const fb = global.SCSFirebase;
    if (!fb) {
      showCloudMsg('Cloud module not loaded.', true);
      return;
    }
    const name = (document.getElementById('fbStudentName') || {}).value || '';
    const email = ((document.getElementById('fbStudentEmail') || {}).value || '').trim();
    const pass = (document.getElementById('fbStudentPass') || {}).value || '';
    if (!email || !email.includes('@') || pass.length < 6) {
      showCloudMsg('Enter a valid email address and a password of at least 6 characters.', true);
      return;
    }
    const btnIn = document.getElementById('btnFbSignIn');
    const btnReg = document.getElementById('btnFbRegister');
    if (btnIn) btnIn.disabled = true;
    if (btnReg) btnReg.disabled = true;
    showCloudMsg(isRegister ? 'Registering student account...' : 'Signing in...', false);
    try {
      await fb.registerOrSignIn(email, pass, name, isRegister);
      syncCloudUI();
      showCloudMsg(isRegister ? 'Student registered & connected!' : 'Signed in & connected!', false);
      global.CSLUtils.showToast(isRegister ? 'Student account registered!' : 'Signed in to Cloud Sync!', 'success');
    } catch (err) {
      const msg = (err && err.message) ? err.message : 'Authentication failed.';
      showCloudMsg(msg, true);
      global.CSLUtils.showToast(msg, 'error');
    } finally {
      if (btnIn) btnIn.disabled = false;
      if (btnReg) btnReg.disabled = false;
    }
  }

  function bindEvents() {
    document.getElementById('btnRetryCamera').addEventListener('click', startCamera);

    if (els.nativeFallbackBtn) {
      els.nativeFallbackBtn.addEventListener('click', async () => {
        try {
          const dataUrl = await global.CSLCapacitor.captureViaNativeCamera();
          capturedDataUrl = dataUrl;
          capturedWidth = 1280;
          capturedHeight = 960;
          els.previewImg.src = dataUrl;
          els.previewOverlay.classList.add('open');
        } catch (err) {
          global.CSLUtils.showToast(err.message, 'warning');
        }
      });
    }

    document.getElementById('btnSwitchCamera').addEventListener('click', async () => {
      facingMode = facingMode === 'user' ? 'environment' : 'user';
      await startCamera();
    });

    document.getElementById('btnFlashToggle').addEventListener('click', async (e) => {
      flashEnabled = !flashEnabled;
      e.currentTarget.classList.toggle('active', flashEnabled);
      e.currentTarget.textContent = flashEnabled ? 'Flash: On' : 'Flash: Off';
      await applyHardwareCapabilities();
    });

    document.getElementById('btnTimerToggle').addEventListener('click', (e) => {
      timerIdx = (timerIdx + 1) % TIMER_STEPS.length;
      const sec = TIMER_STEPS[timerIdx];
      e.currentTarget.classList.toggle('active', sec > 0);
      e.currentTarget.textContent = sec > 0 ? `Timer: ${sec}s` : 'Timer: Off';
    });

    document.getElementById('btnBeautyToggle').addEventListener('click', (e) => {
      const open = els.beautyBar.classList.toggle('open');
      e.currentTarget.classList.toggle('active', open || activeBeautyId !== 'off');
    });

    els.beautyBar.addEventListener('click', (e) => {
      const pill = e.target.closest('[data-beauty]');
      if (!pill) return;
      activeBeautyId = pill.getAttribute('data-beauty');
      els.beautyBar.querySelectorAll('.beauty-pill').forEach((p) => p.classList.toggle('active', p === pill));
      applyLiveVisuals();
    });

    document.querySelectorAll('.zoom-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        zoomLevel = Number(btn.getAttribute('data-zoom')) || 1;
        document.querySelectorAll('.zoom-btn').forEach((b) => b.classList.toggle('active', b === btn));
        applyVideoTransform();
        await applyHardwareCapabilities();
      });
    });

    els.catStrip.addEventListener('click', (e) => {
      const btn = e.target.closest('.cam-cat-pill');
      if (!btn) return;
      activeCategory = btn.getAttribute('data-cat');
      renderFilterCategories();
      renderFilterCarousel();
    });

    els.carousel.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-bubble');
      if (!btn) return;
      activeFilterId = btn.getAttribute('data-filter-id');
      renderFilterCarousel();
      applyLiveVisuals();
    });

    document.getElementById('btnCaptureShutter').addEventListener('click', triggerCapture);

    // Capture Preview: ONLY RETAKE & SAVE TO GALLERY
    document.getElementById('btnPreviewRetake').addEventListener('click', () => {
      els.previewOverlay.classList.remove('open');
      capturedDataUrl = '';
    });

    document.getElementById('btnPreviewSave').addEventListener('click', async () => {
      if (!capturedDataUrl) return;
      try {
        const preset = global.CSLFilters.getById(activeFilterId);
        const beauty = BEAUTY_PRESETS[activeBeautyId] || BEAUTY_PRESETS.off;
        const saved = await global.SCSStorage.savePhoto({
          dataUrl: capturedDataUrl,
          filterName: preset.name,
          beautyName: beauty.label,
          width: capturedWidth,
          height: capturedHeight,
          source: 'camera'
        });
        await refreshGalleryShortcut();
        if (global.CSLCapacitor && global.CSLCapacitor.isNativeAndroid()) {
          if (!saved.nativeResult || !saved.nativeResult.nativeSaved) {
            if (global.SCSFirebase && global.SCSFirebase.getUser() && global.SCSFirebase.getWorkshopLiveSync()) {
              try {
                await global.SCSFirebase.shareSelectedPhoto((saved && saved.photo) || { id: (saved && saved.id) || ('photo-' + Date.now()), dataUrl: capturedDataUrl, filterName: preset.name, beautyName: beauty.label, width: capturedWidth, height: capturedHeight });
              } catch (_) {}
            }
            const errDetail = (saved.nativeResult && saved.nativeResult.error) || 'MediaStore save failed.';
            global.CSLUtils.showToast('Saved locally, but Android Gallery save failed: ' + errDetail, 'error');
            return;
          }
          let syncNote = '';
          if (global.SCSFirebase && global.SCSFirebase.getUser() && global.SCSFirebase.getWorkshopLiveSync()) {
            try {
              await global.SCSFirebase.shareSelectedPhoto((saved && saved.photo) || { id: (saved && saved.id) || ('photo-' + Date.now()), dataUrl: capturedDataUrl, filterName: preset.name, beautyName: beauty.label, width: capturedWidth, height: capturedHeight });
              syncNote = ' & Workshop Lab!';
            } catch (syncErr) {
              global.CSLUtils.showToast('Saved to Android Gallery, but Workshop Sync failed: ' + (syncErr && syncErr.message ? syncErr.message : 'Check internet'), 'warning');
              els.previewOverlay.classList.remove('open');
              capturedDataUrl = '';
              return;
            }
          }
          els.previewOverlay.classList.remove('open');
          capturedDataUrl = '';
          global.CSLUtils.showToast('Saved to Android Gallery & App Gallery' + syncNote, 'success');
          return;
        }
        let syncNote = '';
        if (global.SCSFirebase && global.SCSFirebase.getUser() && global.SCSFirebase.getWorkshopLiveSync()) {
          try {
            await global.SCSFirebase.shareSelectedPhoto((saved && saved.photo) || { id: (saved && saved.id) || ('photo-' + Date.now()), dataUrl: capturedDataUrl, filterName: preset.name, beautyName: beauty.label, width: capturedWidth, height: capturedHeight });
            syncNote = ' & synced to Workshop Lab!';
          } catch (syncErr) {
            global.CSLUtils.showToast('Saved to Gallery, but Workshop Sync failed: ' + (syncErr && syncErr.message ? syncErr.message : 'Check internet'), 'warning');
            els.previewOverlay.classList.remove('open');
            capturedDataUrl = '';
            return;
          }
        }
        els.previewOverlay.classList.remove('open');
        capturedDataUrl = '';
        global.CSLUtils.showToast('Saved photograph to App Gallery' + syncNote, 'success');
      } catch (err) {
        global.CSLUtils.showToast('Could not save photo: ' + err.message, 'error');
      }
    });

    // Settings Sheet
    document.getElementById('btnOpenSettings').addEventListener('click', () => els.settingsBackdrop.classList.add('open'));
    document.getElementById('btnCloseSettings').addEventListener('click', () => els.settingsBackdrop.classList.remove('open'));
    els.settingsBackdrop.addEventListener('click', (e) => {
      if (e.target === els.settingsBackdrop) els.settingsBackdrop.classList.remove('open');
    });

    document.getElementById('chkMirrorFront').addEventListener('change', (e) => {
      mirrorFront = e.target.checked;
      global.SCSStorage.saveSettings({ mirrorFront });
      applyVideoTransform();
    });

    document.getElementById('chkGridLines').addEventListener('change', (e) => {
      els.gridOverlay.classList.toggle('visible', e.target.checked);
      global.SCSStorage.saveSettings({ showGrid: e.target.checked });
    });

    // First-use onboarding
    document.getElementById('btnStartCameraApp').addEventListener('click', () => {
      global.SCSStorage.saveSettings({
        onboarded: true,
        privacyNoticeAcceptedAt: new Date().toISOString()
      });
      els.onboardingModal.classList.remove('open');
      startCamera();
    });

    // Capacitor Android Hardware Back Button
    global.CSLCapacitor.registerBackButton(() => {
      if (els.previewOverlay.classList.contains('open')) {
        els.previewOverlay.classList.remove('open');
        capturedDataUrl = '';
        return true;
      }
      if (els.settingsBackdrop.classList.contains('open')) {
        els.settingsBackdrop.classList.remove('open');
        return true;
      }
      return false;
    });


    // Cloud Lab Sync & Workshop Live Sync
    const btnFbIn = document.getElementById('btnFbSignIn');
    const btnFbReg = document.getElementById('btnFbRegister');
    const btnFbOut = document.getElementById('btnFbSignOut');
    const chkConsent = document.getElementById('chkCloudConsent');
    const chkWorkshop = document.getElementById('chkWorkshopLiveSync');
    const badgeBtn = document.getElementById('workshopSyncBadge');

    if (btnFbIn) btnFbIn.addEventListener('click', () => handleCloudAuth(false));
    if (btnFbReg) btnFbReg.addEventListener('click', () => handleCloudAuth(true));
    if (btnFbOut) btnFbOut.addEventListener('click', async () => {
      if (global.SCSFirebase) await global.SCSFirebase.signOutStudent();
      syncCloudUI();
      showCloudMsg('Signed out.', false);
      global.CSLUtils.showToast('Signed out of Cloud Sync.', 'info');
    });
    if (chkConsent) chkConsent.addEventListener('change', (e) => {
      if (global.SCSFirebase) global.SCSFirebase.setConsent(e.target.checked);
      syncCloudUI();
      showCloudMsg(e.target.checked ? 'Consent enabled.' : 'Consent disabled.', false);
    });
    if (chkWorkshop) chkWorkshop.addEventListener('change', (e) => {
      if (!global.SCSFirebase) return;
      if (e.target.checked && !global.SCSFirebase.getConsent()) {
        e.target.checked = false;
        showCloudMsg('Tick the Consent checkbox above first.', true);
        return;
      }
      global.SCSFirebase.setWorkshopLiveSync(e.target.checked);
      syncCloudUI();
      showCloudMsg(e.target.checked ? 'Workshop Live Sync ON — saved selfies will sync live!' : 'Workshop Live Sync OFF.', false);
    });
    if (badgeBtn) badgeBtn.addEventListener('click', () => {
      if (els.settingsBackdrop) els.settingsBackdrop.classList.add('open');
    });
    global.addEventListener('scs-auth-changed', syncCloudUI);

    window.addEventListener('beforeunload', stopCameraTracks);
  }

  function init() {
    cache();
    const settings = global.SCSStorage.getSettings();
    mirrorFront = settings.mirrorFront !== false;
    document.getElementById('chkMirrorFront').checked = mirrorFront;
    document.getElementById('chkGridLines').checked = Boolean(settings.showGrid);
    els.gridOverlay.classList.toggle('visible', Boolean(settings.showGrid));

    renderFilterCategories();
    renderFilterCarousel();
    bindEvents();
    refreshGalleryShortcut();
    syncCloudUI();

    if (!settings.onboarded) {
      els.onboardingModal.classList.add('open');
    } else {
      startCamera();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
