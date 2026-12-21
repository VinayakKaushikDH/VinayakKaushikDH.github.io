const $=s=>document.querySelector(s)
const art=$('#art'), ctx=art.getContext('2d')
const [time,count,size,trace]=document.querySelectorAll('input')
const tau=2*Math.PI, {sin,cos}=Math
const studies=[
  ['Mandala','Three crowns of tilted ellipses share a common center.'],
  ['Tidal field','A golden-angle spiral distributes loops through a rippling current.'],
  ['Infinity weave','Circles follow a figure eight, meeting twice at its center.'],
  ['Sea of desires','Follow a current as it divides, dissolves and returns.'],
  ['Roots','Branches divide and reunite. Pulses trace the paths between them.'],
  ['Water','Seven currents carry closed ribbons into shifting eddies.'],
  ['Vines','Linked tendrils weave over and under each other in three dimensions.'],
  ['Cells','A membrane divides into smaller chambers that bend together.'],
  ['Being','Veins, currents and merging pools turn together in a single body.']
]
let mode=0, paths=[], playing=false, previous, frames=0, start
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
function geometry(k,n,s,t){
  const loops=[]
  for(let i=0;i<n;i++){
    const u=i/n, a=tau*u, wave=sin(t+a*3)
    let x,y,rx,ry,angle,band
    if(k===0){
      band=i%3
      angle=a+.09*wave+.15*t
      const d=.32+.105*band
      x=d*cos(angle); y=d*sin(angle)
      rx=s*(.25+.06*band+.024*wave); ry=s*(.14+.025*band)
      angle+=.48-.24*band+.15*cos(t+a*2)
    }else if(k===1){
      const theta=i*Math.PI*(3-Math.sqrt(5)), d=.78*Math.sqrt(u)
      x=d*cos(theta); y=d*sin(theta)+.085*sin(5*x+t)
      angle=.65*cos(5*x+t)+y
      rx=s*(.19+.04*wave); ry=rx*.75
      band=Math.floor((y+1)*1.5)%3
    }else{
      x=.68*cos(a); y=.38*sin(2*a)
      angle=a; rx=ry=s*(.21+.068*wave)
      band=Math.floor(u*3)
    }
    loops.push({x,y,rx,ry,angle,band})
  }
  return loops
}
function draw(c,k,n,s,t,z,selected){
  const {width:w,height:h}=c.canvas
  c.fillStyle='#070c10'; c.fillRect(0,0,w,h)
  if(k>=4)return organism(c,k,n,s,((t*1600-5800)%36000)*tau/36000,z,selected)
  if(k===3)return currents(c,n,s,((t*1600-5800)%36000)*tau/36000,z,selected)
  const loops=geometry(k,n,s,t)
  const extent=Math.max(1,...loops.map(l=>Math.hypot(l.x,l.y)+l.rx))
  const unit=Math.min(w,h)/600
  const scale=unit*(5+268*z/extent)
  const reveal=smooth(z*6)
  c.lineWidth=unit*1.12
  const rings=loops.map(({x,y,rx,ry,angle})=>{
    const p=new Path2D()
    p.ellipse(w/2+x*scale,h/2+y*scale,rx*scale,ry*scale,angle,0,tau)
    return p
  })
  c.globalCompositeOperation='lighter'
  rings.forEach((p,i)=>{
    c.globalAlpha=reveal*(selected? .34:.83)
    c.strokeStyle=['#a6d9cd','#ed9873','#ffd596'][loops[i].band]
    c.stroke(p)
  })
  c.globalCompositeOperation='source-over'
  c.globalAlpha=1-reveal
  c.fillStyle='#ffe0af'
  c.beginPath(); c.arc(w/2,h/2,scale*.94,0,tau); c.fill()
  c.globalAlpha=reveal
  if(selected){
    c.strokeStyle='#fff4bf'; c.lineWidth=unit*3
    c.stroke(rings[selected-1])
  }
  c.globalAlpha=1
  return rings
}
function render(){
  const ms=+time.value
  paths=draw(ctx,mode,+count.value,size.value/100,ms/1600,smooth((ms-650)/5150),+trace.value)
  trace.max=paths.length
  $('#clock').value=(ms/1000).toFixed(2)+' s'
  $('#phase').textContent=ms<650?'01 / Dot':ms<5800?'02 / Unfold':'03 / Whole'
  for(const field of [count,size,trace])field.previousElementSibling.value=field===trace&&field.value==='0'?'All':field.value+(field===size?'%':'')
}
function pause(){
  playing=false
  $('#play').textContent='Play'
  $('#fps').textContent='Paused'
}
function tick(now){
  if(!playing)return
  const next=+time.value+Math.max(0,now-previous)
  time.value=mode>=3&&next>=41800?5800+(next-5800)%36000:next
  previous=now
  if(++frames && now-start>=500){
    $('#fps').textContent=Math.round(frames*1000/(now-start))+' fps'
    start=now; frames=0
  }
  render()
  if(mode<3&&+time.value>=8000)pause()
  else requestAnimationFrame(tick)
}
function play(){
  if(playing)return
  if(mode<3&&+time.value===8000)time.value=0
  playing=true; previous=start=performance.now(); frames=0
  $('#play').textContent='Pause'
  requestAnimationFrame(tick)
}
$('#play').onclick=()=>playing?pause():play()
$('#replay').onclick=()=>{time.value=0;play()}
time.oninput=()=>{pause();render()}
for(const field of [count,size,trace])field.oninput=render
art.onclick=e=>{
  const ratio=art.width/art.clientWidth
  for(const width of [2,6,12]){
    ctx.lineWidth=width*ratio
    trace.value=paths.findIndex(p=>ctx.isPointInStroke(p,e.offsetX*ratio,e.offsetY*ratio))+1
    if(+trace.value)break
  }
  render()
}
function choose(i){
  mode=i
  time.max=i>=3?41800:8000
  $('aside small').textContent=i>=4?'Study 03 / Living forms':i===3?"Study 02 / Confluence":"Study 01 / Emergence"
  ;["Contours ","Twist ","Trace level "].forEach((name,j)=>document.querySelectorAll("label")[j].firstChild.data=i>=4?["Density ",i===6?"Spread ":"Flow ","Trace "][j]:i===3?name:["Loops ","Overlap ","Trace loop "][j])
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.mode===i))
  $('#description').textContent=studies[i][1]
  render()
}
studies.forEach(([name],i)=>{
  const b=document.createElement('button'), thumb=document.createElement('canvas')
  thumb.width=thumb.height=120
  thumb.style.width='48px'
  draw(thumb.getContext('2d'),i,36,1,5,1,0)
  b.append(thumb,name)
  b.onclick=()=>choose(i)
  b.dataset.mode=i
  const list=i>=4?$('#choices'):$('#archive')
  if(i===3)list.prepend(b)
  else list.append(b)
})
$('#reset').onclick=()=>{pause();count.value=60;size.value=100;trace.value=time.value=0;choose(8)}
new ResizeObserver(()=>{
  art.width=art.clientWidth*devicePixelRatio
  art.height=art.clientHeight*devicePixelRatio
  render()
}).observe(art)
const dialog=$('dialog')
$('#save').onclick=()=>{pause();dialog.showModal()}
$('#cancel').onclick=()=>dialog.close()
$('form').onsubmit=async e=>{
  e.preventDefault()
  const note=$('textarea'), status=$('[role=status]')
  const state={mode,time:+time.value,count:+count.value,size:+size.value,trace:+trace.value}
  const link=location.origin+'/?'+new URLSearchParams(state)
  $('#submit').disabled=true
  try{
    const response=await fetch('/feedback',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({state,link,note:note.value,image:art.toDataURL(),study:studies[mode][0],viewport:[innerWidth,innerHeight,devicePixelRatio]})})
    if(!response.ok)throw Error()
    note.value=''
    status.textContent='Frame saved locally'
  }catch{status.textContent='Save failed. Check the local server and retry.'}
  dialog.close(); $('#submit').disabled=false
  setTimeout(()=>status.textContent='',4000)
}
const query=new URLSearchParams(location.search)
choose(query.has('mode')&&studies[+query.get('mode')]?+query.get('mode'):8)
for(const field of [time,count,size,trace]){
  trace.max=count.value
  if(query.has(field.id))field.value=query.get(field.id)
}
render()
pause()
if(!query.has('time')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)play()

// A single height field. Each level can split into several closed curves
// and reconnect when a saddle moves through it.
function currents(c,n,s,t,z,selected,warp){
  const {width:w,height:h}=c.canvas
  const unit=Math.min(w,h)/600, radius=unit*(5+253*z)
  const reveal=smooth(z*5)
  const rings=Array.from({length:n},()=>new Path2D())
  function glow(x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color);g.addColorStop(1,'transparent')
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
  }
  c.save()
  glow(w/2,h/2,radius*1.52,'#304060')
  c.globalAlpha=1-reveal
  c.fillStyle='#ffedcd'
  c.beginPath();c.arc(w/2,h/2,radius,0,tau);c.fill()
  if(!reveal){c.restore();return rings}
  const angle=t*2, twist=s*(2.5+.65*sin(3*t))
  const separation=.42+.135*cos(4*t)
  const satellites=Array.from({length:6},(_,i)=>{
    const a=i*tau/6-t+sin(i+3*t)*.46
    const d=.64+.13*sin(i*3+4*t)
    return [d*cos(a),d*sin(a),.31+.21*cos(i*4+5*t)]
  })
  const grid=warp?150:220, step=radius*2/grid, low=.018, levels=n/1.94
  const previousRow=new Float32Array(grid+1)
  for(let j=0;n&&j<=grid;j++){
    const y=2*j/grid-1, py=h/2-radius+j*step
    let left=0, upperLeft=0
    for(let i=0;i<=grid;i++){
      const x=2*i/grid-1, r2=x*x+y*y, edge=1-r2
      const up=previousRow[i]
      let value=-low*levels
      if(edge>0){
        const a=angle+twist*r2+.12*sin(6*x+3*t)*cos(5*y-2*t)
        const [xx,yy]=warp?warp(x,y,true):[x,y]
        const u=xx*cos(a)+yy*sin(a), v=yy*cos(a)-xx*sin(a)
        const peak=(dx,dy,k)=>Math.exp(-k*(dx*dx+dy*dy))
        let field=.74*edge+1.23*(peak(u-separation,v,10)+peak(u+separation,v,10))
        for(const [cx,cy,weight] of satellites)field+=weight*peak(u-cx,v-cy,38)
        value=(field*smooth(edge*2.7)-low)*levels
      }
      previousRow[i]=value
      if(j&&i){
        const px=w/2-radius+i*step
        const max=Math.min(n-1,Math.max(left,up,value,upperLeft))
        // Interpolate contour crossings along the four cell edges.
        for(let l=Math.max(0,Math.ceil(Math.min(left,up,value,upperLeft)));l<=max;l++){
          const p=rings[l]
          let first=true
          function cross(x,y){
            if(first)p.moveTo(x,y)
            else p.lineTo(x,y)
            first=!first
          }
          if((upperLeft<l)!==(up<l))cross(px-step*(up-l)/(up-upperLeft),py-step)
          if((up<l)!==(value<l))cross(px,py-step*(value-l)/(value-up))
          if((left<l)!==(value<l))cross(px-step*(value-l)/(value-left),py)
          if((upperLeft<l)!==(left<l))cross(px-step,py-step*(left-l)/(left-upperLeft))
        }
      }
      upperLeft=up;left=value
    }
  }
  const dx=radius*cos(angle+1),dy=radius*sin(angle+1)
  const g=c.createLinearGradient(w/2-dx,h/2-dy,w/2+dx,h/2+dy)
  palette(g)
  c.globalCompositeOperation='lighter'
  c.globalAlpha=reveal*.5
  glow(w/2-dx*.52,h/2-dy*.52,radius*.79,'#176c8a')
  glow(w/2+dx*.52,h/2+dy*.52,radius*.79,'#902e23')
  c.lineCap='round'
  c.strokeStyle=g
  rings.forEach((p,i)=>{
    const pulse=(1+cos(i*.54-5*t))/2
    c.lineWidth=unit*(.48+.92*pulse**4)
    c.globalAlpha=reveal*(selected?.16:.36+.54*pulse)
    c.stroke(p)
  })
  if(selected&&rings[selected-1]){
    c.globalAlpha=reveal;c.strokeStyle='#fff3c7';c.lineWidth=unit*2;c.stroke(rings[selected-1])
  }
  c.restore()
  return rings
}

// Compose local rotations. Reversing their order and sign maps a screen
// point back into the same flow for sampling the implicit surface.
function flow(t,s){
  const eddies=Array.from({length:7},(_,i)=>{
    const a=2.4*i+t, d=.29+.42*(i%3)/2
    return [d*cos(a),d*sin(a),s*(1.9*sin(2*t+i*3)+.8*cos(3*t-i))]
  })
  return (x,y,inverse=false)=>{
    for(let j=0;j<eddies.length;j++){
      const [cx,cy,p]=eddies[inverse?6-j:j]
      const u=x-cx,v=y-cy
      const angle=(inverse?-1:1)*p*Math.exp(-10*(u*u+v*v))
      const a=cos(angle),b=sin(angle)
      x=cx+a*u-b*v
      y=cy+b*u+a*v
    }
    return [x,y]
  }
}

function organism(c,k,n,s,t,z,selected){
  const {width:w,height:h}=c.canvas
  const unit=Math.min(w,h)/600, r=unit*(5+253*z), alpha=smooth(z*5)
  const warp=flow(t,s)
  const blend=k===8
  const layers=blend?Math.round(n/5):0
  const paths=currents(c,layers,s,t,z,selected,blend?warp:null)
  if(!alpha)return Array.from({length:n},()=>new Path2D())
  const a=2*t+1, dx=r*cos(a),dy=r*sin(a)
  const ink=c.createLinearGradient(w/2-dx,h/2-dy,w/2+dx,h/2+dy)
  palette(ink)
  c.save()
  c.lineCap=c.lineJoin='round'
  c.globalCompositeOperation='lighter'
  c.strokeStyle=ink
  function screen(x,y){return [w/2+r*x,h/2+r*y]}
  function point(x,y){return screen(...warp(x,y))}
  function stroke(p,width,opacity){
    c.globalAlpha=alpha*opacity*(selected?.21:1)
    c.lineWidth=unit*width
    c.stroke(p)
  }
  function thread(p,width,opacity){
    paths.push(p)
    stroke(p,width*4,opacity*.09)
    stroke(p,width,opacity)
  }

  // Branches inherit both endpoints from a parent, then reunite.
  function roots(total){
    const edge=Float64Array.from({length:161},(_,j)=>Math.sin(Math.PI*j/160)**.72)
    const opposite=edge.map(v=>-v)
    const queue=[[opposite,edge]]
    function project(x,u){
      const y=2*u-1, angle=.4*sin(t)+.24*sin(4*y-t)
      return point(x*cos(angle)-y*sin(angle),y*cos(angle)+x*sin(angle))
    }
    const rim=new Path2D()
    for(let j=0;j<=160;j++)rim.lineTo(...project(edge[j],j/160))
    for(let j=160;j>=0;j--)rim.lineTo(...project(opposite[j],j/160))
    thread(rim,1.3,.54)
    for(let i=0;i<total-1;i++){
      const [lo,hi]=queue[i]
      const f=.5+.13*sin(3.71*i+2*t)
      const mid=new Float64Array(161)
      const p=new Path2D()
      const fork=i? .06+.28*(1+sin(i*7.9))*.5:0
      for(let j=0;j<=160;j++){
        const u=j/160, y=2*u-1
        const split=f+.14*sin(y*5+2*t+i*2.7)*sin(Math.PI*u)
        const branch=smooth((u-fork)/.15)*smooth((1-u-fork*.74)/.15)
        const share=i%2?split*branch:1-(1-split)*(i?branch:1)
        const x=mid[j]=lo[j]+(hi[j]-lo[j])*share
        if(!i||(u>=fork-1/160&&u<=1-fork*.74+1/160))p.lineTo(...project(x,u))
      }
      queue.push([lo,mid],[mid,hi])
      thread(p,2.1/(1+Math.log2(i+1)*.34),.48+.38*cos(i*2-4*t))
      c.setLineDash([5*unit,155*unit])
      c.lineDashOffset=-4*t/tau*160*unit+i*19*unit
      stroke(p,1.4,.74)
      c.setLineDash([])
    }
  }

  // Advect bands of closed material lines through the same vortices.
  function water(total){
    for(let i=0;i<total;i++){
      const group=i%7, u=Math.floor(i/7)/Math.ceil(total/7)
      const angle=group*2.4+t+.3*sin(2*t+group)
      const d=.31+.23*sin(group*3+2*t)
      const radius=.26+.19*u+.04*cos(3*t+group)
      const p=new Path2D()
      for(let j=0;j<200;j++){
        const b=tau*j/200
        const q=radius*(1+.12*sin(3*b+group-3*t))
        p.lineTo(...point(d*cos(angle)+q*cos(b),d*sin(angle)+q*sin(b)))
      }
      p.closePath()
      thread(p,.72+u*.44,(blend?.24:.49)+.19*cos(5*t-u*5+group))
    }
  }

  // Project a family of linked torus curves and sort short arcs by depth.
  function vines(){
    const arcs=[]
    for(let i=0;i<n;i++){
      const p=new Path2D(), group=i%5, offset=tau*group/5
      const spread=(Math.floor(i/5)/Math.ceil(n/5)-.5)
      const tilt=.54+.53*sin(t)
      let segment
      for(let j=0;j<=192;j++){
        const u=tau*j/192, v=3*u+offset+2*t+spread*s
        const d=.54+(.26+.08*spread)*cos(v)+.105*sin(5*u-2*t+offset)
        const x=d*cos(2*u+t), y=d*sin(2*u+t), depth=.38*sin(v)+.1*cos(4*u+t)
        const z3=y*sin(tilt)+depth*cos(tilt)
        const scale=1/(1-.19*z3)
        const xy=screen(x*scale,(y*cos(tilt)-depth*sin(tilt))*scale)
        p.lineTo(...xy)
        if(segment)segment.lineTo(...xy)
        if(j%8===0){
          segment=new Path2D()
          segment.moveTo(...xy)
          if(j<192)arcs.push([z3,segment,spread])
        }
      }
      paths.push(p)
    }
    arcs.sort((a,b)=>a[0]-b[0])
    c.globalCompositeOperation='source-over'
    for(const [depth,p,spread] of arcs){
      c.strokeStyle='#070c10'
      stroke(p,3.8,.46)
      c.strokeStyle=ink
      stroke(p,1.65+depth*.75,(.58+.42*depth)*(1-.55*Math.abs(spread)))
    }
  }

  // Recursively bisect a disk, rounding and deforming each daughter cell.
  function cells(){
    const disk=Array.from({length:96},(_,i)=>[cos(tau*i/96),sin(tau*i/96)])
    const queue=[disk]
    for(let i=0;i<n;i++){
      const poly=queue[i]
      // Area centroids remain continuous when a cut passes a vertex.
      const cross=poly.map(([x,y],j)=>{
        const [u,v]=poly[(j+1)%poly.length]
        return x*v-y*u
      })
      const area=cross.reduce((a,b)=>a+b,0)
      const avg=k=>poly.reduce((sum,p,j)=>sum+cross[j]*(p[k]+poly[(j+1)%poly.length][k]),0)/(3*area)
      const x=avg(0),y=avg(1)
      const a=i*2.4+t+.38*sin(2*t+i)
      const distance=([u,v])=>(u-x)*cos(a)+(v-y)*sin(a)
      const halves=[[],[]],p=new Path2D()
      for(let j=0;j<poly.length;j++){
        const b=poly[j],d=poly[(j+1)%poly.length]
        const db=distance(b),dd=distance(d)
        halves[+(db>0)].push(b)
        if((db>0)!==(dd>0)){
          const f=db/(db-dd)
          const crossing=b.map((v,k)=>v+f*(d[k]-v))
          for(const half of halves)half.push(crossing)
        }
      }
      const lengths=poly.map(([x,y],j)=>{
        const [u,v]=poly[(j+1)%poly.length]
        return Math.hypot(u-x,v-y)
      })
      const perimeter=lengths.reduce((a,b)=>a+b,0)
      let edge=0,dist=0
      const samples=Array.from({length:128},(_,j)=>{
        const target=j*perimeter/128
        while(dist+lengths[edge]<=target&&edge<poly.length-1)dist+=lengths[edge++]
        const f=(target-dist)/lengths[edge]
        return poly[edge].map((v,k)=>v+f*(poly[(edge+1)%poly.length][k]-v))
      })
      for(let j=0;j<128;j++){
        let u=0,v=0
        for(let l=-9;l<=9;l++){
          const [a,b]=samples[(j+l+128)%128]
          u+=a;v+=b
        }
        p.lineTo(...point(x+.94*(u/19-x),y+.94*(v/19-y)))
      }
      queue.push(...halves)
      p.closePath()
      thread(p,1.7/(1+.17*Math.log2(i+1)),.6+.27*sin(i+3*t))
    }
  }
  if(k===4)roots(n)
  if(k===5)water(n)
  if(k===6)vines()
  if(k===7)cells()
  if(blend){
    const branches=Math.round(n*.42)
    roots(branches)
    water(n-layers-branches)
  }
  if(selected&&paths[selected-1]){
    c.strokeStyle='#fff7d5';c.globalAlpha=alpha;c.lineWidth=unit*2.4;c.stroke(paths[selected-1])
  }
  c.restore()
  return paths
}

function palette(g){
  ;['#6791e1','#85fbe9','#b9acff','#ffbf93','#ef788e'].forEach((color,i)=>g.addColorStop(i/4,color))
}
