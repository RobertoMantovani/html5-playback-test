import {scegli,areaUtile,hints,CONFIG_UHD} from './natale2026-scelta.mjs';
const get=id=>document.getElementById(id);
const [stage,film,cover,art,bar,pause,audio,full,status]=
  ['stage','film','cover','copertina','controls','pause','audio','full','status'].map(get);
const file=Object.freeze({
  balanced:stage.dataset.balanced,
  uhd:stage.dataset.uhd
});
const conn=navigator.connection;
let changed=false,decode=null,source=null,started=false,hide=0,busy=false;
const fullscreen=Boolean(document.fullscreenEnabled&&stage.requestFullscreen);
full.hidden=!fullscreen;
function capaceSchermo() {
  const r=stage.getBoundingClientRect();
  return areaUtile(r.width,r.height,window.devicePixelRatio,window.matchMedia('(pointer: fine) and (hover: hover)').matches);
}
const onChange=()=>{changed=true;};
conn?.addEventListener?.('change',onChange);
let decodeStarted=false;
function verificaDecodifica(){
  if(decodeStarted||source!==null||!capaceSchermo())return;
  decodeStarted=true;
  try {
    const mc=navigator.mediaCapabilities;
    if(typeof mc?.decodingInfo==='function')mc.decodingInfo(CONFIG_UHD)
      .then(v=>{if(source===null)decode=v;})
      .catch(()=>{});
  } catch {}
}
verificaDecodifica();
window.addEventListener('resize',verificaDecodifica);
function report(m){status.textContent=m;status.hidden=!m;}
function reveal() {
  stage.classList.add('show');
  clearTimeout(hide);
  hide=setTimeout(()=>{
    if(!film.paused&&!document.activeElement?.matches(':focus-visible'))stage.classList.remove('show');
  },1800);
}
function sync() {
  pause.textContent=film.paused?'▶':'Ⅱ';
  pause.setAttribute('aria-label',film.paused?'Riprendi':'Pausa');
  audio.textContent=film.muted?'♪̸':'♪';
  audio.setAttribute('aria-label',film.muted?'Attiva audio':'Disattiva audio');
  audio.setAttribute('aria-pressed',String(film.muted));
  full.setAttribute('aria-label',document.fullscreenElement?'Esci da schermo intero':'Schermo intero');
}
function pick() {
  try {
    const url=new URL(art.currentSrc||art.src,location.href);
    const entries=url.origin===location.origin ? performance.getEntriesByName(url.href,'resource') : [];
    return scegli({area:capaceSchermo(), decode, entry:entries.at(-1),coverURL:url.href,
      now:performance.now(),hints:{...hints(conn),changed,
        economy:hints(conn).economy||window.matchMedia('(prefers-reduced-data: reduce)').matches}});
  } catch {return 'balanced';}
}
window.addEventListener('pageshow',e=>{if(e.persisted&&!source)changed=true;});
cover.addEventListener('click',()=>{
  if (busy||started) return;
  busy=true;
  report('');
  if(source===null){
    source=pick();
    conn?.removeEventListener?.('change',onChange);
    window.removeEventListener('resize',verificaDecodifica);
    film.src=file[source];
    film.preload='auto';
  }
  film.hidden=false;
  film.muted=false;film.defaultMuted=false;
  // No wait, network preflight or await before play(): it runs inside the gesture.
  const fail=()=>{
    busy=false;film.hidden=true;
    report('Riproduzione non riuscita. Riprova dalla copertina oppure ricarica la pagina.');
  };
  try { Promise.resolve(film.play()).then(()=>{
    busy=false;started=true;cover.hidden=true;bar.hidden=false;sync();
  },fail); } catch {fail();}
});
pause.addEventListener('click',()=>{
  if(film.paused) {try {Promise.resolve(film.play()).catch(()=>report('Ripresa non riuscita.'));}catch{report('Ripresa non riuscita.');}}
  else film.pause();
  sync();reveal();
});
audio.addEventListener('click',()=>{film.muted=!film.muted;sync();reveal();});
full.addEventListener('click',()=>{
  try{
    const p=document.fullscreenElement?document.exitFullscreen():stage.requestFullscreen();
    Promise.resolve(p).catch(()=>report('Schermo intero non disponibile.'));
  }catch{report('Schermo intero non disponibile.');}
});
for(const k of ['play','pause','playing','volumechange'])film.addEventListener(k,sync);
for(const k of ['pointermove','pointerdown','focusin','focusout'])stage.addEventListener(k,()=>{if(started)reveal();});
document.addEventListener('fullscreenchange',sync);
film.addEventListener('error',()=>{if(started)report('Riproduzione interrotta. Ricarica la pagina per iniziare una nuova visione.');});
sync();
cover.disabled=false;
