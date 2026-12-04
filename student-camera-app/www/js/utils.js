/**
 * SHARED UTILITIES — CYBER SHIELD LAB
 * Toasts, confirmation modals, date formatting, HTML escaping, and downloads.
 */
(function (global) {
  'use strict';

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDateTime(iso) {
    try {
      return new Date(iso).toLocaleString(undefined, {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    } catch (_) {
      return iso || '';
    }
  }

  function formatBytes(bytes) {
    if (!bytes || bytes < 1024) return (bytes || 0) + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function ensureToastContainer() {
    let el = document.getElementById('cslToastContainer');
    if (!el) {
      el = document.createElement('div');
      el.id = 'cslToastContainer';
      el.className = 'toast-container';
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    return el;
  }

  function showToast(message, type) {
    const container = ensureToastContainer();
    const t = document.createElement('div');
    t.className = 'toast ' + (type || 'info');
    t.innerHTML =
      '<span>' + escapeHtml(message) + '</span>' +
      '<button type="button" class="btn btn-ghost btn-sm" style="min-height:22px;padding:0 6px;">&times;</button>';
    const remove = () => { if (t.parentNode) t.parentNode.removeChild(t); };
    t.querySelector('button').addEventListener('click', remove);
    container.appendChild(t);
    setTimeout(remove, 3800);
  }

  function confirmDialog(opts) {
    return new Promise((resolve) => {
      let backdrop = document.getElementById('cslConfirmModal');
      if (!backdrop) {
        backdrop = document.createElement('div');
        backdrop.id = 'cslConfirmModal';
        backdrop.className = 'modal-backdrop';
        backdrop.innerHTML =
          '<div class="modal-box">' +
          '<h3 id="cslConfirmTitle" class="modal-title"></h3>' +
          '<div id="cslConfirmBody" class="modal-body"></div>' +
          '<div class="modal-actions">' +
          '<button type="button" id="cslConfirmCancel" class="btn">Cancel</button>' +
          '<button type="button" id="cslConfirmOk" class="btn btn-primary">Confirm</button>' +
          '</div></div>';
        document.body.appendChild(backdrop);
      }

      const titleEl = document.getElementById('cslConfirmTitle');
      const bodyEl = document.getElementById('cslConfirmBody');
      const okBtn = document.getElementById('cslConfirmOk');
      const cancelBtn = document.getElementById('cslConfirmCancel');

      titleEl.textContent = opts.title || 'Confirm';
      if (opts.html) bodyEl.innerHTML = opts.html;
      else bodyEl.textContent = opts.message || 'Proceed with this action?';
      okBtn.textContent = opts.confirmText || 'Confirm';
      okBtn.className = 'btn ' + (opts.danger ? 'btn-danger' : 'btn-primary');

      const finish = (val) => {
        backdrop.classList.remove('open');
        okBtn.removeEventListener('click', onOk);
        cancelBtn.removeEventListener('click', onCancel);
        backdrop.removeEventListener('click', onBg);
        resolve(val);
      };
      const onOk = () => finish(true);
      const onCancel = () => finish(false);
      const onBg = (e) => { if (e.target === backdrop) finish(false); };

      okBtn.addEventListener('click', onOk);
      cancelBtn.addEventListener('click', onCancel);
      backdrop.addEventListener('click', onBg);
      backdrop.classList.add('open');
    });
  }

  function downloadDataUrl(dataUrl, filename) {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    downloadDataUrl(url, filename);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function getDeviceMeta() {
    const ua = navigator.userAgent || '';
    let os = 'Desktop';
    if (/Android/i.test(ua)) os = 'Android';
    else if (/iPhone|iPad/i.test(ua)) os = 'iOS';
    else if (/Windows/i.test(ua)) os = 'Windows';
    else if (/Mac OS X/i.test(ua)) os = 'macOS';
    else if (/Linux/i.test(ua)) os = 'Linux';

    let browser = 'Browser';
    if (/Edg\//i.test(ua)) browser = 'Edge';
    else if (/Chrome\//i.test(ua)) browser = 'Chrome';
    else if (/Firefox\//i.test(ua)) browser = 'Firefox';
    else if (/Safari\//i.test(ua)) browser = 'Safari';

    return {
      os,
      browser,
      screen: `${global.screen ? global.screen.width : 0}x${global.screen ? global.screen.height : 0}`,
      secureContext: Boolean(global.isSecureContext)
    };
  }

  global.CSLUtils = {
    escapeHtml,
    formatDateTime,
    formatBytes,
    showToast,
    confirmDialog,
    downloadDataUrl,
    downloadBlob,
    getDeviceMeta
  };
})(window);
