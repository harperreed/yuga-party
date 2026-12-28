// ABOUTME: Check browser installability and launch the real desktop without a server.
// ABOUTME: Serve a checkout or Pages build on a disposable origin with agent-browser.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { resolve, sep, extname } from 'node:path';
import { promisify } from 'node:util';

const root = resolve(process.argv[2] || '.');
const redirects = process.argv[2] ? new Map([
    ['/index.html', '/'], ['/story.html', '/story'], ['/pc/index.html', '/pc/']
]) : new Map();
const mime = {
    '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
    '.json': 'application/json', '.webmanifest': 'application/manifest+json',
    '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp',
    '.ttf': 'font/ttf', '.wasm': 'application/wasm'
};
let portal = false;
const desktopRequests = [];
const server = createServer(async (request, response) => {
    if (portal) return response.writeHead(503, {'Content-Type': 'text/html'}).end('Connect to Wi-Fi');
    const {pathname, search} = new URL(request.url, 'http://localhost');
    if (pathname === '/computer.js') desktopRequests.push(search);
    // Serve the built site's HTML aliases the way Cloudflare Pages does.
    if (redirects.has(pathname)) {
        response.writeHead(308, {Location: redirects.get(pathname) + search}).end();
        return;
    }
    const file = redirects.size && pathname === '/story' ? '/story.html' : pathname;
    const path = resolve(root, '.' + (file.endsWith('/') ? file + 'index.html' : file));
    try {
        if (!path.startsWith(root + sep)) throw Error('Outside site');
        const bytes = await readFile(path);
        response.writeHead(200, {'Content-Type': mime[extname(path)] || 'application/octet-stream'});
        response.end(bytes);
    } catch {
        response.writeHead(404).end('File not found');
    }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = 'http://127.0.0.1:' + server.address().port;
const session = 'vogon-pwa-' + randomUUID();
const run = promisify(execFile);
const browser = async (...args) => (await run('agent-browser', ['--session', session, ...args])).stdout.trim();
const evaluate = async expression => JSON.parse(await browser('eval', expression));

try {
    await browser('open', origin);
    const manifest = await evaluate(`(async () => {
        const link = document.querySelector('link[rel="manifest"]');
        if (!link) return null;
        const manifest = await (await fetch(link.href)).json();
        const icons = await Promise.all(manifest.icons.map(async icon => {
            const image = new Image();
            image.src = new URL(icon.src, link.href);
            await image.decode();
            return [image.naturalWidth, image.naturalHeight, icon.purpose];
        }));
        return {name: manifest.name, display: manifest.display, icons,
            start: new URL(manifest.start_url, link.href).href, scope: new URL(manifest.scope, link.href).href};
    })()`);
    assert(manifest, 'The desktop links to a web app manifest');
    assert.equal(manifest.name, 'Vogon Universe');
    assert.equal(manifest.display, 'standalone');
    assert.equal(manifest.start, origin + '/');
    assert.equal(manifest.scope, origin + '/');
    for (const size of [192, 512]) {
        assert(manifest.icons.some(([w, h, purpose]) => w === size && h === size && purpose.includes('any')));
    }
    assert(manifest.icons.some(([w, h, purpose]) => w === 512 && h === 512 && purpose.includes('maskable')));
    await browser('wait', '--fn', '!!navigator.serviceWorker.controller');
    assert(desktopRequests.length && !desktopRequests.includes(''),
        'Neither the desktop nor its installer asks the CDN for the unversioned launcher');
    assert.equal(await evaluate("fetch('/pc/library/index.json', {cache: 'no-store'}).then(r => r.status)"), 200);
    assert.equal(await evaluate("fetch('/not-a-vogon-page').then(r => r.status)"), 404);
    await browser('eval', `localStorage.setItem('vogon-drive-v1',
        JSON.stringify({stars: 5, total: 5, at: Date.now(), boost: 0, auto: 0}))`);

    // A plane's Wi-Fi can return a portal page even when the internet is unreachable.
    portal = true;
    const cached = await evaluate(`(async () => {
        const response = await fetch('/computer.js?plane', {cache: 'no-store'});
        return [response.status, response.headers.get('content-type')];
    })()`);
    assert.deepEqual(cached, [200, 'text/javascript'], 'Use installed code on captive Wi-Fi');
    assert.equal(await evaluate("fetch('/pc/library/index.json').then(r => r.status)"), 503);

    // Close the actual origin before navigating so HTTP caching cannot hide missed assets.
    await new Promise(resolve => server.close(resolve));
    await browser('reload');
    await browser('wait', '--fn', '!!navigator.serviceWorker.controller && !!document.querySelector("#computer")');
    assert.equal(await evaluate("fetch('/pc/library/index.json', {cache: 'no-store'}).then(() => true, () => false)"), false);
    assert.equal(await evaluate("fetch('/not-a-vogon-page').then(() => true, () => false)"), false);

    assert(await evaluate(`[...document.querySelectorAll('[data-app] img')].every(img=>img.naturalWidth>0)`));
    await browser('click','[data-app=paint]');
    await browser('click','#paint canvas');
    const center = `(() => {
        const c=document.querySelector('#paint canvas');
        return c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data[0];
    })()`;
    assert.equal(await evaluate(center),36,'Paint an ink dot offline');
    await browser('click','[data-tool=erase]');
    await browser('click','#paint canvas');
    assert.equal(await evaluate(center),255,'Erase that dot');
    await browser('click','#close');
    await browser('click','[data-app=pilot]');
    await browser('click','#star-map');
    await browser('click','#places [aria-label="Dock at Moon"]');
    await browser('wait','--fn',`document.querySelector('#pilot output').textContent.includes('Docked')`);
    await browser('click','#pilot-go');
    assert.equal(await evaluate("document.querySelector('#pilot-go').ariaPressed"),'true');
    await browser('click','#home');
    await browser('click','[data-app=blocks]');
    await browser('click','#drive-go');
    await browser('wait','--fn',`document.querySelector('#road output').textContent==='★ 1'`);
    await browser('click','#drive-reset');
    await browser('wait','--fn',`document.querySelector('#road output').textContent==='★ 0'`);
    await browser('click','#home');
    await browser('click','[data-app="sand"]');
    await browser('click','[data-material=oil]');
    assert.equal(await evaluate("document.querySelector('[data-material=oil]').ariaPressed"),'true');
    await browser('click','[data-material=sand]');
    assert(await evaluate('document.querySelector("[data-app=sand] img").naturalWidth>0'));
    await browser('click','#sand-clear');
    await browser('click','#sand-tilt');
    await browser('keydown','d');
    await browser('click','#sand canvas');
    await browser('wait','--fn',`(() => {
        const c=document.querySelector('#sand canvas');
        return c.getContext('2d').getImageData(c.width*.6,c.height-1,c.width*.4,1).data.some(Boolean);
    })()`);
    await browser('keyup','d');
    await browser('click','#home');
    await browser('set','media','reduced-motion');
    assert(await evaluate('matchMedia("(prefers-reduced-motion: reduce)").matches'));
    await browser('click', '[data-app="letters"]');
    assert(await evaluate('document.querySelector("#letters img").naturalWidth>0'));
    for (const score of [1,2]) {
        const initial=await evaluate('document.querySelector("#letter-picture").ariaLabel[0]');
        await browser('press', initial);
        await browser('wait','--fn',`document.querySelector("#letter-score").textContent==="${score}/5"`);
        await browser('wait','--fn','!document.querySelector("#comets button").disabled');
    }
    assert.equal(await evaluate('document.querySelectorAll("#letter-field .beam").length'),0,
        'Two hits with reduced motion leave no beams over the next question');
    await browser('click', '#home');
    await browser('set','media','light');
    await browser('click', '[data-app="sums"]');
    assert(await evaluate('document.querySelector("#sums img").naturalWidth>0 && document.querySelectorAll("#sums .rock").length===3'));
    await browser('click', '#zap');
    await browser('wait','--fn','!document.querySelector("#sum-pause").disabled');
    await browser('click', '#home');
    await browser('click', '[data-app="kart"]');
    await browser('wait', '--fn', '!document.querySelector("#kart canvas").hidden');
    await browser('click', '#home');
    await browser('click', '[data-app="story"]');
    await browser('wait', '--fn', 'document.querySelector("#book").contentDocument?.querySelector("#start")');
    await browser('eval', 'document.querySelector("#book").contentDocument.querySelector("#start").click()');
    await browser('wait', '--fn', `(() => {
        const art = document.querySelector('#book').contentDocument.querySelector('#art');
        return art.src.endsWith('/art/chicago.webp') && art.naturalWidth > 0;
    })()`);
    await browser('click', '#home');
    await browser('click', '#terminal');
    await browser('click', '#skip');
    assert.equal(await evaluate('Number(document.querySelector("#stars").textContent)'), 5);
    await browser('click', '#jump');
    assert.equal(await evaluate('JSON.parse(localStorage.getItem("vogon-drive-v1")).stars'), 6);
    await browser('click', '#shell');
    await browser('wait', '--fn', 'document.querySelector("#pc")?.contentDocument?.querySelector("#running")?.textContent === "SHELL"');
    console.log('Checked installation, captive Wi-Fi, offline desktop, Paint, Space Pilot, Brick City, Sand Lab, letters, sums, karts, story and DOS.');
} finally {
    server.close();
    await browser('close');
}
