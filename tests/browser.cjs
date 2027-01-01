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
        await q.goto(base + 'taller.html'); assert.equal(await q.locator('#trazo-alternativo').evaluate((a) => a.href), base + 'aula/index.html?modo=trazo&lang=en'); assert.ok(await q.isVisible('#trazo-alternativo'));
    },
    async 'the language chosen stays in the address, in the game and in the print studio'() {
        const p = await open({ ...phone, locale: 'en-GB' }, 'index.html?lang=es&from=museum#x');
        for (const lang of ['en', 'pt', 'es', 'en', 'pt']) { await p.click('#lang'); assert.equal(p.url(), base + 'index.html?lang=' + lang + '&from=museum#x'); }
        await p.reload(); await p.waitForTimeout(300); assert.equal(await p.getAttribute('html', 'lang'), 'pt');
        const other = await open({ ...phone, locale: 'es-UY' }, p.url().slice(base.length)); assert.equal(await other.getAttribute('html', 'lang'), 'pt', 'also in a browser that speaks another language');
        const q = await open({ ...desk, locale: 'en-GB' }, 'estampa.html?lang=es');
        for (const lang of ['pt', 'en', 'pt']) { await q.selectOption('#lang', lang); assert.equal(q.url(), base + 'estampa.html?lang=' + lang); }
        await q.reload(); await q.waitForTimeout(300); assert.equal(await q.textContent('[data-t=title]'), 'Mesa de gravura'); assert.equal(await q.inputValue('#lang'), 'pt');
        assert.deepEqual([...p.problems, ...other.problems, ...q.problems], []);
    },
    async 'the class is one tap away from the first screen'() {
        for (const [width, height] of [[320, 568], [390, 664], [390, 844], [667, 375], [1280, 800]]) for (const [lang, word] of [['es', /^Aula( · 30 min)?$/], ['en', /^Class( · 30 min)?$/], ['pt', /^Aula( · 30 min)?$/]]) {
            const p = await open({ viewport: { width, height } }, 'index.html?lang=' + lang), at = width + '×' + height + ' ' + lang;
            assert.match((await p.locator('#aula').innerText()).replace(/\s+/g, ' '), word, at); assert.ok(await fits(p), at);
            const all = await p.evaluate(() => ['aula', 'lang', 'info'].map((id) => document.getElementById(id).getBoundingClientRect().toJSON()).concat([(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector('h1')); return r.getBoundingClientRect().toJSON(); })()]));
            for (const r of all) assert.ok(r.left >= 0 && r.right <= width, at); assert.ok(all[0].height >= 44, at);
            for (const r of all.slice(1)) assert.ok(all[0].right <= r.left || r.right <= all[0].left || all[0].bottom <= r.top || r.bottom <= all[0].top, at + ' overlaps');
            assert.equal(await p.locator('#aula').evaluate((a) => a.href), base + 'aula/index.html?lang=' + lang);
            if (width === 390 && height === 844) { await p.click('#aula'); await p.waitForSelector('#take:not([disabled])', { timeout: 20000 }); assert.equal(await p.getAttribute('html', 'lang'), lang); const game = p.frames().find((f) => f !== p.mainFrame()); assert.equal(await game.locator('#aula').count(), 0, 'inside the class there is no link to the class'); }
            await p.context().close();
        }
    },
    async 'changing the language in the class keeps the simple brush'() {
        const simple = { es: /^Pintar con trazo simple/, en: /^Paint with the simple brush/, pt: /^Pintar com traço simples/ };
        const change = async (p, to) => { await p.click('#help'); await Promise.all([p.waitForURL((u) => u.searchParams.get('lang') === to), p.click('#langs [lang=' + to + ']')]); await p.waitForSelector('#take:not([disabled])', { timeout: 20000 }); };
        const starts = async (p, at) => { await p.click('#take'); await p.waitForSelector('#simple:not([hidden])', { timeout: 20000 }); assert.ok(!(await p.getAttribute('#paint', 'srcdoc')), at); };
        for (const blind of [false, true]) for (const from of ['es', 'en', 'pt']) for (const to of ['es', 'en', 'pt'].filter((l) => l !== from)) {
            const context = await browser.newContext({ ...phone, locale: 'fr-FR' }), p = await context.newPage(), at = from + ' → ' + to + (blind ? ', no WebGL' : '');
            if (blind) await p.addInitScript(() => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : real.call(this, k, ...a); }; });
            await p.goto(base + 'aula/index.html?modo=trazo&lang=' + from); await p.waitForSelector('#take:not([disabled])', { timeout: 20000 });
            await change(p, to);
            assert.equal(new URL(p.url()).searchParams.get('modo'), 'trazo', at); assert.ok(await p.evaluate(() => document.getElementById('lite').checked), at); assert.match(await p.textContent('#take'), simple[to], at);
            await starts(p, at); await context.close();
        }
        const q = await open(phone, 'aula/index.html?lang=es'); await q.waitForSelector('#take:not([disabled])', { timeout: 20000 });
        await q.click('#help'); await q.locator('details summary').first().click(); await q.check('#lite'); await q.click('#dismiss');   // ticked by hand
        await change(q, 'pt'); assert.match(await q.textContent('#take'), simple.pt);
        await q.click('#help'); await q.locator('details summary').first().click(); await q.uncheck('#lite'); await q.click('#dismiss');
        await change(q, 'en'); assert.match(await q.textContent('#take'), /^Paint this view/); assert.equal(new URL(q.url()).searchParams.get('modo'), null, 'and unticked too');
        assert.deepEqual(q.problems, []);
    },
    async 'from a folder, with no connection and no WebGL, Taller leads to the class'() {
        const { pathToFileURL } = require('node:url'), context = await browser.newContext({ ...phone, locale: 'en-GB' }), p = await context.newPage(), outside = [];
        p.on('request', (r) => { if (!/^(file|blob|data|about):/.test(r.url())) outside.push(r.url()); });
        if (!safari) await context.setOffline(true);   // WebKit offline does not open files either; there, outside stays empty
        await p.addInitScript(() => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : real.call(this, k, ...a); }; });
        await p.goto(pathToFileURL(path.join(root, 'taller.html')).href + '?lang=pt'); await p.click('#trazo-alternativo');
        await p.waitForSelector('#take:not([disabled])', { timeout: 20000 }); assert.equal(await p.getAttribute('html', 'lang'), 'pt'); assert.match(await p.textContent('#take'), /^Pintar com traço simples/);
        await p.click('#take'); await p.waitForSelector('#simple:not([hidden])', { timeout: 20000 }); assert.deepEqual(outside, []);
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
