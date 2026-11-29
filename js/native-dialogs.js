/* Replaces the browser's native alert() with the app's own modal (same look as the confirm modal).
   Also makes sure showConfirm() exists. Non-blocking: messages queue and show one at a time. */
(function () {
  'use strict';
  if (window.__nativeDialogsInit) return; window.__nativeDialogsInit = true;
  if (!document.querySelector('link[href*="notification.css"]')) {
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'css/notification.css'; document.head.appendChild(l);
  }
  var queue = [], showing = false, ov, msgEl, titleEl, okBtn;
  function isAr() { return (document.documentElement.getAttribute('lang') || 'ar').toLowerCase().indexOf('ar') === 0; }
  function build() {
    if (ov) return;
    ov = document.createElement('div'); ov.id = 'dentixAlertModal'; ov.className = 'dcm-overlay'; ov.style.display = 'none';
    ov.setAttribute('role', 'alertdialog'); ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = '<div class="dcm-panel"><div class="dcm-icon-wrap"><i class="fa-solid fa-circle-info"></i></div><h3 class="dcm-title"></h3><p class="dcm-message"></p><div class="dcm-actions"><button type="button" class="dcm-btn dcm-confirm"><i class="fa-solid fa-check"></i><span></span></button></div></div>';
    document.body.appendChild(ov);
    msgEl = ov.querySelector('.dcm-message'); titleEl = ov.querySelector('.dcm-title'); okBtn = ov.querySelector('.dcm-btn');
    ov.querySelector('.dcm-panel').addEventListener('click', function (e) { e.stopPropagation(); });
    okBtn.addEventListener('click', next);
    ov.addEventListener('click', function (e) { if (e.target === ov) next(); });
    document.addEventListener('keydown', function (e) { if (ov.style.display === 'flex' && (e.key === 'Escape' || e.key === 'Enter')) { e.preventDefault(); next(); } });
  }
  function next() {
    if (queue.length) { var m = queue.shift(); msgEl.textContent = m; return; }
    ov.style.display = 'none'; showing = false; document.body.style.overflow = '';
  }
  function show(message) {
    if (!document.body) { return; }
    build();
    var text = message === undefined || message === null ? '' : String(message);
    if (showing) { queue.push(text); return; }
    showing = true; msgEl.textContent = text;
    titleEl.textContent = isAr() ? '\u062a\u0646\u0628\u064a\u0647' : 'Notice';
    okBtn.querySelector('span').textContent = isAr() ? '\u062d\u0633\u0646\u0627\u064b' : 'OK';
    ov.style.display = 'flex'; document.body.style.overflow = 'hidden';
    setTimeout(function () { try { okBtn.focus(); } catch (_) {} }, 30);
  }
  window.alert = show;
  window.dentixAlert = show;
})();
