// Signup source: carries ?ref= (or the referring site) to the dashboard links,
// so pay.extcharge.com can count sign-ups per channel. Also counts this page view
// (path and source only) at pay.extcharge.com/hit. Stores nothing in the browser.
(function () {
  var REFERRERS = [
    [/(^|\.)news\.ycombinator\.com$/, "hn"], [/(^|\.)reddit\.com$/, "reddit"],
    [/(^|\.)chatgpt\.com$|(^|\.)openai\.com$/, "chatgpt"], [/(^|\.)claude\.ai$/, "claude"],
    [/(^|\.)perplexity\.ai$/, "perplexity"], [/(^|\.)github\.com$/, "github"],
    [/(^|\.)dev\.to$/, "devto"], [/(^|\.)google\./, "google"], [/(^|\.)bing\.com$/, "bing"],
    [/(^|\.)duckduckgo\.com$/, "duckduckgo"],
    [/(^|\.)producthunt\.com$/, "producthunt"], [/(^|\.)x\.com$|(^|\.)twitter\.com$|^t\.co$/, "x"]
  ];
  function fromReferrer() {
    try {
      var host = new URL(document.referrer).hostname;
      if (!host || host === location.hostname || /extcharge\.com$/.test(host)) return "";
      for (var i = 0; i < REFERRERS.length; i++) if (REFERRERS[i][0].test(host)) return REFERRERS[i][1];
      return "other";
    } catch (e) { return ""; }
  }
  var ref = (new URLSearchParams(location.search).get("ref") || "").toLowerCase();
  if (!/^[a-z0-9-]{1,32}$/.test(ref)) ref = fromReferrer();
  if (/(^|\.)extcharge\.com$/.test(location.hostname) && navigator.sendBeacon) {
    navigator.sendBeacon("https://pay.extcharge.com/hit",
                         JSON.stringify({ p: location.pathname.slice(0, 100),
                                         s: ref || (/^https:\/\/([a-z]+\.)?extcharge\.com\//.test(document.referrer) ? "internal" : "") }));
  }
  if (!ref) return;
  document.querySelectorAll("a[href]").forEach(function (a) {
    if (a.getAttribute("href").charAt(0) === "#") return; // in-page jump: keep it a scroll
    var url;
    try { url = new URL(a.getAttribute("href"), location.href); } catch (e) { return; }
    var dashboard = url.hostname === "pay.extcharge.com" && url.pathname.indexOf("/dashboard") === 0;
    var page = url.origin === location.origin && /(\/|\.html)$/.test(url.pathname);
    if ((dashboard || page) && !url.searchParams.has("ref")) {
      url.searchParams.set("ref", ref);
      a.setAttribute("href", url.href);
    }
  });
})();
