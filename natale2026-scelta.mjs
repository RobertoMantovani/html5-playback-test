export const BALANCED = 'balanced', UHD = 'uhd';
export const UHD_MBPS = 9;
export const CONFIG_UHD = Object.freeze({
  type:'file',
  video:Object.freeze({contentType:'video/mp4; codecs="avc1.640033"',width:3840,height:2160,bitrate:5000000,framerate:30}),
  audio:Object.freeze({contentType:'audio/mp4; codecs="mp4a.40.2"',channels:'2',bitrate:192000,samplerate:48000})
});
const finite = n => typeof n === 'number' && Number.isFinite(n);
export function misuraCopertina(entry, url, now) {
  if (!finite(now) || !entry || entry.name !== url || entry.initiatorType !== 'img') return null;
  if (entry.deliveryType || entry.workerStart>0 || entry.redirectStart>0 || entry.redirectEnd>0) return null;
  if (finite(entry.responseStatus) && entry.responseStatus!==200) return null;
  const {encodedBodySize:b,transferSize:x,fetchStart:start,responseStart:response,responseEnd:end} = entry;
  if (![b,x,start,response,end].every(finite) || b<512000 || x<b ||
      start<0 || response<start || end<=response || end-start<50 || now<end || now-end>15000) return null;
  const rate = b * 8 / (1000 * (end-start));
  return finite(rate) ? rate : null;
}
export function hints(connection) {
  if (!connection) return {economy:false,weak:false,changed:false,unknown:true};
  const {saveData,effectiveType,downlink}=connection;
  return {economy:saveData===true,
    weak:(typeof effectiveType==='string' && effectiveType!=='4g') || (finite(downlink)&&downlink<UHD_MBPS),
    changed:false,unknown:typeof saveData!=='boolean'||typeof effectiveType!=='string'||!finite(downlink)};
}
export function areaUtile(width,height,dpr,fine) {
  const w=Math.min(width,height*16/9),h=w*9/16;
  return fine===true && [width,height,dpr,w,h].every(finite) && dpr>0 &&
    w>=1280 && h>=720 && w*dpr>=2560 && h*dpr>=1440;
}
export function scegli(s) {
  if (!s.area || !s.hints || s.hints.unknown!==false || s.hints.economy || s.hints?.weak || s.hints?.changed) return BALANCED;
  if (s.decode?.supported!==true || s.decode?.smooth!==true || s.decode?.powerEfficient!==true) return BALANCED;
  const mbps=misuraCopertina(s.entry,s.coverURL,s.now);
  return mbps!==null && mbps>=UHD_MBPS ? UHD : BALANCED;
}
