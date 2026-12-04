/* Offline Photo Editor — Student Selfie Camera App */
(function () {
  const { showToast, escHtml } = window.CSLUtils;
  const { CATEGORIES, LIST: FILTERS } = window.CSLFilters;
  const SCSStorage = window.SCSStorage;
  const Bridge = window.CSLCapacitor;

  const edCanvas = document.getElementById('edCanvas');
  const edCtx = edCanvas.getContext('2d', { willReadFrequently: true });
  const beforeCanvas = document.getElementById('edBeforeCanvas');
  const beforeCtx = beforeCanvas.getContext('2d');
  const edStack = document.getElementById('edStack');
  const edEmpty = document.getElementById('edEmpty');
  const edDivider = document.getElementById('edDivider');

  let sourceImg = null;
  let activeCategory = CATEGORIES.filter(c => c !== 'All')[0];
  let activeFilterId = 'original';
  const state = {
    brightness: 100, contrast: 100, saturation: 100, warmth: 0, sharpness: 0, blur: 0,
    rotation: 0, flipH: false, crop: 'full'
  };

  function getActiveFilter() {
    return FILTERS.find((f) => f.id === activeFilterId) || { id: 'original', name: 'Original', css: '', tint: null, blend: 'source-over', vignette: 0, sharpen: 0 };
  }

  function applySharpen(ctx, w, h, amount) {
    if (amount <= 0) return;
    const imgData = ctx.getImageData(0, 0, w, h);
    const src = imgData.data;
    const out = new Uint8ClampedArray(src.length);
    const k = (amount / 100) * 1.4;
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = (y * w + x) * 4;
        for (let c = 0; c < 3; c++) {
          const center = src[idx + c];
          const avg = (src[idx - 4 + c] + src[idx + 4 + c] + src[idx - w * 4 + c] + src[idx + w * 4 + c]) * 0.25;
          out[idx + c] = Math.min(255, Math.max(0, center + (center - avg) * k));
        }
        out[idx + 3] = src[idx + 3];
      }
    }
    imgData.data.set(out);
    ctx.putImageData(imgData, 0, 0);
  }

  function render() {
    if (!sourceImg) return;
    const maxDim = 1080;
    const scale = Math.min(1, maxDim / Math.max(sourceImg.width, sourceImg.height));
    let rawW = Math.round(sourceImg.width * scale);
    let rawH = Math.round(sourceImg.height * scale);
    const rotated = (state.rotation % 180) !== 0;
    let w = rotated ? rawH : rawW;
    let h = rotated ? rawW : rawH;

    let sx = 0, sy = 0, sw = sourceImg.width, sh = sourceImg.height;
    if (state.crop !== 'full') {
      const [rw, rh] = state.crop.split(':').map(Number);
      const targetRatio = rw / rh;
      const curRatio = sourceImg.width / sourceImg.height;
      if (curRatio > targetRatio) {
        sw = Math.round(sourceImg.height * targetRatio);
        sx = Math.round((sourceImg.width - sw) / 2);
      } else {
        sh = Math.round(sourceImg.width / targetRatio);
        sy = Math.round((sourceImg.height - sh) / 2);
      }
      rawW = Math.round(sw * scale);
      rawH = Math.round(sh * scale);
      w = rotated ? rawH : rawW;
      h = rotated ? rawW : rawH;
    }

    edCanvas.width = w; edCanvas.height = h;
    beforeCanvas.width = w; beforeCanvas.height = h;

    // Render Before reference
    beforeCtx.save();
    beforeCtx.translate(w / 2, h / 2);
    beforeCtx.rotate((state.rotation * Math.PI) / 180);
    if (state.flipH) beforeCtx.scale(-1, 1);
    beforeCtx.drawImage(sourceImg, sx, sy, sw, sh, -rawW / 2, -rawH / 2, rawW, rawH);
    beforeCtx.restore();

    // Render Edited canvas
    const f = getActiveFilter();
    const warmCss = state.warmth > 0
      ? `sepia(${(state.warmth / 100).toFixed(2)}) saturate(${(1 + state.warmth / 120).toFixed(2)})`
      : state.warmth < 0 ? `hue-rotate(${Math.round(state.warmth * 0.6)}deg)` : '';

    edCtx.save();
    edCtx.filter = [
      `brightness(${state.brightness}%)`,
      `contrast(${state.contrast}%)`,
      `saturate(${state.saturation}%)`,
      state.blur > 0 ? `blur(${state.blur}px)` : '',
      warmCss,
      f.css || ''
    ].filter(Boolean).join(' ') || 'none';
    edCtx.translate(w / 2, h / 2);
    edCtx.rotate((state.rotation * Math.PI) / 180);
    if (state.flipH) edCtx.scale(-1, 1);
    edCtx.drawImage(sourceImg, sx, sy, sw, sh, -rawW / 2, -rawH / 2, rawW, rawH);
    edCtx.restore();

    if (f.tint) {
      edCtx.save();
      edCtx.globalCompositeOperation = f.blend || 'source-over';
      edCtx.fillStyle = f.tint;
      edCtx.fillRect(0, 0, w, h);
      edCtx.restore();
    }
    if (f.vignette) {
      const grad = edCtx.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, Math.max(w, h) * 0.72);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, `rgba(0,0,0,${f.vignette})`);
      edCtx.fillStyle = grad;
      edCtx.fillRect(0, 0, w, h);
    }

    const totalSharp = Math.min(100, state.sharpness + (f.sharpen || 0) * 35);
    if (totalSharp > 0) applySharpen(edCtx, w, h, totalSharp);
    updateCompareClip();
  }

  function updateCompareClip() {
    const chk = document.getElementById('chkCompare');
    const slider = document.getElementById('compareSlider');
    const pct = Number(slider.value);
    edStack.classList.toggle('compare-on', chk.checked);
    slider.disabled = !chk.checked;
    beforeCanvas.style.clipPath = `inset(0 ${100 - pct}% 0 0)`;
    edDivider.style.left = `${pct}%`;
  }

  function loadImageSrc(src) {
    const img = new Image();
    img.onload = () => {
      sourceImg = img;
      edEmpty.style.display = 'none';
      edStack.style.display = 'inline-flex';
      render();
    };
    img.src = src;
  }

  function bindRange(id, key, labelId, suffix) {
    const el = document.getElementById(id);
    const lbl = document.getElementById(labelId);
    el.addEventListener('input', () => {
      state[key] = Number(el.value);
      lbl.textContent = `${el.value}${suffix}`;
      render();
    });
  }
  bindRange('rngBrightness', 'brightness', 'valBrightness', '%');
  bindRange('rngContrast', 'contrast', 'valContrast', '%');
  bindRange('rngSaturation', 'saturation', 'valSaturation', '%');
  bindRange('rngWarmth', 'warmth', 'valWarmth', '');
  bindRange('rngSharpness', 'sharpness', 'valSharpness', '%');
  bindRange('rngBlur', 'blur', 'valBlur', ' px');

  document.querySelectorAll('.ed-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.ed-tab').forEach((t) => t.classList.toggle('active', t === tab));
      document.querySelectorAll('.ed-pane').forEach((p) => p.classList.toggle('active', p.id === `pane-${tab.dataset.tab}`));
    });
  });

  const catSelect = document.getElementById('edCatSelect');
  catSelect.innerHTML = CATEGORIES.filter(c => c !== 'All').map((c) => `<option value="${escHtml(c)}">${escHtml(c)}</option>`).join('');
  catSelect.addEventListener('change', () => { activeCategory = catSelect.value; renderFilterGrid(); });

  function renderFilterGrid() {
    const grid = document.getElementById('edFilterGrid');
    const items = FILTERS.filter((f) => f.category === activeCategory);
    grid.innerHTML = items.map((f) => `
      <button type="button" class="ed-filter-btn ${activeFilterId === f.id ? 'active' : ''}" data-fid="${escHtml(f.id)}">
        <span class="ed-dot" style="background:${escHtml(f.swatch)};"></span>
        <span>${escHtml(f.name)}</span>
      </button>
    `).join('');
    grid.querySelectorAll('.ed-filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFilterId = btn.dataset.fid;
        renderFilterGrid();
        render();
      });
    });
  }
  renderFilterGrid();

  document.getElementById('btnEdFilterOrig').addEventListener('click', () => {
    activeFilterId = 'original';
    renderFilterGrid();
    render();
  });

  document.getElementById('btnRotL').addEventListener('click', () => { state.rotation = (state.rotation - 90 + 360) % 360; render(); });
  document.getElementById('btnRotR').addEventListener('click', () => { state.rotation = (state.rotation + 90) % 360; render(); });
  document.getElementById('btnFlipH').addEventListener('click', () => { state.flipH = !state.flipH; render(); });
  document.querySelectorAll('.crop-btn').forEach((b) => {
    b.addEventListener('click', () => { state.crop = b.dataset.crop; render(); });
  });

  document.getElementById('chkCompare').addEventListener('change', updateCompareClip);
  document.getElementById('compareSlider').addEventListener('input', updateCompareClip);

  document.getElementById('btnResetEd').addEventListener('click', () => {
    Object.assign(state, { brightness: 100, contrast: 100, saturation: 100, warmth: 0, sharpness: 0, blur: 0, rotation: 0, flipH: false, crop: 'full' });
    activeFilterId = 'original';
    document.getElementById('rngBrightness').value = 100; document.getElementById('valBrightness').textContent = '100%';
    document.getElementById('rngContrast').value = 100; document.getElementById('valContrast').textContent = '100%';
    document.getElementById('rngSaturation').value = 100; document.getElementById('valSaturation').textContent = '100%';
    document.getElementById('rngWarmth').value = 0; document.getElementById('valWarmth').textContent = '0';
    document.getElementById('rngSharpness').value = 0; document.getElementById('valSharpness').textContent = '0%';
    document.getElementById('rngBlur').value = 0; document.getElementById('valBlur').textContent = '0 px';
    renderFilterGrid();
    render();
  });

  document.getElementById('btnDownloadEd').addEventListener('click', () => {
    if (!sourceImg) { showToast('Open a photo first.', 'warning'); return; }
    const a = document.createElement('a');
    a.href = edCanvas.toDataURL('image/jpeg', 0.92);
    a.download = `edited-selfie-${Date.now()}.jpg`;
    a.click();
    showToast('Edited photo exported.', 'success');
  });

  document.getElementById('btnSaveGalleryEd').addEventListener('click', async () => {
    if (!sourceImg) { showToast('Open a photo first.', 'warning'); return; }
    const dataUrl = edCanvas.toDataURL('image/jpeg', 0.92);
    const f = getActiveFilter();
    await SCSStorage.savePhoto({
      dataUrl,
      filterName: `${f.name} (Edited)`,
      beautyName: 'Editor',
      width: edCanvas.width,
      height: edCanvas.height,
      source: 'photo-editor'
    });
    if (Bridge && Bridge.isNativeAndroid()) {
      const res = await Bridge.saveToNativeAndroidGallery(dataUrl, `edited-selfie-${Date.now()}`);
      if (!res || !res.nativeSaved) {
        showToast('Saved locally, but Android Gallery save failed: ' + ((res && res.error) || 'MediaStore error'), 'error');
        return;
      }
      showToast('Saved to Android Gallery & App Gallery!', 'success');
      return;
    }
    showToast('Edited photo saved to App Gallery!', 'success');
  });

  const fileInput = document.getElementById('edFileInput');
  document.getElementById('btnEdOpenFile').addEventListener('click', () => fileInput.click());
  document.getElementById('btnEdEmptyPick').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => loadImageSrc(reader.result);
    reader.readAsDataURL(file);
  });

  if (Bridge) {
    Bridge.registerBackButton(() => { window.location.href = 'index.html'; });
  }

  (async function init() {
    const params = new URLSearchParams(window.location.search);
    const photoId = params.get('id');
    if (photoId) {
      const photos = await SCSStorage.getPhotos();
      const found = photos.find((p) => p.id === photoId);
      if (found) loadImageSrc(found.dataUrl);
    }
  })();
})();
