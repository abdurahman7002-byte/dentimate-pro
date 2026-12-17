/* =========================================================
   HOME PAGE CARDS - show or hide a card from the card itself.
   Owner request, 17 Dec 2026: a small show/hide button next to
   each of the three home-page sections, not a panel in settings.

   The rule that must hold: a hidden card is never a dead end.
   Hiding it leaves a slim bar in its place with its own name and
   a "show" button, so all three can be hidden and all three can
   still be brought back without opening settings.

   The choice is kept per browser and per person, in the same
   localStorage way the theme and language already are, so it
   survives a restart and cannot break a page while the network
   is slow. Everything defaults to visible.
   ========================================================= */

window.HomeCards = (function () {

    var CARDS = {
        appointmentRequests: {
            label: "طلبات حجز المواعيد / Appointment requests",
            ids: ["cardAppointmentRequests", "dividerAppointmentRequests"]
        },
        labDeliveries: {
            label: "تسليمات المعمل / Upcoming lab deliveries",
            ids: ["cardLabDeliveries", "dividerLabDeliveries"]
        },
        upcomingAppointments: {
            label: "المواعيد القادمة / Upcoming appointments",
            ids: ["appointmentssContainer"]
        }
    };

    function storageKey() {
        var uid = null;
        try {
            uid = window.__dentixPrefUid || localStorage.getItem("dentix_pref_uid") || null;
        } catch (e) { uid = null; }
        return "dentix_home_cards" + (uid ? ":" + uid : "");
    }

    function read() {
        var out = {};
        for (var k in CARDS) out[k] = true;
        try {
            var raw = JSON.parse(localStorage.getItem(storageKey()) || "null");
            if (raw && typeof raw === "object") {
                for (var k2 in CARDS) {
                    if (raw[k2] === true || raw[k2] === false) out[k2] = raw[k2];
                }
            }
        } catch (e) { /* storage blocked: everything stays visible */ }
        return out;
    }

    function write(state) {
        try { localStorage.setItem(storageKey(), JSON.stringify(state)); } catch (e) { }
    }

    /* the small button that lives in the card header */
    function makeToggle(card, hidden) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "hc-toggle";
        b.setAttribute("data-hc-toggle", card);
        b.style.cssText = "margin-inline-start:10px;cursor:pointer;border:1px solid rgba(148,163,184,.45);" +
            "background:transparent;color:inherit;border-radius:999px;padding:3px 10px;font-size:12px;" +
            "line-height:1.6;opacity:.75;white-space:nowrap";
        b.textContent = hidden ? "إظهار / Show" : "إخفاء / Hide";
        b.addEventListener("click", function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            set(card, hidden);
        });
        return b;
    }

    /* the slim bar that stands in for a hidden card, with its way back */
    function makeBar(card) {
        var bar = document.createElement("div");
        bar.className = "hc-bar";
        bar.id = "hcbar-" + card;
        bar.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:12px;" +
            "padding:8px 14px;margin:6px 0;border:1px dashed rgba(148,163,184,.5);border-radius:10px;" +
            "font-size:13px;opacity:.8";
        var name = document.createElement("span");
        name.textContent = CARDS[card].label;
        var show = document.createElement("button");
        show.type = "button";
        show.textContent = "إظهار / Show";
        show.style.cssText = "cursor:pointer;border:1px solid rgba(13,148,136,.5);background:transparent;" +
            "color:inherit;border-radius:999px;padding:3px 12px;font-size:12px;white-space:nowrap";
        show.addEventListener("click", function (ev) {
            ev.preventDefault();
            set(card, true);
        });
        bar.appendChild(name);
        bar.appendChild(show);
        return bar;
    }

    function firstElement(card) {
        var ids = CARDS[card].ids;
        for (var i = 0; i < ids.length; i++) {
            var el = document.getElementById(ids[i]);
            if (el) return el;
        }
        return null;
    }

    function apply() {
        var state = read();
        for (var card in CARDS) {
            var el = firstElement(card);
            if (!el) continue;

            var ids = CARDS[card].ids;
            for (var i = 0; i < ids.length; i++) {
                var node = document.getElementById(ids[i]);
                if (node) node.style.display = state[card] ? "" : "none";
            }

            var bar = document.getElementById("hcbar-" + card);
            if (!state[card]) {
                if (!bar) {
                    bar = makeBar(card);
                    el.parentNode.insertBefore(bar, el);
                }
                bar.style.display = "flex";
            } else if (bar) {
                bar.style.display = "none";
            }

            /* the button in the card header: exactly one per card */
            var existing = el.querySelector('[data-hc-toggle="' + card + '"]');
            if (existing) existing.parentNode.removeChild(existing);
            var header = el.querySelector("h2, .section-title, .card-header") || el;
            header.appendChild(makeToggle(card, !state[card]));
        }
    }

    function set(card, visible) {
        if (!(card in CARDS)) return read();
        var state = read();
        state[card] = !!visible;
        write(state);
        apply();
        return state;
    }

    function reset() {
        var state = {};
        for (var k in CARDS) state[k] = true;
        write(state);
        apply();
        return read();
    }

    function start() {
        apply();
        window.addEventListener("load", apply);
        setTimeout(apply, 1200);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start);
    } else {
        start();
    }

    return { read: read, apply: apply, set: set, reset: reset };
})();
