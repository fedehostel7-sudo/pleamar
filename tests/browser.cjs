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
    async 'shared mode reaches the class and studio through all game links but is never sent to friends'(){
        const p=await open(desk,'aula/index.html?lang=es&modo=trazo');
        await p.click('#take');await p.waitForSelector('#paper');await p.click('#paper');
        await p.waitForFunction(()=>!!sessionStorage.getItem('pleamar:aula:1'));
        const stored=()=>p.evaluate(()=>sessionStorage.getItem('pleamar:aula:1'));
        const privateDrawing=await stored();
        await p.goto(base+'?lang=es&shared=1');
        for(const lang of ['es','en','pt']){
            assert.equal(await p.getAttribute('html','lang'),lang);
            for(const id of ['aula','toClass','toTaller','crear','studioLink','toPrint']){
                const u=new URL(await p.locator('#'+id).evaluate(a=>a.href));
                assert.equal(u.searchParams.get('lang'),lang);
                assert.equal(u.searchParams.get('shared'),'1');
            }
            await p.click('#lang');
        }
        await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true}));
        assert.ok(!await p.isVisible('#give'));   // the first look belongs to the sculpture
        await p.focus('#scene');await p.keyboard.press('ArrowRight');await p.click('#give');await p.click('#copyView');await p.waitForSelector('#manualView:visible');
        assert.equal(new URL(await p.inputValue('#manualView')).searchParams.has('shared'),false);
        await p.click('#returnView');await p.click('#aula');await p.waitForSelector('#take:enabled');
        assert.ok(!await p.isVisible('#recoverDraft'));assert.equal(await stored(),privateDrawing);
        assert.deepEqual(p.problems,[]);
    },
    async 'reload keeps the unfinished angle only in its navigation entry and skips shared mode'(){
        const p=await open(desk,'?lang=es#vista=3,4300,-1900');
        const angle=()=>p.evaluate(()=>[level,ax,ay]);
        await p.focus('#scene');await p.keyboard.press('ArrowRight');
        const moved=await angle();assert.notDeepEqual(moved,[2,.43,-.19]);
        await p.reload();assert.deepEqual(await angle(),moved);
        const q=await open(desk,'?lang=es#vista=3,4300,-1900');assert.deepEqual(await q.evaluate(()=>[level,ax,ay]),[2,.43,-.19]);
        await p.goto(base+'?lang=es&shared=1#vista=3,4300,-1900');
        await p.focus('#scene');await p.keyboard.press('ArrowRight');await p.reload();
        assert.deepEqual(await angle(),[2,.43,-.19]);assert.deepEqual(p.problems,[]);
    },
    async 'both signed grounds and the blank step between them survive undo, reload and redo'(){
        const p=await open({viewport:{width:850,height:650},reducedMotion:'reduce'},'aula/index.html?lang=es');
        const f=()=>p.frames().at(-1);
        const resume=async()=>{await p.reload();await p.click('#resumeDraft');await p.waitForSelector('#paint:not(.off)');};
        const save=async([name,n])=>p.waitForFunction(([author,count])=>{
            const oil=JSON.parse(sessionStorage.getItem('pleamar:aula:1'))?.oil;
            return oil && oil.ops.length===count && (oil.signature?.name||null)===author;
        },[name,n]);
        const name=()=>f().evaluate(()=>window.__taller.ui.signatureState()?.name||null);
        const paint=async(author,direction,count)=>{
            await f().focus('#gl');for(const key of ['Space',direction,direction,'Space']) await p.keyboard.press(key);
            await f().click('#firmar');await f().fill('#autor',author);await f().click('#firma-ok');await save([author,count]);
        };
        await p.click('#take');await p.waitForSelector('#paint:not(.off)');
        await f().click('[data-tool=pastel]');await paint('A','ArrowLeft',1);
        await f().click('#abrir-mas');await f().click('#abrir-nueva');await f().click('button[data-ground=papel]');
        await save([null,2]);await resume();assert.equal(await name(),null);
        await paint('B','ArrowRight',3);await resume();assert.equal(await name(),'B');
        for(let i=0;i<2;i++)await f().click('#deshacer');
        assert.equal(await name(),'A');await save(['A',1]);await resume();assert.equal(await name(),'A');
        for(let i=0;i<2;i++)await f().click('#rehacer');
        assert.equal(await name(),'B');assert.deepEqual(p.problems,[]);
    },
    async 'a second sculpture and its angle survive a return to the game from a recovered painting'(){
        const p=await open(desk,'aula/index.html?lang=es&modo=trazo');
        await p.waitForSelector('#take:enabled');
        let g=p.frames().find(f=>f.name()==='game')||p.frames()[1];
        const r=await g.evaluate(()=>({dx:ax/.64*S,dy:ay/.64*S,p:canvas.getBoundingClientRect().toJSON()}));
        const box=await p.locator('#game').boundingBox();
        const x=box.x+r.p.x+r.p.width*.5+r.dx*.5,y=box.y+r.p.y+r.p.height*.45+r.dy*.5;
        await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x-r.dx,y-r.dy,{steps:5});await p.mouse.up();
        await g.click('#go');await g.focus('#scene');await p.keyboard.press('ArrowUp');
        const position=()=>g.evaluate(()=>[level,ax,ay,Array.from(joined)]);
        const before=await position();assert.equal(before[0],1);assert.deepEqual(before[3],[0]);
        await p.click('#take');await p.waitForSelector('#simple:not([hidden])');
        await p.waitForFunction(()=>document.activeElement===document.getElementById('back'));
        await p.focus('#paper');for(const k of ['Space','ArrowRight','Space'])await p.keyboard.press(k);
        const state=()=>p.evaluate(()=>JSON.parse(sessionStorage.getItem('pleamar:aula:1')));
        await p.waitForFunction(()=>!!sessionStorage.getItem('pleamar:aula:1'));const saved=await state();
        assert.equal(saved.title,'Vaivén');await p.reload();await p.click('#resumeDraft');await p.click('#back');
        g=p.frames().find(f=>f.name()==='game')||p.frames()[1];
        assert.deepEqual(await position(),before);await p.click('#take');await p.waitForSelector('#back:visible');
        assert.equal((await state()).title,'Vaivén');assert.deepEqual((await state()).pose,saved.pose);
        assert.equal((await state()).view===saved.view,true,'model PNG must not change');
        assert.deepEqual(p.problems,[]);
    },
    async 'a received angle unlocks the print only after three different pieces, from any start'(){
        for (const [first,lang] of [[2,'es'],[1,'pt'],[0,'en']]){
            const p=await open(desk,'?lang='+lang+'#vista='+(first+1)+',500,0');
            await p.focus('#scene');await p.keyboard.press('ArrowLeft');
            assert.equal(await done(p),true);
            for(let n=0;n<3;n++){
                assert.equal(await p.evaluate(()=>level),(first+n)%3);
                if(first===2 && n===1){
                    await p.reload();await p.waitForSelector('#scene');
                    assert.deepEqual(await p.evaluate(()=>[level,win,joined.size]),[0,true,2]);
                }
                assert.equal(await p.isVisible('#poster'),n===2);
                assert.equal(await p.textContent('#prompt'),await p.evaluate(i=>I[lang][i],n===2?7:6));
                assert.ok((await p.textContent('#stage')).endsWith((n+1)+' / 3'));
                if(n===2)break;
                await p.click('#go');
                const {dx,dy,rect}=await p.evaluate(()=>({dx:ax/.64*S,dy:ay/.64*S,rect:canvas.getBoundingClientRect().toJSON()}));
                const x=rect.left+rect.width*.5+dx*.5,y=rect.top+rect.height*.45+dy*.5;
                await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x-dx,y-dy,{steps:5});await p.mouse.up();
                assert.ok(await done(p));
            }
            await p.focus('#scene');await p.keyboard.press('Enter');
            await p.waitForSelector('#folio[open]');assert.equal(await p.locator('#print').evaluate(i=>i.naturalWidth),3000);
            await p.keyboard.press('Escape');await p.click('#go');
            assert.equal(await p.evaluate(()=>level),0);assert.ok(!(await p.isVisible('#poster')));
            assert.deepEqual(p.problems,[]);await p.context().close();
        }
    },
    async 'editable oil keeps its height and the undo and redo stack across navigation'() {
        const p=await open({viewport:{width:820,height:640},reducedMotion:'reduce'},'aula/index.html?lang=en');
        const f=()=>p.frames().at(-1), wait=()=>p.waitForSelector('#pair:not([hidden]):enabled');
        await p.click('#take');await wait();
        const stroke=async(tool,dir)=>{
            await f().click('[data-tool='+tool+']');await f().focus('#gl');
            for (const k of ['Space',dir,dir,dir,dir,'Space']) await p.keyboard.press(k);
        };
        const recorded=async n=>p.waitForFunction(expected=>{
            const q=JSON.parse(sessionStorage.getItem('pleamar:aula:1'))?.oil;
            return q && q.ops.length===expected;
        },n,{timeout:25000});
        const relief=async()=>f().evaluate(()=>{
            const t=window.__taller,d=t.serialize();let pigment=0,height=0;
            for(let i=0;i<d.hi.length;i+=4){
                pigment+=d.hi[i]+d.hi[i+1]+d.hi[i+2];
                height+=d.hi[i+3]*256+d.lo[i+3];
            }
            return {count:d.ops.length,height,pigment,tool:t.tool,undo:t.canUndo(),redo:t.canRedo()};
        });
        await stroke('oleo','ArrowRight');await recorded(1);
        await stroke('pastel','ArrowUp');await recorded(2);
        const before=await relief();
        assert.equal(before.count,2);assert.ok(before.height>0);assert.ok(before.undo);
        const restart=async()=>{await p.reload();await p.waitForSelector('#recoverDraft[open]');
            await p.click('#resumeDraft');await wait();await p.waitForFunction(()=>mode==='paint');};
        await restart(); const after=await relief();
        assert.ok(Math.abs(before.height-after.height)<=before.height*.015,JSON.stringify({before,after}));
        assert.equal(after.count,2);assert.equal(after.tool,'pastel');assert.ok(after.undo);
        await f().click('#deshacer');await recorded(1);
        const one=await relief();assert.ok(one.redo && one.undo && one.height>0);
        assert.notEqual(one.pigment,after.pigment);
        await restart();const resumed=await relief();assert.ok(resumed.redo && resumed.undo);
        await f().click('#rehacer');const again=await relief();
        assert.equal(again.count,2);assert.equal(again.redo,false);
        assert.ok(Math.abs(again.pigment-after.pigment)<=Math.max(30,after.pigment*.02));
        await f().click('#deshacer');await f().click('#deshacer');
        const blank=await relief();assert.equal(blank.count,0);assert.equal(blank.height,0);
        await f().click('#rehacer');await stroke('oleo','ArrowLeft');assert.equal((await relief()).redo,false);
        await p.click('#pair');await p.waitForSelector('#out[open]');assert.equal(await p.locator('#preview').evaluate(i=>i.naturalWidth),2400);
        assert.deepEqual(p.problems,[]);
    },
    async 'lost WebGL on resume and corrupt native texture both use the saved flat proof'() {
        const p=await open({viewport:{width:640,height:480},reducedMotion:'reduce'},'aula/index.html?lang=pt');
        await p.click('#take');await p.waitForSelector('#pair:not([hidden]):enabled');
        const f=p.frames().at(-1);await f.focus('#gl');
        for (const k of ['Space','ArrowLeft','Space']) await p.keyboard.press(k);
        await p.waitForFunction(()=>JSON.parse(sessionStorage.getItem('pleamar:aula:1'))?.oil);
        const saved=await p.evaluate(()=>sessionStorage.getItem('pleamar:aula:1'));
        // Reload once before injecting the damaged copy. This makes a late
        // checkpoint from the original studio unable to replace the test input.
        await p.reload();await p.waitForSelector('#recoverDraft[open]');
        for(const broken of [true,false]){
            await p.evaluate(([s,b])=>{const item=JSON.parse(s);if(b)item.oil.surface='bad';sessionStorage.setItem('pleamar:aula:1',JSON.stringify(item));},[saved,broken]);
            await p.reload();await p.waitForSelector('#recoverDraft[open]');
            // Install the unavailable-context fixture IN the isolated studio
            // before any scripts run, even when Chrome gives srcdoc its own process.
            await p.evaluate(b=>{
                window.signals=[];
                window.addEventListener('message',e=>{if(e.source===paint.contentWindow)window.signals.push(e.data?.clase);});
                if(!b){
                    const original=framePage;
                    framePage=id=>{
                        const html=original(id);
                        return id!=='srcTaller'?html:html.replace('<head>', '<head><script>const nativeContext=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return /webgl/.test(type)?null:nativeContext.call(this,type,...args);};</script>');
                    };
                }
            },broken);
            await p.click('#resumeDraft');
            await p.waitForFunction(()=>mode!=='play');
            assert.equal(await p.evaluate(()=>mode),'simple',JSON.stringify(await p.evaluate(()=>signals)));
            assert.ok(await p.evaluate(b=>signals.includes(b?'taller':'simple'),broken));
            await p.waitForSelector('#simple:not([hidden])');await p.click('#pair');await p.waitForSelector('#out[open]');
            assert.equal(await p.locator('#preview').evaluate(i=>i.naturalWidth),2400);
        }
        assert.deepEqual(p.problems,[]);
    },


    async 'shared fallback cannot read, replace or erase a previous class in the same tab'() {
        const p=await open(phone,'aula/index.html?lang=es&modo=trazo');
        const stroke=async()=>{await p.click('#take');await p.waitForSelector('#simple:not([hidden])');await p.focus('#paper');for(const k of ['Space','ArrowRight','Space'])await p.keyboard.press(k)};
        const draft=()=>p.evaluate(()=>sessionStorage.getItem('pleamar:aula:1'));
        await stroke();await p.waitForFunction(()=>sessionStorage.getItem('pleamar:aula:1'));const original=await draft();
        await p.addInitScript(()=>{const real=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(v,...a){return /webgl/.test(v)?null:real.call(this,v,...a)}});
        await p.goto(base+'taller.html?lang=pt&shared=1');await p.click('#trazo-alternativo');
        await p.waitForSelector('#take:enabled');assert.equal(new URL(p.url()).searchParams.get('shared'),'1');
        assert.equal(await p.isVisible('#recoverDraft'),false);await stroke();await p.waitForTimeout(500);
        await p.click('#pair');await p.waitForSelector('#out[open]');await p.click('#return');
        await p.click('#help');await p.click('#finishClass');await Promise.all([p.waitForEvent('load'),p.click('#erase')]);
        await p.waitForSelector('#take:enabled');assert.ok(!await p.isVisible('#recoverDraft'));assert.ok(original && original===await draft());
        await p.goto(base+'aula/index.html?lang=es');await p.waitForSelector('#recoverDraft[open]');assert.deepEqual(p.problems,[]);
    },
    async 'painted and signed pastel survives a full size diptych and a later write failure'() {
        const p=await open({viewport:{width:860,height:620},reducedMotion:'reduce'},'aula/index.html?lang=es');
        await p.click('#take');await p.waitForSelector('#pair:enabled:not([hidden])');
        const f=p.frames().at(-1);
        await f.click('[data-tool=pastel]');await f.focus('#gl');
        for(const k of ['Space','ArrowRight','ArrowRight','ArrowUp','ArrowUp','Space'])await p.keyboard.press(k);
        await f.click('#firmar');assert.equal(await f.isVisible('#rememberRow'),false);await f.fill('#autor','Prueba');await f.click('#firma-ok');
        await p.waitForFunction(()=>sessionStorage.getItem('pleamar:aula:1'));
        await p.click('#pair');await p.waitForSelector('#out[open]');await p.click('#return');
        await p.waitForFunction(()=>!!sessionStorage.getItem('pleamar:aula:1'));
        const width=await p.evaluate(async()=>{const i=new Image();i.src=JSON.parse(sessionStorage.getItem('pleamar:aula:1')).art;await i.decode();return i.naturalWidth});
        assert.ok(width>0&&width<=1500);
        await p.evaluate(()=>{Storage.prototype.setItem=()=>{throw new DOMException('full','QuotaExceededError')};commitDraft()});
        assert.ok(await p.evaluate(()=>sessionStorage.getItem('pleamar:aula:1')!==null));
        await p.reload();await p.waitForSelector('#recoverDraft[open]');await p.click('#resumeDraft');
        await p.waitForFunction(()=>mode==='paint');
        const state=await p.frames().at(-1).evaluate(()=>{const t=window.__taller;return [t.serialize().signature.name,t.tool,t.canUndo()];});
        assert.deepEqual(state,['Prueba','pastel',true]);assert.deepEqual(p.problems,[]);
    },
    async 'an angle by message, three languages, private tabs and no clipboard'(){
        for (const lang of ['es','pt','en']) {
            const p=await open({...phone,viewport:{width:320,height:568}},'?lang='+lang+'&utm_source=whatsapp#vista=2,4330,-2050');
            assert.deepEqual(await p.evaluate(()=>[level,ax,ay,win]),[1,.433,-.205,false]);
            assert.ok(await fits(p));
            await p.focus('#scene'); await p.keyboard.press('ArrowRight');
            await p.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true});});
            await p.click('#give');await p.waitForSelector('#anglePreview:visible');
            assert.equal(await p.evaluate(()=>document.querySelector('#anglePreview').naturalWidth),1050);
            await p.click('#copyView');await p.waitForSelector('#manualView:visible');const link=await p.inputValue('#manualView');
            assert.equal(link,base+'?lang='+lang+'#vista=2,4830,-2050');
            await p.click('#returnView');
            const q=await open(desk,link.slice(base.length));assert.deepEqual(await q.evaluate(()=>[level,ax,ay,lang,win]),[1,.483,-.205,lang,false]);
            await q.goto(base+'?lang='+lang+'#vista=3,0,0');await q.reload();assert.equal(await q.evaluate(()=>level),0);
            assert.deepEqual(p.problems,[]);assert.deepEqual(q.problems,[]);
            await p.context().close();await q.context().close();
        }
    },
    async 'frame and paper have the full usable width at high density'(){
        const p=await open({...phone,viewport:{width:390,height:844},deviceScaleFactor:3},'aula/index.html?lang=pt');
        await p.waitForSelector('#take:enabled');
        const game=p.frames()[1];
        await game.waitForFunction(()=>Math.abs(innerWidth-390)<=2);
        await p.click('#take');await p.waitForSelector('#pair:enabled:not([hidden])');
        const studio=p.frames().at(-1);
        await studio.waitForFunction(()=>window.__taller?.cssRect.width>260);
        await p.setViewportSize({width:844,height:390});await studio.waitForFunction(()=>Math.abs(innerWidth-844)<=3);
        await p.setViewportSize({width:390,height:844});await studio.waitForFunction(()=>Math.abs(innerWidth-390)<=2&&window.__taller.cssRect.width>260);
        assert.deepEqual(p.problems,[]);
    },

    async 'manual brush both ways survives reload, copied address and unrelated parameters'() {
        const p = await open(phone, 'aula/index.html?lang=es&from=visita#sala');
        const ready = page => page.waitForSelector('#take:not([disabled])');
        for (const on of [true, false]) {
            await ready(p); await p.click('#help');
            const details = p.locator('details summary').first();
            if (!(await p.locator('#lite').isVisible())) await details.click();
            await p.click('#lite'); await p.click('#dismiss');
            const u = new URL(p.url());
            assert.equal(u.searchParams.get('from'),'visita'); assert.equal(u.hash,'#sala');
            assert.equal(u.searchParams.get('modo'), on ? 'trazo' : null);
            assert.equal(new URL(await p.locator('#langs [lang=en]').getAttribute('href')).hash, '#sala');
            await p.reload(); await ready(p);
            const q = await open({ ...phone, locale:'fr-FR' }, u.href.slice(base.length));
            await ready(q);
            for (const page of [p,q]) {
                assert.equal(await page.isChecked('#lite'),on);
                assert.equal((await page.textContent('#take')).includes('trazo simple'),on);
            }
            await q.click('#take');
            await q.waitForSelector(on ? '#simple:not([hidden])' : '#paint:not(.off)', { timeout: 40000 });
            assert.equal(await q.isVisible('#simple'), on);
            assert.deepEqual(q.problems, []); await q.context().close();
        }
        assert.deepEqual(p.problems, []);
    },
    async 'legacy fragment is removed after opting out'() {
        const p = await open(phone, 'aula/index.html?lang=pt#trazo');
        await p.waitForSelector('#take:not([disabled])'); assert.equal(await p.isChecked('#lite'),true);
        await p.click('#help'); await p.locator('details summary').first().click(); await p.click('#lite');
        assert.equal(new URL(p.url()).hash, ''); await p.reload(); await p.waitForSelector('#take:not([disabled])');
        assert.equal(await p.isChecked('#lite'), false); assert.deepEqual(p.problems, []);
    },
    async 'Portuguese simple brush is localized before any embedded project arrives'() {
        const c = await browser.newContext({ ...phone, locale:'en-US' }), p = await c.newPage();
        const data = fs.readFileSync(path.join(root,'aula/index.html'),'utf8').split('<script type="text/plain" id="srcGame">')[0];
        await p.route('**/aula/index.html*', r => r.fulfill({ contentType: 'text/html; charset=utf-8', body: data }));
        await p.goto(base + 'aula/index.html?lang=pt&modo=trazo');
        assert.match(await p.innerText('#opening'), /Preparando o traço simples/);
        assert.equal(await p.getAttribute('html','lang'),'pt');
        assert.ok(await p.evaluate(() => document.getElementById('studio').inert));
        assert.equal(await p.evaluate(() => getComputedStyle(document.getElementById('studio')).visibility), 'visible', 'Chrome stops the frames inside a hidden studio and the class never opens');
        assert.ok(await p.isDisabled('#take'));
        assert.doesNotMatch(await p.innerText('body'), /Del metal al cuadro/);
    },
    async 'the simple brush and named ink control open on compact WebKit layouts'() {
        for (const [width,height] of [[320,568],[375,748],[640,360],[641,360]]) {
            const p=await open({...phone, viewport:{width,height}}, 'aula/index.html?lang=es&modo=trazo');
            await p.click('#take'); await p.waitForSelector('#simple:not([hidden])');
            const ink=p.getByLabel('Tinta',{exact:true});
            assert.ok(await ink.isVisible());
            assert.ok(await ink.evaluate(e => parseFloat(getComputedStyle(e.parentNode).fontSize)>0));
            assert.ok(await fits(p)); assert.deepEqual(p.problems, []); await p.context().close();
        }
    },
    async 'resume a class after reload with its model and the right brush, then end the class'() {
        for(const [lang,trazo] of [['es',true],['pt',false]]) {
            const p=await open(phone,'aula/index.html?lang='+lang+(trazo?'&modo=trazo':''));
            await p.click('#take'); await p.waitForSelector('#pair:not([hidden]):enabled',{timeout:40000});
            if (trazo) {
                await p.focus('#paper'); await p.keyboard.press('Space');
                await p.keyboard.press('ArrowRight'); await p.keyboard.press('Space');
            } else {
                const studio=p.frames().find(f=>f.name()==='paint')||p.frames().at(-1);
                await studio.waitForFunction(()=>!!window.__taller && window.__taller.cssRect.width>0 && !document.getElementById('opening'));
                await studio.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))));
                const r=await studio.evaluate(()=>window.__taller.cssRect), box=await p.locator('#paint').boundingBox();
                const x=box.x+r.left+r.width*.3, y=box.y+r.top+r.height*.5;
                await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+.3*r.width,y,{steps:12});await p.mouse.up();
                await studio.waitForFunction(()=>window.__taller.canUndo());
            }
            await p.waitForFunction(flat=>{const q=JSON.parse(sessionStorage.getItem('pleamar:aula:1'));return q && (flat || q.oil?.ops?.length>0);},trazo,{timeout:30000});
            const title=await p.textContent('#step');
            await p.reload();await p.waitForSelector('#recoverDraft[open]');
            assert.equal(await p.isVisible('#simple'),false);
            await p.click('#resumeDraft');await p.waitForFunction(s=>mode===s,trazo?'simple':'paint');
            assert.equal(await p.textContent('#step'),title);
            if(trazo) assert.equal(await p.isChecked('#trace'),false); else assert.equal(await p.frames().at(-1).evaluate(()=>window.__taller.canUndo()),true);
            if(trazo) assert.ok(await p.evaluate(()=>document.getElementById('paper').getContext('2d').getImageData(750,500,1,1).data[1]<150));
            await p.click('#pair'); await p.waitForSelector('#out[open]');
            assert.equal(await p.evaluate(()=>document.getElementById('preview').naturalWidth),2400);
            await p.click('#return'); await p.click('#help');
            await p.click('#finishClass'); await p.click('#stay');
            assert.ok(await p.evaluate(()=>!!sessionStorage.getItem('pleamar:aula:1')));
            await p.click('#finishClass');
            await Promise.all([p.waitForEvent('load'),p.click('#erase')]);
            await p.waitForSelector('#take:enabled');
            assert.equal(await p.evaluate(()=>sessionStorage.getItem('pleamar:aula:1')),null);
            assert.ok(!await p.isVisible('#recoverDraft'));assert.deepEqual(p.problems,[]);await p.context().close();
        }
    },
    async 'the print studio is reachable immediately and carries each translated title into its proof'() {
        for (const [lang,names] of [['es',['Órbita','Vaivén','Resaca']],['pt',['Órbita','Balanço','Ressaca']],['en',['Orbit','Sway','Backwash']]]) {
            const p=await open({...phone,viewport:{width:320,height:568}},'index.html?lang='+lang);
            const anchor=p.locator('#studioLink'), pos=await anchor.boundingBox();
            assert.ok(pos && pos.y+pos.height<568 && pos.height>=44 && await fits(p));
            await anchor.click();await p.waitForSelector('#wall figure');
            assert.equal(new URL(p.url()).searchParams.get('lang'),lang);
            assert.deepEqual(await p.locator('#tabs button').allTextContents(),names);
            assert.deepEqual(await p.locator('#wall em').allTextContents(),names);
            // Check what actually goes on the 3600px print, independently of the image description.
            const [light,label]={es:['morning','Mañana'],pt:['sunset','Poente'],en:['night','Night']}[lang];
            await p.click('[data-t="'+light+'"]');
            await p.evaluate(()=>{
                window.inkWords=[];
                const fill=CanvasRenderingContext2D.prototype.fillText;
                CanvasRenderingContext2D.prototype.fillText=function(word,...args){
                    if(this.canvas.width===3600 && this.canvas.height===1800) window.inkWords.push(word);
                    return fill.call(this,word,...args);
                };
            });
            await p.click('#print'); await p.waitForSelector('#proof[open]',{timeout:60000});
            const alt=await p.getAttribute('#preview','alt'), words=await p.evaluate(()=>window.inkWords);
            for(const name of names) assert.ok(alt.includes(name) && words.includes(name));
            assert.ok(alt.includes(label) && words.some(t=>t.endsWith('·      '+label)),JSON.stringify(words));
            assert.deepEqual(p.problems,[]);await p.context().close();
        }
    },
    async 'a full tab does not block ink or export and a blank sheet discards the old proof'() {
        const p=await open(phone,'aula/index.html?lang=en&modo=trazo');
        await p.click('#take'); await p.waitForSelector('#simple:not([hidden])');
        const line=async()=>{await p.focus('#paper'); await p.keyboard.press('Space'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Space'); };
        await line();
        await p.waitForFunction(()=>!!sessionStorage.getItem('pleamar:aula:1'));
        await p.click('#blank');
        await p.waitForFunction(()=>sessionStorage.getItem('pleamar:aula:1')===null);
        await p.evaluate(()=>{ Storage.prototype.setItem=()=>{throw new DOMException('full','QuotaExceededError')}; });
        await line();
        await p.waitForFunction(()=>document.getElementById('status').textContent.includes('could not keep a copy'));
        await p.click('#pair'); await p.waitForSelector('#out[open]');
        assert.deepEqual(p.problems,[]);
    },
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
            assert.equal(await game.isVisible('#meter'),false);assert.doesNotMatch(await game.textContent('#prompt'),/100/);
            await game.focus('#scene');await p.keyboard.press('ArrowLeft');
            assert.match(await game.textContent('#turnFeedback'),/^(El hueco|The gap|O vão)/);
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
        const {pathToFileURL}=require('node:url');
        for(const [lang,file] of [['es','guia.pdf'],['pt','guia-pt.pdf'],['en','guide-en.pdf']]){
            await p.goto(pathToFileURL(path.join(root,'aula/index.html')).href+'?lang='+lang);
            await p.click('#help');
            assert.equal(await p.getAttribute('#sheet','href'),null);
            assert.ok((await p.textContent('#sheet')).includes(file));
        }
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
        const change = async (p, to) => {
            await p.click('#help');
            const link=p.locator('#langs [lang='+to+']');
            assert.equal(new URL(await link.getAttribute('href')).searchParams.get('lang'),to);
            // Wait for the native dialog to be painted over the cross-process frame.
            await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
            await Promise.all([p.waitForURL((u)=>u.searchParams.get('lang')===to,{waitUntil:'domcontentloaded'}),link.tap()]);
            await p.waitForSelector('html[lang="'+to+'"] #take:enabled',{timeout:20000});
        };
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
    browser = await require('./launch.cjs')(process.argv.includes('--webkit') ? 'webkit' : process.argv.includes('--chrome') ? 'chrome' : 'shell');
    let failed = 0;
    for (const [name, run] of Object.entries(tests)) {
        if (only && !name.includes(only)) continue;
        try { await run(); console.log('ok     ' + name); } catch (e) { failed += 1; console.log('NOT OK ' + name + '\n       ' + String(e.stack || e).split('\n').slice(0, 6).join('\n       ')); }
        for (const c of browser.contexts()) await c.close();
    }
    await browser.close(); server.close(); process.exit(failed ? 1 : 0);
})();
