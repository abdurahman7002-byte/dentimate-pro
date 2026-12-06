/* =========================================================
   DENTIX PRO — ADD SERVICE AS A MODAL
   The inline "Add Service" form inside the visit details modal
   becomes a popup, opened from a button that sits above the
   table of services recorded for the visit.

   The form itself (fields, ids, dental chart, save button) is
   moved into the popup unchanged, so the page's own
   savePatienttService() / editPatienttService() keep working.
   ========================================================= */

(function () {
    'use strict';

    var TRIGGER_ID = 'addServiceModalTrigger';
    var OVERLAY_ID = 'addServiceModal';

    /* ---------------------------------------------------------
       STYLES (same look as the app's other add-* modals)
    --------------------------------------------------------- */

    function injectCss() {

        if (document.getElementById('serviceModalCss')) return;

        var style = document.createElement('style');
        style.id = 'serviceModalCss';

        style.textContent =

            '.svc-modal-trigger{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;min-height:56px;margin:0 0 18px;padding:12px 18px;border:0;border-radius:16px;cursor:pointer;font:inherit;font-size:16px;font-weight:800;color:#fff;background:linear-gradient(135deg,#2563eb,#06b6d4);box-shadow:0 10px 24px rgba(6,182,212,.28);transition:transform .15s ease,box-shadow .15s ease}' +
            '.svc-modal-trigger:hover{transform:translateY(-1px);box-shadow:0 14px 30px rgba(6,182,212,.35)}' +
            '.svc-modal-trigger:active{transform:scale(.995)}' +

            '.svc-modal-overlay{position:fixed;inset:0;z-index:1000000;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(2,6,23,.7);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}' +
            '.svc-modal-overlay.open{display:flex}' +

            '.svc-modal-dialog{position:relative;display:flex;flex-direction:column;width:min(820px,100%);max-height:calc(100dvh - 32px);border-radius:22px;overflow:hidden;background:linear-gradient(145deg,#0a0a12,#11111a);color:#e2e8f0;border:1px solid rgba(148,163,184,.25);box-shadow:0 30px 80px rgba(0,0,0,.55)}' +
            '[data-theme="light"] .svc-modal-dialog{background:linear-gradient(145deg,#f8fafc,#f1f5f9);color:#0f172a;border-color:rgba(15,23,42,.12)}' +

            '.svc-modal-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 18px;border-bottom:1px solid rgba(148,163,184,.2);font-size:18px;font-weight:800}' +
            '.svc-modal-head span{display:flex;align-items:center;gap:10px}' +
            '.svc-modal-head > span > i{color:#8b5cf6;font-size:18px}' +
            '.svc-modal-close{flex:0 0 auto;width:44px;height:44px;border-radius:50%;border:1px solid rgba(148,163,184,.3);background:rgba(148,163,184,.12);color:inherit;font-size:18px;cursor:pointer}' +

            '.svc-modal-body{padding:16px 18px calc(18px + env(safe-area-inset-bottom,0px));overflow-y:auto;-webkit-overflow-scrolling:touch}' +
            '.svc-modal-body .service-form{margin:0;padding:0;background:none;border:0;box-shadow:none;gap:18px}' +
            '.svc-modal-body .service-field input,.svc-modal-body .service-field select{font-size:16px}' +
            '.svc-modal-body .service-form-actions{margin-top:4px}' +

            '@media (max-width:600px){' +
            '.svc-modal-overlay{align-items:flex-end;padding:0}' +
            '.svc-modal-dialog{width:100%;max-height:92dvh;border-radius:22px 22px 0 0}' +
            '.svc-modal-trigger{min-height:52px;font-size:15px}' +
            '.svc-modal-body{padding:14px 14px calc(16px + env(safe-area-inset-bottom,0px))}' +
            '}';

        document.head.appendChild(style);
    }

    /* ---------------------------------------------------------
       SETUP
    --------------------------------------------------------- */

    function setup() {

        var details = document.getElementById('addServiceDetails');
        var form = details ? details.querySelector('.service-form') : null;

        if (!details || !form) return false;
        if (details.getAttribute('data-modalized') === '1') return true;

        /* ---------- overlay ---------- */

        var overlay = document.createElement('div');
        overlay.id = OVERLAY_ID;
        overlay.className = 'svc-modal-overlay';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');

        var dialog = document.createElement('div');
        dialog.className = 'svc-modal-dialog';

        /* ---------- header ---------- */

        var head = document.createElement('div');
        head.className = 'svc-modal-head';
        head.innerHTML =
            '<span><i class="fa-solid fa-screwdriver-wrench"></i>' +
            '<span data-i18n="add_service">إضافة خدمة</span></span>';

        var closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'svc-modal-close';
        closeBtn.setAttribute('aria-label', 'إغلاق');
        closeBtn.innerHTML = '<i class="fa-solid fa-xmark"></i>';

        head.appendChild(closeBtn);

        /* ---------- body (the real form moves in here) ---------- */

        var body = document.createElement('div');
        body.className = 'svc-modal-body';
        body.appendChild(form);

        dialog.appendChild(head);
        dialog.appendChild(body);
        overlay.appendChild(dialog);
        document.body.appendChild(overlay);

        /* ---------- hide the old inline block, add the button ---------- */

        details.setAttribute('data-modalized', '1');
        details.style.display = 'none';

        var trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.id = TRIGGER_ID;
        trigger.className = 'svc-modal-trigger';
        trigger.innerHTML =
            '<i class="fa-solid fa-plus"></i>' +
            '<span data-i18n="add_service">إضافة خدمة</span>';

        details.parentNode.insertBefore(trigger, details);

        /* ---------- open / close ---------- */

        function open() {
            overlay.classList.add('open');
            document.body.style.overflow = 'hidden';
            setTimeout(function () {
                var f = document.getElementById('serviceName');
                if (f) f.focus();
            }, 60);
        }

        function close() {
            overlay.classList.remove('open');
            document.body.style.overflow = '';
        }

        function isOpen() {
            return overlay.classList.contains('open');
        }

        trigger.addEventListener('click', open);
        closeBtn.addEventListener('click', close);

        overlay.addEventListener('mousedown', function (e) {
            if (e.target === overlay) close();
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && isOpen()) close();
        });

        window.openAddServiceModal = open;
        window.closeAddServiceModal = close;

        /* ---------- keep the page's own functions in charge ---------- */

        /* Save: the page clears the form only when the save went through,
           so a cleared service name means success -> close the popup. */
        var origSave = window.savePatienttService;

        if (typeof origSave === 'function') {
            window.savePatienttService = async function () {
                var nameEl = document.getElementById('serviceName');
                var hadValue = !!(nameEl && nameEl.value);

                var result = await origSave.apply(this, arguments);

                if (hadValue && nameEl && !nameEl.value) close();

                return result;
            };
        }

        /* Edit: the form lives in the popup now, so open it first. */
        var origEdit = window.editPatienttService;

        if (typeof origEdit === 'function') {
            window.editPatienttService = async function () {
                if (typeof window.cancelServiceEdit === 'function' && window.editingServiceId) {
                    window.cancelServiceEdit();
                }
                open();
                return await origEdit.apply(this, arguments);
            };
        }

        /* Cancel edit: reset happened, close the popup. */
        var origCancel = window.cancelServiceEdit;

        if (typeof origCancel === 'function') {
            window.cancelServiceEdit = function () {
                var result = origCancel.apply(this, arguments);
                close();
                return result;
            };
        }

        /* Closing the visit details closes the popup too. */
        var origCloseVisit = window.closeVisitDetails;

        if (typeof origCloseVisit === 'function') {
            window.closeVisitDetails = function () {
                close();
                return origCloseVisit.apply(this, arguments);
            };
        }

        return true;
    }

    /* ---------------------------------------------------------
       RUN
    --------------------------------------------------------- */

    function run() {
        injectCss();

        if (setup()) return;

        /* the visit modal may still be parsing; try again shortly */
        var tries = 0;
        var timer = setInterval(function () {
            tries += 1;
            if (setup() || tries > 20) clearInterval(timer);
        }, 250);
    }

    if (document.readyState === 'complete') {
        run();
    } else {
        window.addEventListener('load', run);
    }

})();
