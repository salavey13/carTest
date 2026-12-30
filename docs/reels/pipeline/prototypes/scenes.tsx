/** @jsx h
 * Reel compiler prototype: deterministic SVG screen overlay.
 * No React/Remotion dependency. Render the returned SVG above a screen capture.
 */
type Child = string | number | null | undefined;
type Props = Record<string, string | number | undefined>;
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]!));
function h(tag: string, props: Props | null, ...children: Child[]): string {
  const attrs = Object.entries(props ?? {}).filter(([,v]) => v !== undefined)
    .map(([k,v]) => ' '+k+'="'+esc(String(v))+'"').join('');
  return '<'+tag+attrs+'>'+children.filter(v=>v!=null).join('')+'</'+tag+'>';
}
declare namespace JSX {
  interface Element extends String {}
  interface IntrinsicElements { [name: string]: Props; }
}
const clamp = (x:number) => Math.max(0,Math.min(1,x));
const ease = (x:number) => 1-Math.pow(1-clamp(x),3);
export const W=1080, H=1920, FPS=30, DURATION=6;
export const demoBeats=[0.6,1.8,3.0,4.2,5.4];
export function renderOverlay(t:number, beats=demoBeats):string {
  const b=beats.reduce((a,v)=>Math.max(a,Math.exp(-Math.max(0,t-v)*8)*(t>=v?1:0)),0);
  const titleIn=ease((t-0.65)/0.35);
  const titleOut=1-ease((t-2.65)/0.3);
  const reveal=ease((t-3.05)/0.55);
  const exit=1-ease((t-5.65)/0.35);
  const lines=Array.from({length:18},(_,i)=>{
    const y=120+i*96;
    const dx=Math.sin(t*2+i*.65)*16*b;
    return <path d={'M0 '+y+' L1080 '+(y+dx)} stroke="#e1ff01" stroke-width={i%4===0?2:1} opacity={.06+.13*b}/>;
  }).join('');
  return <svg xmlns="http://www.w3.org/2000/svg" width={W} height={H} viewBox="0 0 1080 1920">
    <g opacity={exit}>
      <rect x={32} y={32} width={1016} height={1856} rx={30} fill="none" stroke="#e1ff01" stroke-width={2} opacity={.2+.35*b}/>
      {lines}
      <g transform={'translate(70 230) translate(0 '+((1-titleIn)*55)+') scale('+titleIn+')'} opacity={titleIn*titleOut}>
        <rect x={0} y={-115} width={710} height={145} fill="#111111" opacity={.76}/>
        <text x={20} y={0} font-family="DejaVu Sans" font-size={94} font-weight="900" fill="#ffffff">САЙТ ЕСТЬ.</text>
        <rect x={0} y={45} width={800} height={145} fill="#111111" opacity={.76}/>
        <text x={20} y={150} font-family="DejaVu Sans" font-size={88} font-weight="900" fill="#e1ff01">А ДАЛЬШЕ?</text>
      </g>
      <g opacity={reveal} transform={'translate(0 '+((1-reveal)*70)+')'}>
        <rect x={70} y={1340} width={940} height={260} rx={22} fill="#111111" opacity=".8"/>
        <text x={110} y={1430} font-family="DejaVu Sans" font-size={54} font-weight="900" fill="#ffffff">НЕ ПРОСТО САЙТ.</text>
        <text x={110} y={1525} font-family="DejaVu Sans" font-size={62} font-weight="900" fill="#e1ff01">СИСТЕМА В ДЕЙСТВИИ.</text>
        <rect x={70} y={1640} width={940*clamp((t-3.2)/2.2)} height={4} fill="#e1ff01"/>
      </g>
      <circle cx={540} cy={960} r={40+65*b} fill="none" stroke="#e1ff01" stroke-width={2} opacity={.18*b}/>
    </g>
  </svg>;
}
export function htmlAt(t:number, capture:string):string {
  return '<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;background:#111}main{position:relative;width:540px;height:960px;margin:auto}img,svg{position:absolute;width:100%;height:100%;object-fit:cover;inset:0}</style><main><img src="'+esc(capture)+'" alt="">'+renderOverlay(t)+'</main>';
}
