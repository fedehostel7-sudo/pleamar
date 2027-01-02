import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync, existsSync } from 'node:fs';
import { build } from '../tools/aula.mjs';
import { WORDS, INSIDE } from '../tools/words.mjs';

const url = (p) => new URL('../' + p, import.meta.url), read = (p) => readFileSync(url(p), 'utf8');
const page = read('index.html'), script = page.match(/<script>([\s\S]*)<\/script>/)[1];
const g = vm.createContext({ Math });
vm.runInContext(script.slice(0, script.indexOf('const $=')) + ';this.api={I,mesh,rotate,project,score,approach,starts,depth};', g);
const { I, mesh, rotate, project, score, approach, starts, depth } = g.api;

// how far apart, seen on screen, the two ends of each cut are
function gap(k, a, b) {
    const n = depth[k].length, ends = Array.from({ length: n }, (_, s) => mesh(k).filter((f) => f[0] === s && f[1] === 4));
    const mid = (f) => { const q = f[3].map((p) => project(rotate(p, a, b))); return [0, 1].map((i) => q.reduce((t, p) => t + p[i], 0) / 4); };
    let worst = 0;
    for (let s = 0; s < n; s++) { const p = mid(ends[s][1]), q = mid(ends[(s + 1) % n][0]); worst = Math.max(worst, Math.hypot(p[0] - q[0], p[1] - q[1])); }
    return worst;
}

test('the cuts meet from one viewpoint and are open at the start', () => {
    for (const k of [0, 1, 2]) {
        assert.ok(gap(k, 0, 0) < 0.01, 'work ' + k + ' closes: ' + gap(k, 0, 0));
        assert.ok(gap(k, ...starts[k]) > 0.2, 'work ' + k + ' starts open');
    }
});

test('the gauge says 100 only at the viewpoint', () => {
    assert.equal(score(0, 0), 100);
    assert.ok(score(0.06, 0) < 100);
    for (const s of starts) assert.ok(score(...s) < 60);
    assert.ok(score(0.2, 0) > score(0.4, 0));
});

test('a hint brings you closer and never solves it', () => {
    for (const s of starts) {
        const n = approach(...s);
        assert.ok(Math.hypot(...n) < Math.hypot(...s));
        assert.ok(score(...n) < 100);
    }
});

test('every sentence exists in the three languages', () => {
    assert.deepEqual(Object.keys(I), ['es', 'en', 'pt']);
    for (const lang of ['en', 'pt']) { assert.equal(I[lang].length, I.es.length); assert.ok(I[lang].every((s) => s.trim())); }
});

// Taller carries an unused loader from its engine; its own tests watch the network
test('nothing is loaded from outside or sent out', () => {
    for (const file of ['index.html', 'estampa.html', 'taller.html', 'aula/index.html']) {
        const html = read(file);
        assert.doesNotMatch(html, /<script[^>]+src=|<link[^>]+rel="?stylesheet|@import/i, file);
        if (file !== 'taller.html') assert.doesNotMatch(html, /\bfetch\(|XMLHttpRequest|sendBeacon|new WebSocket/, file);
    }
});

test('every local link leads somewhere', () => {
    const local = (text, re) => [...text.matchAll(re)].map((m) => m[1].split(/[?#]/)[0]).filter((h) => h && !/^(https?:|data:|blob:|mailto:)/.test(h));
    for (const h of local(page, /href="([^"]*)"/g)) assert.ok(existsSync(url(h)), h);
    for (const h of local(read('README.md'), /(?:\]\(|src=")([^)"]+)/g)) assert.ok(existsSync(url(h)), h);
});

test('the classroom is up to date and complete in the three languages', () => {
    assert.ok(build() === read('aula/index.html'), 'run npm run build');
    for (const table of [WORDS, INSIDE]) for (const lang of ['en', 'pt']) {
        assert.deepEqual(Object.keys(table[lang]).sort(), Object.keys(table.es).sort());
        assert.ok(Object.values(table[lang]).flat().every((s) => s.trim()));
    }
    const used = [...read('tools/aula.html').matchAll(/data-(?:t|aria-label|title|alt)="([^"]+)"|\bt\.(\w+)/g)].map((m) => m[1] || m[2]);
    for (const key of used) assert.ok(key in WORDS.es, key);
    for (const file of ['guia.pdf', 'guide-en.pdf', 'guia-pt.pdf']) assert.ok(existsSync(url('aula/' + file)), file);
});

test('the printed guides lead to the class in their language, on both pages', () => {
    for (const [file, lang] of [['guia.pdf', 'es'], ['guide-en.pdf', 'en'], ['guia-pt.pdf', 'pt']]) {
        const links = [...readFileSync(url('aula/' + file), 'latin1').matchAll(/https:\/\/fedehostel7-sudo\.github\.io\/pleamar\/aula\/index\.html\?lang=(\w\w)/g)].map((m) => m[1]);
        assert.deepEqual(links, [lang, lang, lang, lang], file);   // the words and the QR code, twice
    }
});

test('the metal is called metal', () => {
    for (const file of ['index.html', 'estampa.html', 'README.md', 'tools/words.mjs', 'tools/aula.html']) assert.doesNotMatch(read(file), /\bacero|\bsteel\b|\baço(?!\w)/i, file);
    assert.match(page, /cobre y metal azulado/); assert.match(page, /copper and blue metal/); assert.match(page, /cobre e metal azulado/);
});

test('the copy of Taller is the version the README names', () => {
    const v = read('README.md').match(/`taller\.html` is Taller ([\d.]+)/)[1];
    assert.ok(read('taller.html').includes('<!-- Taller ' + v + ', built from')); assert.ok(read('taller.html').includes('<span id="version">Taller ' + v + '</span>'));
    for (const lang of ['es', 'en', 'pt']) assert.ok(WORDS[lang].aboutP.includes('Taller ' + v));
});

test('credits travel with the code', () => {
    for (const file of ['taller.html', 'aula/index.html']) assert.match(read(file), /Copyright \(c\) 2017 David Li/);
    assert.match(read('LICENSE'), /2026 Federico Rodríguez Páez/);
});

test('the classroom game has no standalone routes or device-mode references left',()=>{
    const encoded=read('aula/index.html').match(/id="srcGame">([^<]+)</);
    assert.ok(encoded);
    const game=Buffer.from(encoded[1],'base64').toString('utf8');
    const js=game.match(/<script>([\s\S]+)<\/script>/)[1];
    assert.doesNotMatch(js,/\btablet\b|\$\('(toClass|toTaller|studioLink|crear|toPrint)'\)|setupRelay\(/);
    assert.match(js,/clase:'modelo',titulo,imagen,id,pose/);
    assert.match(js,/e.data.clase==='situar'/);
    assert.doesNotThrow(()=>new vm.Script(js));
});
