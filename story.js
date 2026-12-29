(() => {
'use strict';
const one = sel => document.querySelector(sel), all = sel => Array.from(document.querySelectorAll(sel))
const root = document.documentElement, reduced = matchMedia('(prefers-reduced-motion: reduce)')
const options = new URLSearchParams(location.search)
const storageKey = 'life.a05.ueda.1'
let saved = {}
try { saved = JSON.parse(localStorage.getItem(storageKey) || '{}') || {} } catch {}
function obtain(key, choices, fallback) {
  const wanted = options.get(key) || saved[key]
  return choices.includes(wanted) ? wanted : fallback
}
const state = {
 size:obtain('size',['normal','large','xlarge'],'normal'),
 motion:reduced.matches ? 'off' : obtain('motion',['on','off'],'on'),
 world:obtain('world',['on','off'],'on')
}
const settings=one('#settings'), prefs=one('#prefs'), pause=one('#motion'), hero=one('.hero')
const years=all('[data-year]'), entries=all('[data-event]'), nav=all('nav a')
const sections=nav.map(a=>one(a.hash))
const snow=one('#snow'), ctx=snow.getContext('2d')
let snowFrame=0, lastTime=0, particles=[], cw=0,ch=0
let here=true, inView, pending=false
const active=new Set()
function makeSnow(){
 if(!ctx) return
 const d=Math.min(2,devicePixelRatio || 1)
 cw=snow.clientWidth;ch=snow.clientHeight
 snow.width=cw*d;snow.height=ch*d
 ctx.setTransform(d,0,0,d,0,0)
 particles=Array.from({length:Math.min(120,Math.ceil(cw*ch/10800))},()=>({
   x:Math.random()*cw,y:Math.random()*ch,r:.52+Math.random()**2*1.94,
   a:Math.random()*Math.PI*2
 }))
}
function fall(time){
 if(!ctx || state.motion!=='on' || !here || document.hidden){snowFrame=0;return}
 snowFrame=requestAnimationFrame(fall)
 if(time-lastTime<32) return
 const dt=Math.min(.072,(time-lastTime)/1000);lastTime=time
 ctx.clearRect(0,0,cw,ch)
 ctx.fillStyle='#fffde8'
 for(const f of particles){
   f.y+=dt*(9+f.r*12); f.x+=dt*(3+f.r*4*Math.sin(f.a+time*.00069))
   if(f.y>ch+4){f.y=-3;f.x=Math.random()*cw}
   if(f.x>cw+4) f.x=-2
   const x=f.x/cw,y=f.y/ch,phone=cw<=740
   const onFace=phone ? x>.35 && x<.8 && y<.31 : x>.64 && x<.9 && y<.55
   const nearText=phone?y>.36:x<.48
   ctx.globalAlpha=(onFace ? .045 : nearText ? .22 : .67)*(.65+.35*Math.sin(f.a+time*.001))
   ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,Math.PI*2);ctx.fill()
 }
}
function syncSnow(){
 cancelAnimationFrame(snowFrame);snowFrame=0
 if(!ctx)return
 if(state.motion==='on' && here && !document.hidden && !one('dialog[open]')){
   if(!particles.length)makeSnow()
   snowFrame=requestAnimationFrame(fall)
 }else ctx.clearRect(0,0,cw,ch)
}
function animate(element,frames,duration=1000,delay=0){
 if(state.motion!=='on' || !element.animate)return
 const motion=element.animate(frames,{duration,delay,easing:'cubic-bezier(.18,.7,.2,1)',fill:'backwards'})
 active.add(motion)
 motion.oncancel=motion.onfinish=()=>active.delete(motion)
}
function appear(el){
 const effect=el.dataset.enter
 const paths={
   reveal:[{clipPath:'inset(0 46% 0 0)',opacity:.45},{clipPath:'inset(0)',opacity:1}],
   unroll:[{clipPath:'inset(0 24%)',opacity:.55},{clipPath:'inset(0 0)',opacity:1}],
   left:[{opacity:.45,transform:'translateX(-42px)'},{opacity:1,transform:'none'}],
   right:[{opacity:.5,transform:'translateX(36px)'},{opacity:1,transform:'none'}],
   rise:[{opacity:.35,transform:'translateY(26px)'},{opacity:1,transform:'none'}],
   letter:[{opacity:.5,transform:'perspective(1000px) rotateX(-8deg) translateY(24px)',transformOrigin:'center top'},{opacity:1,transform:'none'}]
 }
 animate(el,paths[effect],effect==='unroll'?1500:1050)
 if(effect==='letter') animate(el.querySelector('img'),[{opacity:.3,translate:'-10px 14px'},{opacity:1,translate:'0px 0px'}],1100,230)
}
function updatePosition(){
 pending=false
 const max=root.scrollHeight-innerHeight
 one('#progress').style.transform='scaleX('+Math.min(1,Math.max(0,scrollY/Math.max(1,max)))+')'
 let current=-1
 sections.forEach((el,index)=>{if(el.getBoundingClientRect().top<one('.bar').offsetHeight+innerHeight*.28)current=index})
 if(max>0 && scrollY>=max-3)current=sections.length-1
 nav.forEach((a,i)=>{if(i===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})
}
function schedule(){ if(!pending){pending=true;requestAnimationFrame(updatePosition)} }
function apply(save=true){
 Object.assign(root.dataset,state)
 const play=state.motion==='on'
 one('#movement').checked=play
 one('#world').checked=state.world==='on'
 const title=play?'動きを止める':'動きを再開する'
 pause.title=title;pause.setAttribute('aria-label',title)
 all('[data-font]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.font===state.size)))
 if(!play){for(const motion of active)motion.cancel();active.clear()}
 if(save)try{localStorage.setItem(storageKey,JSON.stringify(state))}catch{}
 schedule();syncSnow()
}
function toggleMotion(){state.motion=state.motion==='on'?'off':'on';apply()}
function panel(open,restore=false){
 settings.hidden=!open
 prefs.setAttribute('aria-expanded',String(open))
 if(restore)prefs.focus({preventScroll:true})
}
prefs.onclick=()=>panel(settings.hidden)
one('#hideSettings').onclick=()=>panel(false,true)
document.addEventListener('click',e=>{if(!settings.hidden && !settings.contains(e.target) && !prefs.contains(e.target))panel(false)})
document.addEventListener('focusin',e=>{if(!settings.hidden && !settings.contains(e.target)&&e.target!==prefs)panel(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!settings.hidden)panel(false,true)})
pause.onclick=toggleMotion
one('#movement').onchange=toggleMotion
one('#world').onchange=e=>{state.world=e.target.checked?'on':'off';apply()}
all('[data-font]').forEach(btn=>btn.onclick=()=>{state.size=btn.dataset.font;apply()})
one('#print').onclick=()=>{panel(false,true);window.print()}
years.forEach(btn=>btn.onclick=()=>{
 years.forEach(x=>x.setAttribute('aria-pressed',String(x===btn)))
 entries.forEach(item=>{item.hidden=item.dataset.event!==btn.dataset.year;if(!item.hidden)animate(item,[{opacity:.55},{opacity:1}],400)})
})
const viewer=one('#viewer'), closer=one('#closer'),port=one('.magnified')
function setZoom(zoom){
 closer.setAttribute('aria-pressed', String(zoom))
 closer.setAttribute('aria-label',zoom?'全体に戻す':'画像をさらに拡大')
 port.scrollLeft=zoom?(port.scrollWidth-port.clientWidth)/2:0
 port.scrollTop=zoom?(port.scrollHeight-port.clientHeight)*.2:0
}
closer.onclick=()=>setZoom(closer.getAttribute('aria-pressed')!=='true')
all('[data-image]').forEach(button=>button.onclick=()=>{
 const src=one('#'+button.dataset.image)
 const big=viewer.querySelector('img')
 big.src=src.currentSrc||src.src;big.alt=src.alt
 one('#caption').textContent=src.closest('figure')?.querySelector('figcaption').textContent || '上田義一さん'
 viewer.showModal();setZoom(false);syncSnow()
})
one('#read').onclick=()=>{one('#original').showModal();syncSnow()}
all('dialog').forEach(dialog=>{
 dialog.querySelector('.close').onclick=()=>dialog.close()
 dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close()})
 dialog.addEventListener('close',()=>{dialog.scrollTop=0;syncSnow()})
})
if('IntersectionObserver' in window){
 inView=new IntersectionObserver(entries=>{
   for(const ent of entries)if(ent.isIntersecting){appear(ent.target);inView.unobserve(ent.target)}
 },{threshold:.09})
 all('[data-enter]').forEach(el=>inView.observe(el))
 new IntersectionObserver(([entry])=>{here=entry.isIntersecting;syncSnow()}).observe(hero)
}
window.addEventListener('scroll',schedule,{passive:true})
window.addEventListener('resize',()=>{makeSnow();schedule()},{passive:true})
if('ResizeObserver' in window)new ResizeObserver(()=>{makeSnow();schedule()}).observe(hero)
document.addEventListener('visibilitychange',syncSnow)
reduced.addEventListener?.('change',e=>{if(e.matches){state.motion='off';apply(false)}})
window.addEventListener('beforeprint',()=>{for(const m of active)m.cancel()})
apply(false)
if(!location.hash||location.hash==='#top'){
 all('.cover > *').forEach((el,i)=>animate(el,[{opacity:.4,transform:'translateY(16px)'},{opacity:1,transform:'none'}],920,i*100))
 animate(one('.portrait img'),[{opacity:.63},{opacity:1}],1400)
}
})();
