// Solves the three works with touch and with the keyboard. Needs Playwright:  node tests/browser.cjs [--webkit] [part of a test name]
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { chromium, webkit, devices } = require('playwright');
const args = process.argv.slice(2), safari = args.includes('--webkit'), only = args.find((a) => a[0] !== '-');   // --webkit: Safari's engine
const root = path.join(__dirname, '..'), TYPES = { '.html': 'text/html; charset=utf-8', '.pdf': 'application/pdf', '.jpg': 'image/jpeg' };
const server = http.createServer((q, r) => {
    const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
    if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(q.url === '/favicon.ico' ? 204 : 404); return r.end(); }
    r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r);
});
const { defaultBrowserType, ...phone } = devices['iPhone 13'], desk = { viewport: { width: 1280, height: 800 } };
let base, browser;
async function open(options, link) {
    const context = await browser.newContext({ locale: 'es-UY', acceptDownloads: true, ...options }), page = await context.newPage();
    page.problems = [];
    page.on('pageerror', (e) => page.problems.push(String(e))); page.on('console', (m) => m.type() === 'error' && page.problems.push(m.text()));
    page.on('request', (r) => { if (!/^(blob|data|about):/.test(r.url()) && !r.url().startsWith(base)) page.problems.push('outside request ' + r.url()); });
    await page.goto(base + link); await page.waitForTimeout(500);
    return page;
}
const fits = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const done = (p) => p.evaluate(() => win);
const tests = {
    async 'phone: the three works, dragging with a finger, and the print'() {
        const p = await open(phone, 'index.html'), cdp = safari ? null : await p.context().newCDPSession(p);
        assert.ok(await fits(p));
        for (let k = 0; k < 3; k++) {
            const { x, y, s } = await p.evaluate(() => ({ x: ax / .64 * S, y: ay / .64 * S, s: canvas.getBoundingClientRect().toJSON() }));
            const from = { x: s.x + s.width / 2 + x / 2, y: s.y + s.height * .45 + y / 2, id: 1 };
            const to = { x: from.x - x, y: from.y - y };
            if (cdp) {
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] });
                for (let i = 1; i <= 10; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ id: 1, x: from.x - x * i / 10, y: from.y - y * i / 10 }] });
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
            } else { await p.mouse.move(from.x, from.y); await p.mouse.down(); await p.mouse.move(to.x, to.y, { steps: 10 }); await p.mouse.up(); }   // Playwright cannot drag by touch in WebKit
            assert.ok(await done(p), 'work ' + (k + 1) + ' closes');
            assert.equal(await p.textContent('#pct'), '100%');
            if (k < 2) await p.click('#go');
        }
        await p.click('#poster'); await p.waitForSelector('#folio[open]', { timeout: 30000 });
        assert.deepEqual(await p.evaluate(() => [document.getElementById('print').naturalWidth, document.getElementById('print').naturalHeight]), [3000, 1500]);
        assert.deepEqual(p.problems, []);
    },
    async 'computer: solved with the arrow keys'() {
        const p = await open(desk, 'index.html?lang=en');
        await p.focus('#scene');
        for (let i = 0; i < 60 && !(await done(p)); i++) {
            const [a, b] = await p.evaluate(() => [ax, ay]);
            await p.keyboard.press(Math.abs(a) >= Math.abs(b) ? (a > 0 ? 'ArrowLeft' : 'ArrowRight') : (b > 0 ? 'ArrowUp' : 'ArrowDown'));
        }
        assert.ok(await done(p)); assert.equal(await p.textContent('#prompt'), 'You found the viewpoint.');
        assert.deepEqual(p.problems, []);
    },
    async 'the help window leads to the other rooms, in three languages'() {
        const p = await open(phone, 'index.html?lang=es');
        for (const word of ['Mesa de grabado', 'Print studio', 'Mesa de gravura']) {
            await p.click('#info'); assert.equal(await p.textContent('#toPrint'), word); assert.ok(await fits(p));
            await p.click('#close'); await p.click('#lang');
        }
        await p.click('#info'); await p.click('#toPrint'); await p.waitForURL(/estampa/);
    },
    async 'the print studio gives a triptych'() {
        const p = await open(desk, 'estampa.html?lang=en');
        await p.click('#print'); await p.waitForSelector('#proof[open]', { timeout: 60000 });
        const [file] = await Promise.all([p.waitForEvent('download'), p.click('#save')]);
        assert.equal(fs.readFileSync(await file.path()).readUInt32BE(16), 3600);
        assert.deepEqual(p.problems, []);
        const m = await open(phone, 'estampa.html'); assert.ok(await fits(m)); assert.deepEqual(m.problems, []);
    },
    async 'the class, start to end, in three languages'() {
        for (const [lang, title, take, model, pair] of [['es', 'Del metal al cuadro', 'Pintar esta vista', 'Modelo de Pleamar', 'Tu díptico'], ['en', 'From metal to painting', 'Paint this view', 'The Pleamar model', 'Your pair'], ['pt', 'Do metal ao quadro', 'Pintar esta vista', 'Modelo de Pleamar', 'Seu díptico']]) {
            const p = await open(phone, 'aula/index.html?lang=' + lang);
            await p.waitForSelector('#take:not([disabled])', { timeout: 20000 });
            assert.equal(await p.textContent('#step'), title); assert.match(await p.textContent('#take'), new RegExp('^' + take)); assert.ok(await fits(p));
            const game = p.frames().find((f) => f !== p.mainFrame());
            assert.equal(await game.evaluate(() => document.documentElement.lang), lang);
            await p.click('#take'); await p.waitForSelector('#pair:not([hidden]):not([disabled])', { timeout: 60000 });
            const studio = p.frames().filter((f) => f !== p.mainFrame()).at(-1);
            assert.equal(await studio.textContent('#abrir-modelo b'), model);
            assert.equal(await studio.evaluate(() => document.documentElement.lang), lang);
            await p.click('#pair'); await p.waitForFunction(() => document.getElementById('status').textContent !== '');   // nothing painted yet: it says so
            assert.ok(!(await p.isVisible('#out')));
            const box = await p.locator('#paint').boundingBox(), r = await studio.evaluate(() => window.__taller.cssRect), y = box.y + r.top + r.height * .6;
            await p.waitForFunction(() => !document.getElementById('pair').disabled);
            await p.mouse.move(box.x + r.left + r.width * .2, y); await p.mouse.down(); await p.mouse.move(box.x + r.left + r.width * .5, y, { steps: 6 }); await p.mouse.up();
            await studio.waitForFunction(() => window.__taller.ops.some((o) => o.p) && !window.__taller.painting);
            await p.click('#pair'); await p.waitForSelector('#out[open]', { timeout: 60000 });
            assert.equal(await p.textContent('#saved'), pair);
            assert.deepEqual(await p.evaluate(() => { const i = document.getElementById('preview'); return [i.naturalWidth, i.naturalHeight]; }), [2400, 1500]);
            await p.click('#return'); await p.waitForSelector('#back:not([disabled])'); await p.click('#back'); await p.waitForSelector('#take:not([hidden]):not([disabled])');
            await p.click('#take'); await p.waitForSelector('#pair:not([hidden]):not([disabled])');
            assert.equal(await studio.evaluate(() => window.__taller.ops.filter((o) => o.p).length), 1, 'the painting waits');
            assert.deepEqual(p.problems, []);
            await p.context().close();
        }
    },
    async 'the class with the simple brush, and when the oil stops'() {
        const p = await open(phone, 'aula/index.html?lang=en&modo=trazo');
        await p.waitForSelector('#take:not([disabled])'); assert.match(await p.textContent('#take'), /^Paint with the simple brush/);
        await p.click('#take'); await p.waitForSelector('#simple:not([hidden])');
        await p.locator('#paper').scrollIntoViewIfNeeded();
        const b = await p.locator('#paper').boundingBox(); await p.mouse.move(b.x + 40, b.y + 40); await p.mouse.down(); await p.mouse.move(b.x + 200, b.y + 90, { steps: 5 }); await p.mouse.up();
        await p.click('#pair'); await p.waitForSelector('#out[open]'); assert.ok(await fits(p)); assert.deepEqual(p.problems, []);

        const q = await open(phone, 'aula/index.html?lang=pt'); await q.waitForSelector('#take:not([disabled])'); await q.click('#take'); await q.waitForSelector('#pair:not([hidden]):not([disabled])', { timeout: 60000 });
        const studio = q.frames().filter((f) => f !== q.mainFrame()).at(-1);
        await studio.evaluate(() => window.wgl.gl.getExtension('WEBGL_lose_context').loseContext());
        await q.waitForSelector('#simple:not([hidden])', { timeout: 20000 }); assert.match(await q.textContent('#note'), /traço simples/);
    },
    async 'the guide exists in the three languages'() {
        const p = await open(desk, 'aula/index.html?lang=pt');
        for (const [lang, file] of [['es', 'guia.pdf'], ['en', 'guide-en.pdf'], ['pt', 'guia-pt.pdf']]) {
            await p.goto(base + 'aula/index.html?lang=' + lang); await p.click('#help');
            assert.equal(await p.getAttribute('#sheet', 'href'), file);
            assert.equal((await p.request.get(base + 'aula/' + file)).headers()['content-type'], 'application/pdf');
        }
        assert.equal(await p.locator('#langs a').count(), 3);
    },
    async 'Taller opens here, and offers the simple brush where there is no WebGL'() {
        const p = await open(phone, 'taller.html'); await p.waitForFunction(() => window.__tallerUI, null, { timeout: 30000 });
        assert.deepEqual(p.problems, []);
        const c = await browser.newContext(phone), q = await c.newPage(); await q.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
        await q.goto(base + 'taller.html'); assert.equal(await q.getAttribute('#trazo-alternativo', 'href'), 'aula/index.html?modo=trazo'); assert.ok(await q.isVisible('#trazo-alternativo'));
    }
};
(async () => {
    await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); base = 'http://127.0.0.1:' + server.address().port + '/';
    browser = safari ? await webkit.launch() : await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    let failed = 0;
    for (const [name, run] of Object.entries(tests)) {
        if (only && !name.includes(only)) continue;
        try { await run(); console.log('ok     ' + name); } catch (e) { failed += 1; console.log('NOT OK ' + name + '\n       ' + String(e.stack || e).split('\n').slice(0, 6).join('\n       ')); }
        for (const c of browser.contexts()) await c.close();
    }
    await browser.close(); server.close(); process.exit(failed ? 1 : 0);
})();
