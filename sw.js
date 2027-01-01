// ABOUTME: Keep a complete offline copy of Vogon Universe's bundled files.
// ABOUTME: Leave live radio and the downloadable disk library on the network.

const scope = self.registration.scope;
const basePath = new URL(scope).pathname;
const prefix = 'vogon-offline:' + scope + ':';
const version = '39';
const cacheName = prefix + version;
// A CDN can still serve the previous release at a bare path during a rollout.
const bundleURL = path => new URL(path + '?bundle=' + version, scope);
const pages = new Map(Object.entries({
    '': 'index.html', index: 'index.html', 'index.html': 'index.html',
    story: 'story.html', 'story.html': 'story.html',
    pc: 'pc/index.html', 'pc/': 'pc/index.html', 'pc/index': 'pc/index.html', 'pc/index.html': 'pc/index.html'
}));
const bundled = new Set([
    ...pages.values(),
    'vogon.webmanifest', 'icons/vogon-192.png', 'icons/vogon-512.png', 'star.svg', 'pwa.js',
    'computer.css', 'computer.js', 'toy-pages.js', 'fleet.css', 'book.css', 'book.js', 'cpu.wasm',
    'circuit.js', 'devices.js', 'drive.js', 'fleet.js', 'instruments.js', 'kart.js', 'machine.js',
    'music.js', 'orbit.js', 'projection.js', 'race.js', 'rockets.js', 'scope.js', 'survey.js',
    'tapes.js', 'terminal.js', 'toys.js', 'bricks.js', 'city-view.js', 'sums.js', 'toys/star.webp', 'letters.js', 'toys/owl.webp',
    'sand.js', 'toys/sand.webp', 'paint.js', 'paint.css', 'toys/paint.webp', 'pilot.js', 'pilot.css', 'toys/pilot.webp',
    'town.js', 'town-map.js', 'town.css', 'toys/town.webp',
    'toys/worlds.webp', 'toys/probes.webp', 'wings.js', 'wings-view.js', 'wings.css', 'toys/wings.webp', 'toys/planes.webp', 'toys/skies.webp',
    'tower.js', 'tower-view.js', 'tower-visitors.js', 'tower.css', 'toys/tower.webp',
    'guide.js', 'guide-voice.js', 'guide.css', 'reader.js', 'toys/guide.webp',
    'guide-library.js',
    'band.js', 'band-stage.js', 'band-audio.js', 'band.css',
    'roll.js', 'roll-view.js', 'roll-game.js', 'roll.css', 'toys/roll.webp', 'toys/roll-sky.webp',
    'bay.js', 'bay-view.js', 'bay-game.js', 'bay.css',
    'rocket.js', 'rocket-view.js', 'rocket-game.js', 'rocket.css',
    'toys/roll-0.webp', 'toys/roll-1.webp', 'toys/roll-2.webp', 'toys/roll-3.webp',
    ...Array.from({length:13},(_,i)=>'toys/guide/book-'+(i+1))
        .flatMap(path=>[path+'.webp',path+'.mp3']),
    ...['earth','moon','rockets','orbit','saturn','holes','lava','tower',
        'poetry','towels','sun','gravity','stars','comets','mars','sound']
        .flatMap(id=>['.webp','.mp3','-more.mp3'].map(suffix=>'toys/guide/'+id+suffix)),
    'fonts/chewy.ttf', 'fonts/nunito.ttf', 'fonts/vt323.ttf',
    'art/chicago.webp', 'art/cover.webp', 'art/greeley.webp', 'art/kofu.webp', 'art/party.webp', 'art/sleep.webp',
    'toys/band.webp', 'toys/blocks.webp', 'toys/sky.webp', 'toys/story.webp', 'toys/title.webp', 'toys/whale.webp',
    'toys/cabin0.webp', 'toys/cabin1.webp', 'toys/cabin2.webp',
    'toys/engine0.webp', 'toys/engine1.webp', 'toys/engine2.webp',
    'toys/nose0.webp', 'toys/nose1.webp', 'toys/nose2.webp',
    'toys/singer0.webp', 'toys/singer1.webp', 'toys/singer2.webp', 'toys/singer3.webp',
    'toys/singer4.webp', 'toys/singer5.webp',
    ...['kart', 'pilot0', 'pilot1', 'pilot2', 'pilot3', 'turn'].map(name => 'toys/karts/' + name + '.webp'),
    'pc/pc.css', 'pc/pc.js', 'pc/cabinet.js', 'pc/drives.js', 'pc/peripherals.js',
    'pc/vendor/emulators.js', 'pc/vendor/wdosbox.js', 'pc/vendor/wdosbox.wasm',
    'pc/rocket.com', 'pc/stick.com', 'pc/basic/bwbasic.exe', 'pc/basic/dos4gw.exe', 'pc/basic/yuga.bas',
    'pc/disks/AMAZON/AMAZON.EXE', 'pc/disks/AMAZON/AMAZON.CFG', 'pc/disks/AMAZON/AMAZON.GFX',
    'pc/disks/AMAZON/AMAZON.HSR', 'pc/disks/DOSDEF/DOSDEF.COM', 'pc/disks/ELIZA/ELIZA.EXE',
    'pc/disks/ELIZA/RESPONSE.DAT',
    'pc/vendor/NOTICE.txt', 'pc/vendor/LICENSE.txt', 'pc/basic/README.md', 'pc/basic/COPYING',
    'pc/disks/AMAZON/SOURCE.TXT', 'pc/disks/DOSDEF/SOURCE.TXT', 'pc/disks/DOSDEF/UNLICENSE',
    'pc/disks/ELIZA/ELIZA.DOC', 'pc/disks/ELIZA/SOURCE.TXT'
]);

self.addEventListener('install', event => {
    // The Pages build pins the menu files together. A mismatch rejects the whole install.
    const requests = [...bundled].map(path => new Request(bundleURL(path), {
        cache: 'reload', integrity: self.desktopIntegrity?.[path] ?? ''
    }));
    event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(requests)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        const names = await caches.keys();
        await Promise.all(names.filter(name => name.startsWith(prefix) && name !== cacheName)
            .map(name => caches.delete(name)));
        await self.clients.claim();
    })());
});

self.addEventListener('fetch', event => {
    const {request} = event;
    if (request.method !== 'GET' || request.headers.has('Range') || !request.url.startsWith(scope)) return;
    const path = new URL(request.url).pathname.slice(basePath.length);
    const navigation = request.mode === 'navigate';
    const file = navigation ? pages.get(path) ?? path : path;
    if (!bundled.has(file)) return;
    // Use the complete installed version even if Wi-Fi hangs or returns a sign-in page.
    event.respondWith((async () => {
        const cache = await caches.open(cacheName);
        const cached = await cache.match(bundleURL(file));
        if (!cached) return fetch(request);
        if (navigation && path === 'pc') return Response.redirect(new URL('pc/', scope));
        // Pages redirects .html URLs. A cached redirect target must act as a document offline.
        return navigation && cached.redirected ? new Response(cached.body, {headers: cached.headers}) : cached;
    })());
});
