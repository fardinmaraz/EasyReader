// Teach mode — keep corrections in the normal page history.
function neatShape(line){
 if(line.kind!=='Pen'||line.points.length<3)return null
 const pts=line.points,d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
 const first=pts[0],last=pts.at(-1),chord=d(first,last)
 let length=0,x=Infinity,y=Infinity,r=-Infinity,b=-Infinity
 for(let i=0;i<pts.length;i++){
  const [u,v]=pts[i]
  x=Math.min(x,u);y=Math.min(y,v);r=Math.max(r,u);b=Math.max(b,v)
  if(i)length+=d(pts[i-1],pts[i])
 }
 const w=r-x,h=b-y
 if(length<Math.max(28,5*line.width))return null
 function dist(p,a,z){
  const dx=z[0]-a[0],dy=z[1]-a[1]
  const t=Math.min(1,Math.max(0,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)))
  return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)
 }
 if(chord>.94*length&&pts.every(p=>dist(p,first,last)<Math.max(2.6,chord*.035))){
  let [u,v]=first,[a,z]=last
  if(Math.abs(a-u)<chord*.07)u=a=(u+a)/2
  if(Math.abs(z-v)<chord*.07)v=z=(v+z)/2
  return {...line,kind:'Line',points:[[u,v],[a,z]]}
 }
 if(Math.min(w,h)<Math.max(15,3*line.width)||chord>.21*Math.min(w,h)||length>2.45*(w+h))return null
 // Equal distance samples prevent pauses at corners from biasing the fit.
 const samples=[]
 let offset=0
 for(let i=1;i<pts.length;i++){
  const p=pts[i-1],q=pts[i],len=d(p,q)
  while(len&&samples.length<64&&samples.length*length/64<offset+len){
   const t=(samples.length*length/64-offset)/len
   samples.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])])
  }
  offset+=len
 }
 const unit=samples.map(([u,v])=>[(u-x)/w,(v-y)/h])
 const corners=[[0,0],[1,0],[1,1],[0,1]]
 const boxErr=unit.map(([u,v])=>Math.min(u,v,1-u,1-v))
 const avg=a=>a.reduce((s,v)=>s+v,0)/a.length
 if(avg(boxErr)<.055&&Math.max(...boxErr)<.14&&corners.every(c=>unit.some(p=>d(p,c)<.145)))
  return {...line,kind:'Box',points:[[x,y],[r,b]]}
 const radial=unit.map(p=>Math.abs(d(p,[.5,.5])*2-1))
 const sectors=new Set(unit.map(([u,v])=>Math.floor(Math.atan2(v-.5,u-.5)*6/Math.PI)))
 if(sectors.size>=10&&avg(radial)<.084&&Math.max(...radial)<.23)
  return {...line,kind:'Oval',points:[[x,y],[r,b]]}
 // Use the longest chord and most distant vertex as a triangle candidate.
 let a,c,longest=0
 for(const p of unit)for(const q of unit)if(d(p,q)>longest){a=p;c=q;longest=d(p,q)}
 if(!longest)return null
 const e=unit.reduce((p,q)=>dist(p,a,c)>dist(q,a,c)?p:q)
 const errors=unit.map(p=>Math.min(dist(p,a,c),dist(p,c,e),dist(p,e,a)))
 if(dist(e,a,c)>.38&&avg(errors)<.04&&Math.max(...errors)<.11){
  const vertices=[a,c,e,a].map(([u,v])=>[x+u*w,y+v*h])
  return {...line,kind:'Pen',points:vertices}
 }
 return null
}
function completeStroke(line){
 const clean=$('#autoShape').checked&&neatShape(line)
 const original=[...state().items,line]
 if(!clean){commitInk(original,line);return}
 // One undo restores the pen gesture. The next removes the gesture.
 const prior=state().items
 commitInk(original,line)
 commitInk([...prior,clean])
 status.textContent='Shape corrected · Undo restores ink'
}
;(()=>{
 const auto=document.createElement('label')
 auto.innerHTML='<input id="autoShape" type="checkbox"> Auto-correct shapes'
 $('#managePens').after(auto)
 const box=auto.firstElementChild
 box.checked=!!read('autoShape')
 box.onchange=()=>save('autoShape',box.checked)
 const tools=document.createElement('div')
 tools.innerHTML='<button hidden id="inkConvert">Ink to text</button><button hidden id="inkCorrect">Straighten</button>'
 $('#textActions').prepend(...Array.from(tools.children))
 const modal=document.createElement('dialog')
 modal.id='inkReview'
 modal.setAttribute('aria-label','Review handwriting')
 modal.innerHTML=`<style>
 #classroom #inkReview{width:min(490px,90vw);max-height:88dvh;box-sizing:border-box;padding:22px;border-radius:18px;background:#f7faf8;color:#163930;overflow:auto}
 #inkReview h2{font:26px Georgia;margin:0}
 #inkReview p{font:14px/1.45 system-ui;margin:10px 0}
 #inkReview canvas{display:block;background:white;border-radius:9px;width:100%;height:116px;object-fit:contain;margin:12px 0;border:1px solid #ceded7}
 #classroom #inkReview input,#classroom #inkReview select{box-sizing:border-box;width:100%;background:white;color:#13372f;border:1px solid #b5cdc5;border-radius:9px;padding:9px;font:17px system-ui}
 #classroom #inkReview button{border-radius:9px;padding:10px 15px;background:#daebe4;color:#214e43}
 #classroom #inkReview #useReading{background:#176452;color:white}
 #inkReview footer{display:flex;justify-content:flex-end;gap:8px;margin-top:16px;position:static;height:auto;background:none;padding:0}
 </style><h2>Ink to text</h2><p>Select one line of clear, separate letters. Check the suggestion before replacing your writing.</p>
 <canvas></canvas><select aria-label="Handwriting language" id="inkLang"><option value="eng">English</option><option value="ben">বাংলা</option><option value="digits">Numbers</option><option value="caps">Block capitals</option></select>
 <p role="status" id="inkMessage"></p><input id="inkResult" aria-label="Recognized text" placeholder="Enter or correct text" maxlength="500">
 <footer><button id="cancelReading">Cancel</button><button id="useReading">Replace ink</button></footer>`
 room.append(modal)
 const input=$('#inkResult'),lang=$('#inkLang'),message=$('#inkMessage'),apply=$('#useReading'),preview=modal.querySelector('canvas')
 let token=0,original=[],area,initial
 modal.addEventListener('keydown',e=>{
  e.stopPropagation()
  if(e.key==='Enter'&&e.target===input&&!e.isComposing){e.preventDefault();apply.click()}
 })
 modal.onclose=()=>{token++;original=[]}
 $('#cancelReading').onclick=()=>modal.close()
 input.oninput=()=>{token++;apply.disabled=!input.value.trim();message.textContent='Review your changes, then replace the selected strokes.'}
 $('#inkCorrect').onclick=()=>{
  const corrected=neatShape(group[0])
  if(corrected){commitInk(replaceGroup(group,[corrected]));selectGroup([corrected])}
  else status.textContent='Try a line, closed rectangle, triangle or oval'
 }
 async function recognize(){
  const job=++token
  apply.disabled=true;input.value='';message.textContent='Reading handwriting on this device…'
  const language=lang.value
  let result='',doc
  try{
   if(language==='caps'||language==='digits'){
    result=readBlocks(original,language==='digits')
   }else if(desktopIO?.recognize){
    const png=await new Promise(done=>preview.toBlob(done,'image/png'))
    if(job!==token)return
    const bytes=await desktopIO.recognize(new Uint8Array(await png.arrayBuffer()),language,true)
    doc=await loadPDF(new Blob([bytes]))
    const content=await (await doc.getPage(1)).getTextContent()
    result=content.items.map(t=>t.str||'').join(' ').replace(/\s+/g,' ').trim()
   }
  }catch{}finally{doc?.destroy()}
  if(job!==token||!modal.open)return
  if(language==='eng'&&!/[a-z0-9]/i.test(result)){
   const alternate=readBlocks(original,false)
   if(alternate&&!alternate.includes('?'))result=alternate
  }
  input.value=result
  apply.disabled=!result
  message.textContent=result?'Check the suggested text. You can correct it below.':'No clear match. Try another mode or type the text below.'
 }
 lang.onchange=recognize
 $('#inkConvert').onclick=()=>{
  if(!group.length||active)return
  original=group.slice();initial=state().items;area=bounds(original)
  const pad=Math.max(4,...original.map(t=>t.width))+4
  const w=area.r-area.x+2*pad,h=area.b-area.y+2*pad,k=Math.min(6,3600/w,190/h)
  preview.width=Math.ceil(w*k);preview.height=Math.ceil(h*k)
  const ctx=preview.getContext('2d')
  ctx.fillStyle='white';ctx.fillRect(0,0,preview.width,preview.height)
  ctx.setTransform(k,0,0,k,(pad-area.x)*k,(pad-area.y)*k)
  for(const item of original)paint(ctx,{...item,kind:'Pen',color:'#111111'})
  modal.showModal();recognize()
 }
 apply.onclick=()=>{
  const text=input.value.trim()
  if(!text||!original.length)return
  if(initial!==state().items){modal.close();return}
  const ctx=preview.getContext('2d')
  ctx.font='600 100px sans-serif'
  const size=Math.max(8,Math.floor(Math.min(96,Math.max(12,(area.b-area.y)*1.1),100*pageW/Math.max(1,ctx.measureText(text).width))))
  ctx.font='600 '+size+'px sans-serif'
  const w=ctx.measureText(text).width
  if(w>pageW){message.textContent='Too long for the page. Select a shorter line.';return}
  const pos=[Math.max(0,Math.min(area.x,pageW-w)),Math.max(0,Math.min(area.y,pageH-size*1.2))]
  const item={kind:'Text',text,size,width:1,color:original[0].color,points:[pos]}
  const keep=initial.filter(s=>!original.includes(s))
  commitInk([...keep,item]);modal.close();selectGroup([item]);status.textContent='Converted · Undo restores ink'
 }
})()

// Compare isolated printed characters with reference paths. Each pair is
// an x/y point on a 6 by 8 grid. Spaces separate pen strokes.
function readBlocks(strokes,numbers){
 const glyphs=numbers?{
  0:'205061676858281807010020',1:'123038 1858|3038',
  2:'0110506163520868',3:'001060346567582808|011050616253346567581807',
  4:'5058 500565',5:'600004346567582807',
  6:'5010010718586765541435|6020030718586765541405',
  7:'006028',8:'245364675818070514536261501001031424',
  9:'0850676150100103145463'
 }:{
  A:'083068 1555',B:'0008 004061634404 445566674808',
  C:'6150100107185867',D:'0008 0030516266573808',
  E:'60000868 0454',F:'600008 0454',G:'61501001071858676434',
  H:'0008 6068 0464',I:'0060 3038 0868|3038',J:'006067581807',
  K:'0008 600468',L:'000868',M:'0800356068',N:'08006860',
  O:'20506167581807011020',P:'08005061635404',Q:'20506167581807011020 3568',
  R:'08005061635404 3468',S:'615010010314546567581807',
  T:'0060 3038',U:'000718586760',V:'003860',W:'0018345860',
  X:'0068 6008',Y:'003460 3438',Z:'00600868'
 }
 function sample(paths){
  const flat=paths.flat(),xs=flat.map(p=>p[0]),ys=flat.map(p=>p[1])
  const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y
  const grid=new Set()
  for(const points of paths){
   let last
   for(const p of points){
    const u=(p[0]-x)*12/Math.max(w,h*.25,1),v=(p[1]-y)*16/Math.max(h,1)
    if(!last)last=[u,v]
    const n=Math.ceil(Math.hypot(last[0]-u,last[1]-v)*2)||1
    for(let i=1;i<=n;i++)grid.add(20*Math.round(last[0]+(u-last[0])*i/n)+Math.round(last[1]+(v-last[1])*i/n))
    last=[u,v]
   }
  }
  return [...grid].map(i=>[Math.floor(i/20),i%20])
 }
 const bank=[]
 for(const [key,variants] of Object.entries(glyphs))for(const s of variants.split('|')){
  const paths=s.split(' ').map(part=>part.match(/../g).map(pair=>[+pair[0],+pair[1]]))
  bank.push([key,sample(paths)])
 }
 function loss(a,b){
  let sum=0
  for(const [x,y] of a){
   let nearest=500
   for(const [u,v] of b)nearest=Math.min(nearest,(x-u)**2+(y-v)**2)
   sum+=nearest
  }
  return sum/a.length
 }
 const chars=[]
 for(const s of strokes.map(item=>({...bounds([item]),points:item.points})).sort((a,b)=>a.x-b.x)){
  const prev=chars.at(-1)
  if(prev&&s.x<=prev.r+1){prev.paths.push(s.points);prev.r=Math.max(s.r,prev.r)}
  else chars.push({x:s.x,r:s.r,paths:[s.points]})
 }
 if(chars.length>90)return ''
 const box=bounds(strokes)
 let result='',end=chars[0].x
 for(const ch of chars){
  const cloud=sample(ch.paths)
  let best=7,letter='?'
  for(const [key,other] of bank){
   const score=loss(cloud,other)+loss(other,cloud)
   if(score<best){letter=key;best=score}
  }
  if(ch.x-end>(box.b-box.y)*.62)result+=' '
  result+=letter;end=ch.r
 }
 return result
}
