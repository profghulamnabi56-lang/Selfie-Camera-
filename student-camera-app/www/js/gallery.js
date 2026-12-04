/* Offline Local Photo Gallery — Student Selfie Camera App */
(function () {
  const { escHtml, formatBytes, formatDateTime, showToast, confirmDialog } = window.CSLUtils;
  const SCSStorage = window.SCSStorage;
  const Bridge = window.CSLCapacitor;

  const grid = document.getElementById('galGrid');
  const emptyBox = document.getElementById('galEmpty');
  const subtitle = document.getElementById('galSubtitle');
  const viewer = document.getElementById('viewerModal');
  const vwImg = document.getElementById('vwImg');
  const vwTitle = document.getElementById('vwTitle');
  const vwMeta = document.getElementById('vwMeta');
  const btnVwEdit = document.getElementById('btnVwEdit');

  let photos = [];
  let activePhoto = null;

  async function loadPhotos() {
    photos = await SCSStorage.getPhotos();
    const totalBytes = photos.reduce((acc, p) => acc + (p.byteSize || 0), 0);
    subtitle.textContent = photos.length
      ? `${photos.length} photo${photos.length === 1 ? '' : 's'} (${formatBytes(totalBytes)}) • Offline device storage`
      : 'Saved locally on this device';

    if (!photos.length) {
      grid.innerHTML = '';
      emptyBox.style.display = 'block';
      return;
    }

    emptyBox.style.display = 'none';
    grid.innerHTML = photos.map((p) => `
      <button type="button" class="gal-tile" data-id="${escHtml(p.id)}">
        <img src="${escHtml(p.dataUrl)}" alt="Saved photo" loading="lazy">
        <div class="gal-tile-meta">
          <div style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(p.filterName || 'Original')}</div>
          <div style="opacity:0.8;">${escHtml(formatDateTime(p.createdAt))}</div>
        </div>
      </button>
    `).join('');

    grid.querySelectorAll('.gal-tile').forEach((tile) => {
      tile.addEventListener('click', () => {
        const photo = photos.find((x) => x.id === tile.dataset.id);
        if (photo) openViewer(photo);
      });
    });
  }

  function openViewer(photo) {
    activePhoto = photo;
    vwImg.src = photo.dataUrl;
    vwTitle.textContent = `${photo.filterName || 'Original'}${photo.beautyName && photo.beautyName !== 'Off' ? ' • ' + photo.beautyName : ''}`;
    vwMeta.textContent = `${photo.width || '?'}x${photo.height || '?'} • ${formatBytes(photo.byteSize || 0)} • ${formatDateTime(photo.createdAt)}`;
    btnVwEdit.href = `editor.html?id=${encodeURIComponent(photo.id)}`;
    const shareBtn = document.getElementById('btnVwShareLab');
    if (shareBtn) {
      const fb = window.SCSFirebase;
      const canShare = Boolean(fb && fb.getUser() && fb.getConsent());
      shareBtn.style.display = canShare ? 'inline-flex' : 'none';
    }
    viewer.classList.add('open');
    viewer.setAttribute('aria-hidden', 'false');
  }

  function closeViewer() {
    viewer.classList.remove('open');
    viewer.setAttribute('aria-hidden', 'true');
    activePhoto = null;
  }

  document.getElementById('btnCloseViewer').addEventListener('click', closeViewer);

  document.getElementById('btnVwDownload').addEventListener('click', async () => {
    if (!activePhoto) return;
    const fileName = `selfie-${activePhoto.id}.jpg`;
    if (Bridge && Bridge.isNativeAndroid()) {
      const res = await Bridge.saveToNativeAndroidGallery(activePhoto.dataUrl, `selfie-${activePhoto.id}`);
      if (res && res.nativeSaved) {
        showToast('Saved copy to Android Gallery.', 'success');
      } else {
        showToast('Android Gallery save failed: ' + ((res && res.error) || 'MediaStore error'), 'error');
      }
      return;
    }
    const link = document.createElement('a');
    link.href = activePhoto.dataUrl;
    link.download = fileName;
    link.click();
    showToast('Photo downloaded to your device.', 'success');
  });

  document.getElementById('btnVwDelete').addEventListener('click', async () => {
    if (!activePhoto) return;
    const ok = await confirmDialog({
      title: 'Delete Photo?',
      message: 'This will permanently remove this photo from your local app gallery.',
      confirmText: 'Delete',
      danger: true
    });
    if (!ok) return;
    await SCSStorage.deletePhoto(activePhoto.id);
    closeViewer();
    showToast('Photo deleted.', 'info');
  
  const shareBtn = document.getElementById('btnVwShareLab');
  if (shareBtn) {
    shareBtn.addEventListener('click', async () => {
      if (!activePhoto || !window.SCSFirebase) return;
      shareBtn.disabled = true;
      shareBtn.textContent = 'Sharing...';
      try {
        await window.SCSFirebase.shareSelectedPhoto(activePhoto);
        showToast('Selected photo shared to Cyber Shield Lab!', 'success');
      } catch (err) {
        showToast('Share failed: ' + (err && err.message ? err.message : 'Check internet/rules'), 'error');
      } finally {
        shareBtn.disabled = false;
        shareBtn.textContent = 'Share to Lab (Consent)';
      }
    });
  }

  loadPhotos();
  });

  if (Bridge) {
    Bridge.registerBackButton(() => {
      if (viewer.classList.contains('open')) {
        closeViewer();
        return;
      }
      window.location.href = 'index.html';
    });
  }


  const shareBtn = document.getElementById('btnVwShareLab');
  if (shareBtn) {
    shareBtn.addEventListener('click', async () => {
      if (!activePhoto || !window.SCSFirebase) return;
      shareBtn.disabled = true;
      shareBtn.textContent = 'Sharing...';
      try {
        await window.SCSFirebase.shareSelectedPhoto(activePhoto);
        showToast('Selected photo shared to Cyber Shield Lab!', 'success');
      } catch (err) {
        showToast('Share failed: ' + (err && err.message ? err.message : 'Check internet/rules'), 'error');
      } finally {
        shareBtn.disabled = false;
        shareBtn.textContent = 'Share to Lab (Consent)';
      }
    });
  }

  loadPhotos();
})();
