// Keep only the furthest observed stage for this page load, in memory.
const localReview = ["127.0.0.1","localhost"].includes(location.hostname) && location.pathname === "/campaign-v04.html";
if (localReview || location.origin === "https://jhheo51-arch.github.io" &&
    location.pathname === "/trend-to-trust/campaign-v04.html") {
  const version = document.querySelector('#card-06')?.dataset.copy === 'revised' ? 'revised' : 'original';
  const path = version === 'revised' ? '/step/revised' : '/step';
  const endpoint = localReview ? path : 'https://trend-to-trust-funnel.jhheo5163.workers.dev' + path;
  let furthest = -1;
  let pending = Promise.resolve(true);
  function advance(stage) {
    if (stage <= furthest) return;
    const pair = String(furthest + 1) + String(stage + 1);
    furthest = stage;
    pending = pending.then(async ok => {
      if (!ok) return false;
      const response = await fetch(endpoint, {
        method: "POST", body: pair, credentials: "omit",
        referrerPolicy: "no-referrer", keepalive: true
      });
      return response.ok;
    }).catch(() => false);
  }

  const cards = [...document.querySelectorAll("#cards .card-art")];
  const visible = new Set();
  const timers = new Map();
  function updateTimer(card) {
    clearTimeout(timers.get(card));
    if (visible.has(card) && document.visibilityState === "visible") {
      timers.set(card, setTimeout(() => advance(cards.indexOf(card) + 1), 1000));
    }
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.intersectionRatio >= 0.5) visible.add(entry.target);
      else visible.delete(entry.target);
      updateTimer(entry.target);
    }
  }, {threshold: [0, 0.5]});
  function onVisibility() {
    if (document.visibilityState === "visible") advance(0);
    cards.forEach(updateTimer);
  }
  document.addEventListener("visibilitychange", onVisibility);
  onVisibility();
  cards.forEach(card => observer.observe(card));
  document.querySelector("#reflection textarea").addEventListener("input", event => {
    if (event.isTrusted) advance(7);
  });
  document.querySelector("#reflection").addEventListener("reflection-download", () => advance(8));
}
