// Installed inside the Teach closure, alongside the existing ink history.
;(()=>{
 const css=document.createElement('style')
 css.textContent=`
 #classroom #showPresenter{background:#15594c;color:white}
 #classroom.compact #showPresenter{position:absolute;z-index:5;top:8px;right:62px}
 #classroom #presentPanel{position:absolute;z-index:9;left:50%;transform:translateX(-50%);max-width:calc(100% - 112px);box-sizing:border-box;background:#15252ff5;color:#f5faf9;border:1px solid #ffffff32;box-shadow:0 5px 24px #0004;border-radius:16px;padding:6px;display:flex;align-items:center;justify-content:center;gap:5px;flex-wrap:wrap;font:14px system-ui}
 #presentPanel button,#presentPanel select{font:13px system-ui;padding:8px 10px;white-space:nowrap;border:0;border-radius:9px;background:#314453;color:white}
 #presentPanel label{display:flex;gap:6px;align-items:center;padding:0 6px}
 #presentPanel input{width:108px;accent-color:#89e7c2}
 #presentPanel output{min-width:4em}
 #classroom #presentPanel [aria-pressed=true]{background:#a3f3ce;color:#0f342c}
 #classroom #presentPanel [hidden],#classroom #presentPanel[hidden],#classroom #presentFx[hidden],#classroom #presentFx [hidden]{display:none!important}
 #classroom #presentFx{position:absolute;overflow:hidden;pointer-events:none;z-index:2}
 #presentLens{position:absolute;transform:translate(-50%,-50%);border-radius:50%;border:3px solid white;box-shadow:0 3px 20px #0008;background:white}
 #presentBlind{position:absolute;inset:0;background:#15252f;border-top:3px solid #97f2cd}
 #presentBlind:after{content:"";position:absolute;top:6px;left:calc(50% - 25px);width:50px;height:4px;border-radius:8px;background:#97f2cd}
 #classroom.presenting #ink{cursor:crosshair!important;touch-action:none}
 @media(max-width:800px){#classroom #presentPanel{max-width:96%;width:96%;gap:3px;padding:4px}#classroom #presentPanel button{padding:6px}}
 `
 document.head.append(css)
 const open=document.createElement('button'),panel=document.createElement('section'),fx=document.createElement('div')
 open.id='showPresenter';open.textContent='Present';open.title='Presentation tools (P)'
 open.setAttribute('aria-expanded','false')
 const anchor=$('#hideTools')
 anchor.before(open)
 panel.id='presentPanel';panel.hidden=true;panel.setAttribute('aria-label','Presentation tools')
 panel.innerHTML=`
 <button id="presentPrev" title="Previous page" aria-label="Previous page">‹</button>
 <span id="presentPage"></span>
 <button id="presentNext" title="Next page" aria-label="Next page">›</button>
 <button data-aid="light">Spotlight</button><button data-aid="blind">Curtain</button><button data-aid="lens">Magnify</button><button data-aid="stamp">Stamp</button>
 <button id="presentFlip" title="Move controls to opposite edge" aria-label="Move controls">↕</button>
 <button id="presentClose" title="Close presentation tools (Esc)" aria-label="Close presentation tools">✕</button>
 <select hidden id="presentMark" aria-label="Grade stamp"><option value="#098450">✓ Correct</option><option value="#b43838">✗ Try again</option><option value="#1464a6">★ Excellent</option><option value="#a34908">Review</option><option value="#098450">+1</option><option value="#098450">+2</option></select>
 <label hidden id="presentAdjustment"><span></span><input type="range"><output></output></label>`
 fx.id='presentFx';fx.hidden=true;fx.setAttribute('aria-hidden','true')
 fx.innerHTML='<div id="presentBlind" hidden></div><canvas id="presentLens" hidden></canvas>'
 room.append(fx,panel)
 const one=id=>panel.querySelector(id),lens=fx.querySelector('canvas'),blind=fx.firstElementChild
 const adjust=one('label'),slider=one('input'),output=one('output'),mark=one('select')
 const config={light:['Radius',40,420,5,145,' px'],blind:['Reveal',0,100,1,35,'%'],lens:['Zoom',1.25,5,.25,2,'×'],stamp:['Size',10,76,1,26,' pt']}
 let mode='',x=.5,y=.5,topEdge=false,frame=0,dragId=null
 function layout(){
  if(!room.open)return
  if(room.classList.contains('compact')){if(open.parentNode!==room)room.append(open)}
  else if(open.parentNode===room)anchor.before(open)
  if(panel.hidden)return
  const r=room.getBoundingClientRect(),s=stage.getBoundingClientRect()
  Object.assign(fx.style,{left:s.left-r.left+'px',top:s.top-r.top+'px',width:s.width+'px',height:s.height+'px'})
  panel.style.bottom=topEdge?'auto':Math.max(6,r.bottom-s.bottom+8)+'px'
  panel.style.top=topEdge?Math.max(6,s.top-r.top+8)+'px':'auto'
  one('#presentPage').textContent=(num+1)+' / '+source.pdf.numPages
  one('#presentPrev').disabled=num===0
  one('#presentNext').disabled=num>=source.pdf.numPages-1
  refresh()
 }
 function refresh(){if(!frame)frame=requestAnimationFrame(drawAid)}
 function drawAid(){
  frame=0
  if(!mode||!room.open)return
  const n=config[mode][4]
  output.textContent=n+config[mode][5]
  if(mode==='blind'){blind.style.top=n+'%';return}
  const r=stage.getBoundingClientRect(),cx=r.width*x,cy=r.height*y
  if(mode==='light'){
   fx.style.background='radial-gradient(circle at '+cx+'px '+cy+'px,transparent '+n+'px,rgba(6,12,22,.84) '+(n+10)+'px)'
  }
  if(mode!=='lens')return
  const size=Math.max(60,Math.min(290,r.width*.6,r.height*.65)),ratio=Math.min(2,devicePixelRatio||1)
  lens.width=lens.height=Math.ceil(size*ratio)
  Object.assign(lens.style,{width:size+'px',height:size+'px',left:cx+'px',top:cy+'px'})
  const ctx=lens.getContext('2d')
  ctx.translate(lens.width/2,lens.height/2);ctx.scale(n*ratio,n*ratio)
  for(const layer of [base,ink]){
   const box=layer.getBoundingClientRect()
   if(layer.width&&layer.height&&ready)ctx.drawImage(layer,box.left-r.left-cx,box.top-r.top-cy,box.width,box.height)
  }
 }
 function choose(next){
  if(active)return
  mode=next;dragId=null
  if(mode){finishCell();finishText();selectText(null);placeMode(false);spot.hidden=true;toggleOptions(false)}
  room.classList.toggle('presenting',!!mode)
  for(const b of panel.querySelectorAll('[data-aid]'))b.setAttribute('aria-pressed',String(b.dataset.aid===mode))
  fx.hidden=!mode||mode==='stamp';blind.hidden=mode!=='blind';lens.hidden=mode!=='lens'
  fx.style.background='transparent'
  mark.hidden=mode!=='stamp';adjust.hidden=!mode
  if(mode){
   const [label,min,max,step,value]=config[mode]
   adjust.firstChild.textContent=label;slider.min=min;slider.max=max;slider.step=step;slider.value=value
  }
  layout()
 }
 function toggle(on){
  if(active&&room.open)return
  panel.hidden=!on;open.setAttribute('aria-expanded',String(on))
  choose('');layout()
 }
 open.onclick=()=>toggle(panel.hidden)
 one('#presentClose').onclick=()=>toggle(false)
 one('#presentFlip').onclick=()=>{topEdge=!topEdge;layout()}
 one('#presentPrev').onclick=()=>$('#lessonPrev').click()
 one('#presentNext').onclick=()=>$('#lessonNext').click()
 for(const b of panel.querySelectorAll('[data-aid]'))b.onclick=()=>choose(mode===b.dataset.aid?'':b.dataset.aid)
 slider.oninput=()=>{if(mode){config[mode][4]=+slider.value;refresh()}}
 function interaction(e){
  if(!mode||!room.open||!ready||e.target.closest('input,textarea,button,select'))return
  if(e.type==='pointerdown'&&e.button!==0)return
  if(e.type==='pointermove'&&mode==='blind'&&dragId!==e.pointerId)return
  if(e.type==='pointermove'&&mode==='stamp')return
  e.stopImmediatePropagation();e.preventDefault()
  const r=stage.getBoundingClientRect()
  x=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));y=Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))
  if(mode==='stamp'){
   const [px,py]=point(e),size=config.stamp[4],text=mark.selectedOptions[0].textContent
   if(px<0||py<0||px>pageW||py>pageH)return
   const ctx=ink.getContext('2d')
   ctx.save();ctx.font='600 '+size+'px sans-serif';const w=ctx.measureText(text).width;ctx.restore()
   const pos=[Math.max(0,Math.min(pageW-w,px-w/2)),Math.max(0,Math.min(pageH-size*1.2,py-size*.6))]
   const item={kind:'Text',text,size,color:mark.value,width:1,points:[pos]}
   commitInk([...state().items,item],item)
   return
  }
  if(e.type==='pointerdown'){dragId=e.pointerId;stage.setPointerCapture(e.pointerId)}
  if(mode==='blind'){slider.value=Math.round(100*y);slider.oninput()}
  refresh()
 }
 stage.addEventListener('pointerdown',interaction,true)
 stage.addEventListener('pointermove',interaction,true)
 stage.addEventListener('lostpointercapture',()=>{dragId=null})
 stage.addEventListener('scroll',refresh)
 room.addEventListener('pointerdown',e=>{
  if(mode&&e.target.closest('#lessonTools,.dock,#pens')&&!e.target.closest('[title="Previous page"],[title="Next page"]'))choose('')
 },true)
 room.addEventListener('cancel',e=>{
  if(!panel.hidden){e.preventDefault();e.stopImmediatePropagation();toggle(false)}
 },true)
 room.addEventListener('close',()=>{active=null;toggle(false);anchor.before(open)})
 window.addEventListener('keydown',e=>{
  if(!room.open||room.querySelector('dialog[open]')||e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,select,textarea,[contenteditable]'))return
  if(e.key.toLowerCase()==='p'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)toggle(panel.hidden)}
 },true)
 new ResizeObserver(layout).observe(stage)
 new MutationObserver(layout).observe(room,{attributes:true,attributeFilter:['class','open']})
 new MutationObserver(layout).observe(base,{attributes:true,attributeFilter:['width','height']})
 new MutationObserver(layout).observe($('#lessonTotal'),{childList:true})
})()
