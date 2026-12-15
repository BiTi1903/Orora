// Public readers share one cached response. Admin keeps its realtime editor.
const readers = new Set();
let snapshot, pending, timer, refreshedAt = 0;
async function refresh() {
  if (pending || !readers.size || (snapshot && document.hidden)) return;
  pending = true;
  const controller = new AbortController();
  const deadline = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch("/api/storefront/settings", { signal: controller.signal });
    if (!response.ok) throw new Error("Settings unavailable");
    const data = await response.json();
    if (!data?.home || !data.categories) throw new Error("Missing settings");
    refreshedAt = Date.now();
    if (JSON.stringify(snapshot) !== JSON.stringify(data)) {
      snapshot = data;
      for (const reader of readers) reader.next(data);
    }
  } catch (error) {
    if (!snapshot) for (const reader of readers) reader.error(error);
  } finally {
    clearTimeout(deadline);
    pending = false;
    clearTimeout(timer);
    if (readers.size) timer = setTimeout(refresh, 60000);
  }
}
function resume() {
  if (!document.hidden && Date.now() - refreshedAt >= 15000) refresh();
  else if (!document.hidden) {
    clearTimeout(timer);
    timer = setTimeout(refresh, 60000);
  }
}
function subscribe(method, next, error, publish) {
  if (location.pathname.startsWith("/admin")) return realtime(method, next, error);
  let stop;
  const reader = {
    next: publish,
    error: () => {
      readers.delete(reader);
      stop = realtime(method, next, error);
    },
  };
  readers.add(reader);
  if (snapshot) publish(snapshot);
  if (readers.size === 1) {
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("online", resume);
    if (!snapshot) refresh();
    else resume();
  }
  return () => {
    stop?.();
    readers.delete(reader);
    if (!readers.size) {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("online", resume);
    }
  };
}
function realtime(method, next, error) {
  let cancelled = false, stop;
  import("./firebase-home-client").then(module => {
    if (!cancelled) stop = module[method](next,error);
  }).catch(error);
  return () => { cancelled = true; stop?.(); };
}
export function listenHome(next,error){
  return subscribe("listenHome", next, error, data => {
    window.__ororaLiveHomeReady = true;
    next(data.home);
  });
}
export function listenCategories(next,error){
  return subscribe("listenCategories", next, error, ({categories}) =>
    next(Array.isArray(categories.items) ? categories.items : [], categories));
}
