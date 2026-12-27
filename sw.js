// Keeps a copy of the page so the app opens without a connection. Weather always comes live.
const CACHE = "rain-odds-next-3";
const HOME = new URL("./", location).pathname;
const SHELL = ["./", "manifest.webmanifest", "favicon.svg", "apple-touch-icon.png", "icon-192.png", "icon-512.png"];

self.addEventListener("install", (e) => {
	e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
	const old = (keys) => keys.filter((k) => k.startsWith("rain-odds-next-") && k !== CACHE);
	e.waitUntil(caches.keys().then((keys) => Promise.all(old(keys).map((k) => caches.delete(k)))));
});
self.addEventListener("fetch", (e) => {
	const url = new URL(e.request.url);
	if (e.request.method !== "GET" || url.origin !== location.origin) return;
	// The app keeps and checks its pictures itself.
	if (url.pathname.startsWith(`${HOME}art/`)) return;
	// Only the page itself may stand in for the page. An icon opened in a tab must not take its place.
	const page = e.request.mode === "navigate" && (url.pathname === HOME || url.pathname === `${HOME}index.html`);
	const saved = () => caches.match(page ? "./" : e.request);
	const live = async () => {
		// A weak signal should not hold up the app, so the saved page takes over after 4 seconds.
		const r = await fetch(e.request, { signal: AbortSignal.timeout(4000) });
		if (r.ok && page && (r.headers.get("content-type") ?? "").includes("text/html")) {
			const copy = r.clone();
			e.waitUntil(caches.open(CACHE).then((c) => c.put("./", copy)));
		}
		return r;
	};
	e.respondWith(live().catch(async () => (await saved()) ?? Response.error()));
});
