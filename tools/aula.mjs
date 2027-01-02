// Builds aula/index.html, one file that works offline, from tools/aula.html, tools/words.mjs, index.html and taller.html.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { WORDS, INSIDE } from './words.mjs';

const at = (p) => new URL('../' + p, import.meta.url), read = (p) => readFileSync(at(p), 'utf8');
const json = (d) => JSON.stringify(d).replace(/</g, '\\u003c');
function swap(html, pairs) {
    for (const [a, b] of pairs) { if (html.split(a).length !== 2) throw new Error('expected once: ' + a.slice(0, 80)); html = html.replace(a, () => b); }
    return html;
}
const cut = (html, from, to, by = '') => { const i = html.indexOf(from), j = html.indexOf(to, i); if (i < 0 || j < 0) throw new Error('not found: ' + from); return html.slice(0, i) + by + html.slice(j); };

/* Pleamar, asked by the classroom for the view on screen */
function game() {
    let html = read('index.html').replace(/<link rel="canonical"[^>]*>\n|<meta (?:property|name)="(?:og|twitter)[^>]*>\n/g, '');
    // A classroom stays local. Do not include a hand-off dialog or share handlers.
    html = cut(html, '<dialog id="relay"', '<dialog id="about"');
    html = cut(html, 'function openAngle(){', 'if(!c||!sky){');
    html = cut(html, ' if ($(\'give\')) {\n  setupRelay();', " if(typeof ResizeObserver");
    html = cut(html, " if ($(\'give\')) {\n  $('give').hidden", ' for(const [id,txt]');
    html = html.replace(/<button id="give"[^>]*>[^<]*<\/button>/, '');
    html = cut(html, '<p id="more">', '<p class="credit">');
    html = cut(html, ' · <a href="https://github.com', '</p>');
    html = html.replace(/<a id="studioLink"[\s\S]*?<\/a>/, '').replace(/<a id="crear"[\s\S]*?<\/a>/, '').replace(/<a id="aula"[\s\S]*?<\/a>/, '');
    html = html.replaceAll(' autofocus', '').replace("$('about').showModal()", "$('about').showModal();$('abouttitle').focus()").replace("$('folio').showModal();", "$('folio').showModal();$('printtitle').focus();");   // a frame may not take the focus on its own
    return swap(html, [
        ['</style></head>', `/* inside the classroom the viewport is shorter, and the class picks the language */
#lang,#meter{display:none!important}
#prompt{text-wrap:balance}
@media(max-height:440px){#dock{margin-top:115px}}
@media(min-width:481px) and (max-height:410px){
 footer{grid-template-columns:minmax(78px,1fr) minmax(131px,30%) minmax(max-content,1fr);align-items:center;gap:6px}
 #meter{grid-area:auto}
 #dock{margin-top:clamp(68px,calc(100dvh - 171px),115px);gap:4px}
 #reading{font-size:.84rem}h2{font-size:1.44rem}:root{--g:14px}#prompt{max-width:90vw}.acts{gap:5px}
}
@media(min-width:481px) and (max-width:535px) and (max-height:410px){.pill,#poster:not([hidden])~#go{padding:7px;font-size:.87rem}}
</style></head>`],
        ["let lang=new URLSearchParams(location.search).get('lang')||navigator.language.slice(0,2);", "let lang='__LANG__';\nconst CLASS=" + json(INSIDE) + '[lang];'],
        [":w[p>=87?19:2]", ':CLASS.lesson[level]'],
        ["const message=feedbackCopy[lang]", "const message=CLASS.gap"],
        ["message+'. '+I[lang][1]+' '+score(ax,ay)+'%.'", "message"],
        [/\$\('crear'\)\.(?:textContent|href)=[^;]*;(?:\$\('crear'\)[^;]*;)?/.exec(html)[0], ''],
        ['\n</script></body></html>', `
// The chosen angle again, always 3:2, without controls or guide
function view(){
 const state=[c,bg,sky,W,H,X,Y,S,R,frame,sceneDirty,guide,stamp],out=document.createElement('canvas');
 try{
  bg=document.createElement('canvas');W=out.width=bg.width=1500;H=out.height=bg.height=1000;
  c=out.getContext('2d');sky=bg.getContext('2d');X=750;Y=477;S=227;R=1;guide=false;sceneDirty=true;stamp=null;
  renderScene();return out
 }finally{[c,bg,sky,W,H,X,Y,S,R,frame,sceneDirty,guide,stamp]=state}
}
window.addEventListener('message',e=>{
 if(e.source!==parent||!e.data)return;
 if(e.data.clase==='situar'){
  const s=e.data.pose,valid=k=>Number.isInteger(k)&&k>=0&&k<3;
  if(!s||!valid(s.piece)||!Number.isFinite(s.x)||!Number.isFinite(s.y)||
      Math.abs(s.x)>1.45||Math.abs(s.y)>1||!Array.isArray(s.done)||s.done.length>3||!s.done.every(valid))return;
  joined.clear();
  start(s.piece);
  for(const k of s.done)if(k!==level)joined.add(k);
  ax=s.x;ay=s.y;
  win=score(ax,ay)===100;
  if(win)joined.add(level);
  guide=!win && s.hint===true;
  if(!win)lastGap=[ax,ay];
  sceneDirty=true;ui();return;
 }
 if(e.data.clase!=='tomar')return;
 const pose={piece:level,x:ax,y:ay,done:Array.from(joined),hint:guide};
 const id=e.data.id,titulo=I[lang][14+level],aviso=texto=>parent.postMessage({clase:'aviso',id,texto},'*');
 if(blocked()||drag||!$('fail').hidden)return aviso(CLASS.busy);
 try{view().toBlob(imagen=>imagen?.size?parent.postMessage({clase:'modelo',titulo,imagen,id,pose},'*'):aviso(CLASS.copy),'image/png')}catch{aviso(CLASS.copy)}
});
if(c&&sky)requestAnimationFrame(()=>parent.postMessage({clase:'lista'},'*'));
</script></body></html>`]
    ]);
}

/* Taller leaves storage to its host. The parent holds the editable history and a flat fallback only in the current tab. */
function studio() {
    const host = `<style>
#mas .idiomas,.own{display:none!important}
#calco{object-fit:contain}
#flota img{max-height:28vh;object-fit:contain}
#flota.big img{max-height:min(48vh,calc(100vh - var(--dockH) - 80px))}
#flota img:focus-visible{outline:3px solid ivory;outline-offset:1px}
#modelos .grid{grid-template-columns:1fr;justify-items:center}
#modelos .grid button{max-width:190px;width:100%;aspect-ratio:3/2}
#flota .x{width:30px;height:30px;right:-6px;top:-6px}
@media(max-width:420px){#flota{right:10px;top:50px!important}}
@media(orientation:portrait) and (max-height:600px){#flota:not(.big){width:25%;padding:2px}}
@media(orientation:landscape) and (max-height:520px){#flota{max-width:18vw}#flota.big{max-width:min(340px,calc(100vw - 290px))}}
</style>
<script>
(function () {
    var CLASS = ${json(INSIDE)}['__LANG__'], api, view, tell = function (d) { parent.postMessage(d, '*'); }, $ = function (id) { return document.getElementById(id); };
    var initialResolve, saveTicket = 0, classroomNote = __SHARED_NOTE__, classroomShared = !!classroomNote;
    window.TALLER_CONFIG = { lang: '__LANG__', name: 'Taller', place: '', home: '', filePrefix: 'taller', signature: null, intro: false, work: null, room: '', models: [], host: {
        aspect: 1.5,
        initial: function () {
            return new Promise(function (resolve) {
                initialResolve = resolve;
                tell({clase:'pedirSesion'});
            });
        },
        ready: function (a) {
            api = a;
            $('abrir-modelo').innerHTML = '<b></b><span></span>';
            $('abrir-modelo').firstChild.textContent = CLASS.model; $('abrir-modelo').lastChild.textContent = CLASS.modelSub;
            document.querySelector('#modelos .eyebrow').textContent = CLASS.from_; $('h-modelos').textContent = CLASS.yours;
            $('estado-guardado').textContent = classroomNote || CLASS.saveNote;
            var again = document.createElement('button'), pic = document.querySelector('#flota img');
            again.id = 'otra-vez'; again.setAttribute('aria-label', CLASS.show); again.innerHTML = '<img alt="">';
            again.onclick = function () { api.reference(view); $('cerrar-modelos').click(); };
            $('grid-modelos').appendChild(again);
            pic.tabIndex = 0; pic.setAttribute('role', 'button'); pic.setAttribute('aria-label', CLASS.grow);
            pic.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pic.click(); } };
            tell({ clase: 'taller', recovered: !!this.recovered });
        },
        changed: function (painted) {
            var ticket = ++saveTicket;
            if (!painted) { tell({ clase: 'respaldo', imagen: null }); return; }
            try {
                var oil = classroomShared ? Promise.resolve(null) : api.copy().catch(function () { return null; });
                api.picture(function (imagen) {
                    oil.then(function (state) {
                        if (imagen && ticket === saveTicket) tell({ clase: 'respaldo', imagen: imagen, oleo: state });
                    });
                }, 1500);
            } catch (e) { tell({ clase:'falloCopia' }); }
        },
        lost: function () { tell({ clase: 'perdido' }); },
        unsupported: function () { tell({ clase: 'simple' }); }
    } };
    window.addEventListener('message', function (e) {
        if (e.source !== parent || !e.data) return;
        if (initialResolve && e.data.clase === 'sesion') {
            initialResolve(classroomShared ? null : e.data.oleo);
            initialResolve = null; return;
        }
        if (!api) return;
        var d = e.data, no = function (texto) { tell({ clase: 'aviso', texto: texto, id: d.id }); };
        if (d.clase === 'referencia' && d.imagen instanceof Blob && d.imagen.type === 'image/png') {
            var old = view;
            view = URL.createObjectURL(d.imagen);
            $('flota').classList.remove('big');
            api.reference(view);
            $('otra-vez').firstChild.src = view;
            document.querySelector('#flota img').alt = d.titulo + ' · Pleamar';
            if (old) URL.revokeObjectURL(old);
        } else if (d.clase === 'volver' || d.clase === 'exportar') {
            if (window.__taller.painting) return no(CLASS.lift);
            if (api.busy()) return no(CLASS.close);
            if (d.clase === 'volver') return tell({ clase: 'listo', id: d.id });
            if (api.empty()) return no(CLASS.stroke);
            try { api.picture(function (imagen) { if (imagen && imagen.size) tell({ clase: 'cuadro', imagen: imagen, id: d.id }); else no(CLASS.fail); }); } catch (err) { no(CLASS.fail); }
        }
    });
}());
</script>
`;
    return swap(read('taller.html'), [['</head>\n<body>\n', '</head>\n<body>\n' + host]]);
}

export function build() {
    const base64 = (s) => Buffer.from(s, 'utf8').toString('base64');
    const words = 'const WORDS = ' + json(WORDS) + `;
const asked = [new URLSearchParams(location.search).get('lang'), (navigator.language || '').slice(0, 2)];
const lang = asked.find(l => Object.hasOwn(WORDS, l)) || 'es', t = WORDS[lang];
const sharedClass = new URLSearchParams(location.search).get('shared') === '1';
if (sharedClass) Object.assign(t,{keep:t.sharedKeep,private:t.sharedPrivate,finishClass:t.sharedEnd,finishHelp:t.sharedHelp,erase:t.sharedErase});
document.documentElement.lang = lang;
document.title = t.title + ' · Montepilatus';
for (const e of document.querySelectorAll('[data-t]')) e.innerHTML = t[e.dataset.t];   // our own sentences, from words.mjs
for (const [attr, key] of [['aria-label', 'ariaLabel'], ['title', 'title'], ['alt', 'alt']]) for (const e of document.querySelectorAll('[data-' + attr + ']')) e.setAttribute(attr, t[e.dataset[key]]);
for (const a of el('langs').children) if (a.lang === lang) a.setAttribute('aria-current', 'true');
el('sheet').href = { es: 'guia.pdf', en: 'guide-en.pdf', pt: 'guia-pt.pdf' }[lang];
if (location.protocol === 'file:') {
    const file = el('sheet').getAttribute('href');
    el('sheet').removeAttribute('href');
    el('sheet').removeAttribute('target');
    el('sheet').textContent = t.localSheet.replace('%s', file);
}`;
    return swap(read('tools/aula.html'), [['{{GAME}}', base64(game())], ['{{TALLER}}', base64(studio())], ['{{WORDS}}', words]]);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const html = build();
    writeFileSync(at('aula/index.html'), html);
    console.log(fileURLToPath(at('aula/index.html')), Math.round(html.length / 1024) + ' KB');
}
