/* =========================================================
   HOME PAGE CARDS - which cards the home page shows.
   Owner request, 17 Dec 2026: appointment requests, lab
   deliveries and upcoming appointments can each be hidden,
   the choice survives a restart, everything defaults to
   visible so nobody's home page changes unless they ask.

   The choice is kept per browser and per person, in the same
   way the theme and language already are (localStorage), so it
   does not need a database round trip and cannot break a page
   while the network is slow.
   ========================================================= */

window.HomeCards = (function () {

    var DEFAULTS = {
        appointmentRequests: true,
        labDeliveries: true,
        upcomingAppointments: true
    };

    /* element ids per card, in the order they must be hidden */
    var TARGETS = {
        appointmentRequests: ["cardAppointmentRequests", "dividerAppointmentRequests"],
        labDeliveries: ["cardLabDeliveries", "dividerLabDeliveries"],
        upcomingAppointments: ["appointmentssContainer"]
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
        for (var k in DEFAULTS) out[k] = DEFAULTS[k];
        try {
            var raw = JSON.parse(localStorage.getItem(storageKey()) || "null");
            if (raw && typeof raw === "object") {
                for (var k2 in DEFAULTS) {
                    if (raw[k2] === true || raw[k2] === false) out[k2] = raw[k2];
                }
            }
        } catch (e) { /* storage blocked: everything stays visible */ }
        return out;
    }

    function write(state) {
        try { localStorage.setItem(storageKey(), JSON.stringify(state)); } catch (e) { }
    }

    function apply() {
        var state = read();
        for (var card in TARGETS) {
            var ids = TARGETS[card];
            for (var i = 0; i < ids.length; i++) {
                var el = document.getElementById(ids[i]);
                if (!el) continue;
                el.style.display = state[card] ? "" : "none";
            }
        }
    }

    function set(card, visible) {
        if (!(card in DEFAULTS)) return read();
        var state = read();
        state[card] = !!visible;
        write(state);
        apply();
        return state;
    }

    function reset() {
        write(DEFAULTS);
        apply();
        return read();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", apply);
    } else {
        apply();
    }
    /* the person's id can arrive a moment after the page loads */
    window.addEventListener("load", apply);
    setTimeout(apply, 1200);

    return { read: read, apply: apply, set: set, reset: reset };
})();
