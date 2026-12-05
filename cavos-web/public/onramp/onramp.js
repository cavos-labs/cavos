/*
 * Stripe's embedded crypto onramp, framed by @cavos/kit inside the app's modal.
 *
 * Stripe only renders the widget on allowlisted domains, and the apps that use
 * the kit are not on that list, so the widget lives here on cavos.xyz and the
 * kit frames this page.
 *
 * Protocol (window.postMessage, every message tagged source: "cavos-onramp"):
 *   page -> parent  { type: "ready" }                      to "*", carries nothing
 *   parent -> page  { type: "session", clientSecret, publishableKey, theme? }
 *   page -> parent  { type: "loaded" | "status" | "error", ... }  to the parent's origin only
 *
 * The client secret arrives by message, never in the URL, so it stays out of
 * history, logs and referrers. Only the frame's own parent may send it.
 */
(function () {
  "use strict";

  var SOURCE = "cavos-onramp";
  // The onramp script needs Stripe.js on the page first; both load from Stripe.
  var STRIPE_JS = "https://js.stripe.com/endive/stripe.js";
  var ONRAMP_JS = "https://crypto-js.stripe.com/crypto-onramp-outer.js";
  var CLIENT_SECRET = /^cos_[A-Za-z0-9]+_secret_[A-Za-z0-9]+$/;
  var PUBLISHABLE_KEY = /^pk_(test|live)_[A-Za-z0-9]+$/;

  var parentOrigin = null;
  var started = false;

  function tell(message) {
    if (!parentOrigin) return;
    message.source = SOURCE;
    window.parent.postMessage(message, parentOrigin);
  }

  function fail(code) {
    document.body.classList.add("ready");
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
    loadStripeOnramp()
      .then(function (StripeOnramp) {
        var session = StripeOnramp(data.publishableKey).createSession({
          clientSecret: data.clientSecret,
          appearance: { theme: data.theme === "dark" ? "dark" : "light" },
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

  window.addEventListener("message", function (event) {
    if (started || event.source !== window.parent) return;
    var data = event.data;
    if (!data || data.source !== SOURCE || data.type !== "session") return;
    if (event.origin === "null") return;
    started = true;
    parentOrigin = event.origin;
    if (!CLIENT_SECRET.test(String(data.clientSecret)) || !PUBLISHABLE_KEY.test(String(data.publishableKey))) {
      return fail("invalid_session");
    }
    start(data);
  });

  if (window.parent === window) {
    // Opened directly: there is no app to hand over a session.
    document.body.classList.add("ready");
    return;
  }
  window.parent.postMessage({ source: SOURCE, type: "ready" }, "*");
})();
