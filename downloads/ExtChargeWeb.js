// ExtCharge web client: payments for a web app (no extension), e.g. a browser game.
// Source file; the build swaps in the ExtCharge host and writes dist/ExtChargeWeb.js (ES module).
//
// Stores one value, and only once the player opens a payment or login page:
// localStorage["extcharge:<appId>:key"] = an anonymous key. Pages open in the same tab;
// the server sends the player back to the app's registered return URL with
// ?extcharge=paid&plan=<nickname>, ?extcharge=cancel or ?extcharge=login.

const HOST = "https://pay.extcharge.com";

function ExtChargeWeb(appId, { development = false } = {}) {
  const APP = `${HOST}/extension/${encodeURIComponent(appId)}`;
  const STORE = `extcharge:${appId}:key`;

  async function request(path, init) {
    const resp = await fetch(`${APP}/api${path}`, init);
    if (!resp.ok) throw new Error(`ExtCharge: ${path} failed with HTTP ${resp.status}`);
    return resp.json();
  }

  async function key() {
    let k = localStorage.getItem(STORE);
    if (!k) {
      k = await request("/new-key", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(development ? { development: true } : {}),
      });
      localStorage.setItem(STORE, k);
    }
    return k;
  }

  async function getUser() {
    const k = localStorage.getItem(STORE);
    if (!k) return { paid: false, paidAt: null, email: null, plan: null, paidPlans: [] };
    return request(`/v2/user?api_key=${encodeURIComponent(k)}`);
  }

  async function open(page) {
    location.assign(`${APP}/${page}?api_key=${encodeURIComponent(await key())}`);
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // Call once on load. After Checkout, waits until the webhook has recorded the plan.
  async function handleReturn({ timeoutMs = 60000, intervalMs = 1000 } = {}) {
    const url = new URL(location.href);
    const returned = url.searchParams.get("extcharge");
    const plan = url.searchParams.get("plan");
    if (returned) {
      url.searchParams.delete("extcharge");
      url.searchParams.delete("plan");
      history.replaceState(null, "", url.href);
    }
    let user = await getUser();
    const deadline = Date.now() + timeoutMs;
    while (returned === "paid" && plan !== null && !user.paidPlans.includes(plan)
           && Date.now() < deadline) {
      await sleep(intervalMs);
      user = await getUser();
    }
    return { returned, user };
  }

  return {
    getUser,
    getPlans: () => request("/v2/current-plans"),
    openPaymentPage: (nickname) =>
      open(nickname ? `choose-plan/${encodeURIComponent(nickname)}` : "choose-plan"),
    openLoginPage: () => open("reactivate"),
    handleReturn,
  };
}

export { ExtChargeWeb as default };
