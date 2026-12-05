/*
 * Stripe's embedded crypto onramp in a Cavos window, for apps whose own domain
 * is not on Stripe's onramp allowlist.
 *
 * Stripe renders the widget only at the top level of an allowlisted domain and
 * refuses to run inside a frame. An app that is not on the list cannot mount it
 * and cannot frame a page that does, so @cavos/kit opens this page in a window
 * of its own and hands it the session.
 *
 * Protocol (window.postMessage, every message tagged source: "cavos-onramp"):
 *   page -> opener  { type: "ready" }                      to "*", carries nothing
 *   opener -> page  { type: "session", clientSecret, publishableKey, theme? }
 *   page -> opener  { type: "loaded" | "status" | "error", ... }  to the opener's origin only
 *
 * The client secret arrives by message, never in the URL, so it stays out of
 * history, logs and referrers. Only the window that opened this one may send
 * it, and only once.
 */
(function () {
  "use strict";

  var SOURCE = "cavos-onramp";
  // The onramp script needs Stripe.js on the page first; both load from Stripe.
  var STRIPE_JS = "https://js.stripe.com/endive/stripe.js";
  var ONRAMP_JS = "https://crypto-js.stripe.com/crypto-onramp-outer.js";
  // The client secret is Stripe's to format: it only has to be one opaque token.
  var CLIENT_SECRET = /^\S+$/;
  var PUBLISHABLE_KEY = /^pk_(test|live)_[A-Za-z0-9]+$/;

  var opener = window.opener;
  var openerOrigin = null;
  var started = false;

  function notice(text) {
    var node = document.getElementById("notice");
    node.textContent = text;
    node.hidden = false;
    document.body.classList.add("ready");
  }

  function tell(message) {
    if (!openerOrigin || !opener || opener.closed) return;
    message.source = SOURCE;
    opener.postMessage(message, openerOrigin);
  }

  function fail(code) {
    notice("The purchase could not load. Close this window and try again from the app.");
    tell({ type: "error", code: code });
  }

  function loadScript(src, ready) {
    return new Promise(function (resolve, reject) {
      if (ready()) return resolve();
      var script = document.createElement("script");
      script.src = src;
      script.onload = function () {
        ready() ? resolve() : reject(new Error(src + " did not load"));
      };
      script.onerror = function () {
        reject(new Error(src + " did not load"));
      };
      document.head.appendChild(script);
    });
  }

  function loadStripeOnramp() {
    return loadScript(STRIPE_JS, function () {
      return !!window.Stripe;
    })
      .then(function () {
        return loadScript(ONRAMP_JS, function () {
          return !!window.StripeOnramp;
        });
      })
      .then(function () {
        return window.StripeOnramp;
      });
  }

  function start(data) {
    var theme = data.theme === "dark" ? "dark" : "light";
    document.body.classList.toggle("dark", theme === "dark");
    loadStripeOnramp()
      .then(function (StripeOnramp) {
        var session = StripeOnramp(data.publishableKey).createSession({
          clientSecret: data.clientSecret,
          appearance: { theme: theme },
        });
        session.addEventListener("onramp_ui_loaded", function () {
          document.body.classList.add("ready");
          tell({ type: "loaded" });
        });
        session.addEventListener("onramp_session_updated", function (event) {
          var status = event && event.payload && event.payload.session && event.payload.session.status;
          if (typeof status === "string") tell({ type: "status", status: status });
        });
        session.mount("#onramp-element");
      })
      .catch(function () {
        fail("stripe_unavailable");
      });
  }

  if (!opener || window.top !== window.self) {
    notice("Open this window from the app you are buying in.");
    return;
  }

  window.addEventListener("message", function (event) {
    if (started || event.source !== opener || event.origin === "null") return;
    var data = event.data;
    if (!data || data.source !== SOURCE || data.type !== "session") return;
    started = true;
    openerOrigin = event.origin;
    if (
      typeof data.clientSecret !== "string" ||
      !CLIENT_SECRET.test(data.clientSecret) ||
      typeof data.publishableKey !== "string" ||
      !PUBLISHABLE_KEY.test(data.publishableKey)
    ) {
      return fail("invalid_session");
    }
    start(data);
  });

  opener.postMessage({ source: SOURCE, type: "ready" }, "*");
})();
