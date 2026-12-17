/* =========================================================
   HOME PAGE CARDS - keeps the three "show" bars at the same level.

   js/home-cards.js puts the bar just before the card it belongs to. On this
   page two of the three cards sit inside the .dashboard-card wrapper, so their
   bars landed inside that box while the first one sat outside it, and the three
   did not read as siblings. This lifts any bar that ended up inside the wrapper
   up to the wrapper's own level, so all three are full-width rows in one column,
   and hides the wrapper when both of the cards inside it are hidden, so no empty
   box is left behind.

   Nothing about the choice or the hiding changes here; this only moves the bar
   that home-cards.js already created.
   ========================================================= */

(function () {

    var MANAGED = ["cardAppointmentRequests", "cardLabDeliveries", "appointmentssContainer"];

    /* the wrappers that hold one of the three cards, so they can be re-checked
       even when they no longer contain a bar */
    function tagWrappers() {
        for (var i = 0; i < MANAGED.length; i++) {
            var el = document.getElementById(MANAGED[i]);
            if (!el) continue;
            var node = el.parentNode;
            while (node && node !== document.body) {
                if (node.classList && node.classList.contains("dashboard-card")) node.setAttribute("data-hc-wrap", "1");
                node = node.parentNode;
            }
        }
    }

    function lift() {
        tagWrappers();
        var wrappers = document.querySelectorAll(".dashboard-card[data-hc-wrap]");
        for (var w = 0; w < wrappers.length; w++) {
            var wrap = wrappers[w];
            var inner = wrap.querySelectorAll(".hc-bar");
            for (var i = 0; i < inner.length; i++) wrap.parentNode.insertBefore(inner[i], wrap);
            /* in the React+Laravel body the card id sits on the wrapper itself;
               its display belongs to home-cards.js, so leave it alone */
            if (MANAGED.indexOf(wrap.id) >= 0) continue;
            /* the inline display is the state home-cards.js sets on the cards */
            var cards = wrap.querySelectorAll(".card");
            var anyVisible = false;
            for (var c = 0; c < cards.length; c++) {
                if (cards[c].style.display !== "none") { anyVisible = true; break; }
            }
            wrap.style.display = anyVisible ? "" : "none";
        }
        /* anything still sitting inside a wrapper for another reason */
        var bars = document.querySelectorAll(".hc-bar");
        for (var b = 0; b < bars.length; b++) {
            var parent = bars[b].parentNode;
            if (parent && parent.classList && parent.classList.contains("dashboard-card")) {
                parent.parentNode.insertBefore(bars[b], parent);
            }
        }
    }

    function wrap(name) {
        var original = window.HomeCards && window.HomeCards[name];
        if (typeof original !== "function") return;
        window.HomeCards[name] = function () {
            var out = original.apply(this, arguments);
            lift();
            return out;
        };
    }

    function start() {
        if (!window.HomeCards) return;
        wrap("apply");
        wrap("set");
        wrap("reset");
        lift();
        /* home-cards.js applies again on load and once shortly after */
        window.addEventListener("load", function () { setTimeout(lift, 80); });
        setTimeout(lift, 500);
        setTimeout(lift, 1500);
        /* home-cards.js keeps its own reference to set(), so a click on a
           toggle or a bar never passes through the wrappers above. Watch the
           clicks themselves and lift on the next tick. */
        document.addEventListener("click", function () { setTimeout(lift, 0); }, true);
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();

    window.HomeCardBars = { lift: lift };
})();
