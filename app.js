const APP_VERSION='1.9.0', KEY='sticker-cfg', MAXQ=5000;
const PAPER={A4:[210,297],A3:[297,420],A5:[148,210],Letter:[215.9,279.4],Legal:[215.9,355.6],F4:[215.9,330.2]};
const IDS=['paperSize','paperW','paperH','orientation','stickerW','stickerH','gapX','gapY','mTop','mBottom','mLeft','mRight','center','drawBorder','fitMode','textMode','labels','quantity','filename','startAt','numStart','numPad','color','bg','font','scale','radius','marks','inset','offX','offY','cut','rot','nomor','unit'];
const $=id=>document.getElementById(id);
let images=[], page=0, serverOn=false, toastTimer, frame;

function toast(msg,type){
  const t=$('toast');
  t.textContent=msg;
  t.style.background=type==='err'?'#dc2626':type==='ok'?'#16a34a':'#2563eb';
  t.style.display='block';
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>t.style.display='none',6000);
}
const LEN=['paperW','paperH','stickerW','stickerH','gapX','gapY','mTop','mBottom','mLeft','mRight','radius','inset','offX','offY'];
const SKALA={mm:1,cm:10,in:25.4};
const F=()=>SKALA[$('unit').value]||1;
function num(id){const v=parseFloat($(id).value);return Number.isFinite(v)?v*(LEN.includes(id)?F():1):NaN}
function getCfg(){
  const c={};
  ['paperW','paperH','stickerW','stickerH','gapX','gapY','mTop','mBottom','mLeft','mRight'].forEach(k=>c[k]=num(k));
  if($('orientation').value==='landscape')[c.paperW,c.paperH]=[c.paperH,c.paperW];
  c.center=$('center').checked;
  c.border=$('drawBorder').checked;
  c.fit=$('fitMode').value;
  c.text=$('textMode').value;
  c.labels=$('labels').value.split(/[,\n]/).map(s=>s.trim()).filter(Boolean);
  c.qty=Math.min(MAXQ,Math.max(1,parseInt($('quantity').value,10)||1));
  c.start=Math.max(1,parseInt($('startAt').value,10)||1);
  c.num=Math.max(0,parseInt($('numStart').value,10)||0);
  c.pad=Math.min(8,Math.max(1,parseInt($('numPad').value,10)||1));
  c.color=$('color').value;c.bg=$('bg').value;c.font=$('font').value;
  c.scale=num('scale')||1;
  c.radius=Math.max(0,Math.min(num('radius')||0,c.stickerW/2,c.stickerH/2));
  c.marks=$('marks').checked;
  c.inset=Math.max(0,num('inset')||0);
  c.offX=num('offX')||0;c.offY=num('offY')||0;
  c.cut=$('cut').value;c.rot=$('rot').checked;c.nomor=$('nomor').checked;
  c.seq=[];
  images.forEach((m,j)=>{for(let n=0;n<m.qty&&c.seq.length<MAXQ;n++)c.seq.push(j)});
  if(images.length)c.qty=c.seq.length;
  return c;
}
function layout(c){
  const bad=msg=>({error:msg,cols:0,rows:0,per:0,pages:0,x:0,y:0});
  const vals=[c.paperW,c.paperH,c.stickerW,c.stickerH,c.gapX,c.gapY,c.mTop,c.mBottom,c.mLeft,c.mRight];
  if(vals.some(v=>!Number.isFinite(v)||v<0))return bad('Ada kolom ukuran yang kosong atau negatif.');
  if(c.paperW<10||c.paperH<10||c.paperW>2000||c.paperH>2000)return bad('Ukuran kertas harus 10 sampai 2000 mm.');
  if(c.stickerW<1||c.stickerH<1)return bad('Ukuran stiker minimal 1 mm.');
  const fit=(space,size,gap)=>Math.max(0,Math.floor((space+gap)/(size+gap)+1e-6));
  const cols=fit(c.paperW-c.mLeft-c.mRight,c.stickerW,c.gapX);
  const rows=fit(c.paperH-c.mTop-c.mBottom,c.stickerH,c.gapY);
  const per=cols*rows;
  if(!per)return bad('Stiker tidak muat. Kecilkan stiker atau margin.');
  const gw=cols*c.stickerW+(cols-1)*c.gapX, gh=rows*c.stickerH+(rows-1)*c.gapY;
  const x=c.center?c.mLeft+(c.paperW-c.mLeft-c.mRight-gw)/2:c.mLeft;
  const y=c.center?c.mTop+(c.paperH-c.mTop-c.mBottom-gh)/2:c.mTop;
  const skip=Math.min(per-1,c.start-1);
  return {cols,rows,per,x,y,skip,pages:Math.ceil((c.qty+skip)/per)};
}
function pos(c,l,i){
  return [c.offX+l.x+(i%l.cols)*(c.stickerW+c.gapX), c.offY+l.y+Math.floor(i/l.cols)*(c.stickerH+c.gapY)];
}
function fitText(ctx,text,size,max,font){
  ctx.font=`bold ${size}px ${font}`;
  const w=ctx.measureText(text).width;
  if(w>max){size*=max/w;ctx.font=`bold ${size}px ${font}`}
  return size;
}
function roundPath(ctx,x,y,w,h,r){
  ctx.moveTo(x+r,y);
  ctx.arcTo(x+w,y,x+w,y+h,r);
  ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);
  ctx.arcTo(x,y,x+w,y,r);
  ctx.closePath();
}
function cropMarks(c,l,garis){
  const line=(a,b,d,e)=>garis(a+c.offX,b+c.offY,d+c.offX,e+c.offY);
  const x1=l.x+l.cols*c.stickerW+(l.cols-1)*c.gapX;
  const y1=l.y+l.rows*c.stickerH+(l.rows-1)*c.gapY;
  for(let i=0;i<l.cols;i++){
    const a=l.x+i*(c.stickerW+c.gapX);
    for(const x of [a,a+c.stickerW]){line(x,l.y-5,x,l.y-1);line(x,y1+1,x,y1+5)}
  }
  for(let i=0;i<l.rows;i++){
    const a=l.y+i*(c.stickerH+c.gapY);
    for(const y of [a,a+c.stickerH]){line(l.x-5,y,l.x-1,y);line(x1+1,y,x1+5,y)}
  }
}
/* dipakai preview DAN export, jadi hasilnya sama persis */
function drawSticker(ctx,x,y,w,h,i,c,px){
  const im=images.length?images[c.seq[i]]:null;
  const el=im&&(c.rot?putar(im):im.el);
  const label=c.labels.length?c.labels[(images.length?c.seq[i]:i)%c.labels.length].replace(/\{n\}/g,String(c.num+i).padStart(c.pad,'0')):'';
  const show=label&&(!im||c.text!=='none');
  ctx.save();
  ctx.beginPath();roundPath(ctx,x,y,w,h,c.radius*px);ctx.clip();
  ctx.fillStyle=c.bg;ctx.fillRect(x,y,w,h);
  const d=Math.min(c.inset*px,w/3,h/3);x+=d;y+=d;w-=2*d;h-=2*d;
  const textH=show&&im&&c.text==='below'?Math.min(h*.25,8*px):0;
  const ah=h-textH;
  if(im){
    ctx.save();ctx.beginPath();ctx.rect(x,y,w,ah);ctx.clip();
    if(c.fit==='stretch')ctx.drawImage(el,x,y,w,ah);
    else{
      const s=(c.fit==='cover'?Math.max:Math.min)(w/el.width,ah/el.height);
      const dw=el.width*s, dh=el.height*s;
      ctx.drawImage(el,x+(w-dw)/2,y+(ah-dh)/2,dw,dh);
    }
    ctx.restore();
  }
  if(show){
    ctx.textAlign='center';ctx.textBaseline='middle';
    const size=fitText(ctx,label,Math.min(textH?textH*.62:h*(im?.14:.3),(im?5:4.5)*px)*c.scale,w*.92,c.font);
    let ty=y+h/2;
    if(textH)ty=y+ah+textH/2;
    else if(im){
      const bh=size*1.5, bw=ctx.measureText(label).width+size;
      ty=y+h-bh/2-px;
      ctx.fillStyle=c.bg;ctx.globalAlpha=.9;
      ctx.fillRect(x+(w-bw)/2,ty-bh/2,bw,bh);
      ctx.globalAlpha=1;
    }
    ctx.fillStyle=c.color;ctx.fillText(label,x+w/2,ty);
  }
  ctx.restore();
}
let detailText='';
function showDetail(c,l){
  $('detail').hidden=!!l.error;
  detailText='';
  if(l.error)return;
  const f=v=>String(Math.round(v*100)/100);
  const mm=v=>f(v)+' mm';
  const size=(w,h)=>`${f(w)} × ${f(h)} mm`;
  const gw=l.cols*c.stickerW+(l.cols-1)*c.gapX, gh=l.rows*c.stickerH+(l.rows-1)*c.gapY;
  const aw=c.paperW-c.mLeft-c.mRight, ah=c.paperH-c.mTop-c.mBottom;
  const slots=l.pages*l.per;
  const count=(w,h)=>Math.max(0,Math.floor((aw+c.gapX)/(w+c.gapX)+1e-6))*Math.max(0,Math.floor((ah+c.gapY)/(h+c.gapY)+1e-6));
  const list=(n,start,step)=>Array.from({length:n},(_,i)=>f(start+i*step)).join(', ');
  const sections=[
    ['Kertas',[
      ['Ukuran kertas',size(c.paperW,c.paperH)],
      ['Area dalam margin',size(aw,ah)]]],
    ['Stiker dan grid',[
      ['Ukuran stiker',size(c.stickerW,c.stickerH)],
      ['Jarak antar stiker (X, Y)',size(c.gapX,c.gapY)],
      ['Jarak awal ke awal (X, Y)',size(c.stickerW+c.gapX,c.stickerH+c.gapY)],
      ['Ukuran seluruh grid',size(gw,gh)],
      ['Sisa ruang dalam margin',size(Math.max(0,aw-gw),Math.max(0,ah-gh))]]],
    ['Margin hasil (tepi kertas ke grid)',[
      ['Kiri',mm(l.x)],
      ['Kanan',mm(c.paperW-l.x-gw)],
      ['Atas',mm(l.y)],
      ['Bawah',mm(c.paperH-l.y-gh)]]],
    ['Posisi garis awal (mm)',[
      ['X tiap kolom',list(l.cols,l.x,c.stickerW+c.gapX)],
      ['Y tiap baris',list(l.rows,l.y,c.stickerH+c.gapY)]]],
    ['Produksi',[
      ['Total lembar',String(l.pages)],
      ['Slot dilewati di awal',String(l.skip)],
      ['Slot kosong di akhir',String(slots-l.skip-c.qty)],
      ['Luas kertas terpakai stiker',f(c.qty*c.stickerW*c.stickerH/(l.pages*c.paperW*c.paperH)*100)+'%']]],
    ['Saran layout',[
      ['Stiker diputar 90°',`${count(c.stickerH,c.stickerW)} per lembar (sekarang ${l.per})`],
      ['Lebar maks. untuk '+l.cols+' kolom',mm(Math.floor((aw-(l.cols-1)*c.gapX)/l.cols*100)/100)],
      ['Tinggi maks. untuk '+l.rows+' baris',mm(Math.floor((ah-(l.rows-1)*c.gapY)/l.rows*100)/100)],
      ['Kurang lebar untuk +1 kolom',mm(Math.max(0,c.stickerW+c.gapX-(aw-gw)))],
      ['Kurang tinggi untuk +1 baris',mm(Math.max(0,c.stickerH+c.gapY-(ah-gh)))]]]
  ];
  const body=$('detailBody');
  body.textContent='';
  for(const [title,rows] of sections){
    const h=document.createElement('h3'), t=document.createElement('table');
    h.textContent=title;
    detailText+=`\n${title}\n`;
    for(const [k,v] of rows){
      const tr=t.insertRow();
      tr.insertCell().textContent=k;
      tr.insertCell().textContent=v;
      detailText+=`${k}: ${v}\n`;
    }
    body.append(h,t);
  }
  const note=document.createElement('small');
  note.textContent='Cetak dengan skala 100% (Actual size) agar ukuran sesuai.';
  body.append(note);
}
function render(){
  const c=getCfg(), l=layout(c), cv=$('preview');
  $('warn').style.display=l.error?'block':'none';
  $('warn').textContent=l.error||'';
  $('export').disabled=!!l.error;
  $('fill').disabled=!!l.error||!!images.length;
  $('quantity').disabled=!!images.length;
  if(images.length)$('quantity').value=c.qty;
  $('sGrid').textContent=l.error?'-':`${l.cols}×${l.rows}`;
  $('sPer').textContent=l.error?'-':l.per;
  $('sPages').textContent=l.error?'-':l.pages;
  page=Math.max(0,Math.min(page,l.pages-1));
  $('pageInfo').textContent=l.error?'':`Halaman ${page+1} / ${l.pages}`;
  $('prev').disabled=page<=0;
  $('next').disabled=page>=l.pages-1;
  showDetail(c,l);
  cv.hidden=!!l.error;
  if(l.error)return;
  const maxW=Math.max(100,cv.parentElement.clientWidth-30);
  const maxH=innerWidth>=900?Math.max(240,innerHeight*.65):Math.max(140,innerHeight*.28);
  const s=Math.min(maxW/c.paperW,maxH/c.paperH), dpr=window.devicePixelRatio||1;
  cv.width=Math.round(c.paperW*s*dpr);cv.height=Math.round(c.paperH*s*dpr);
  cv.style.width=c.paperW*s+'px';cv.style.height=c.paperH*s+'px';
  const ctx=cv.getContext('2d');
  ctx.scale(s*dpr,s*dpr);
  ctx.fillStyle='#fff';ctx.fillRect(0,0,c.paperW,c.paperH);
  for(let k=0;k<l.per;k++){
    const i=page*l.per+k-l.skip;
    if(i<0||i>=c.qty)continue;
    const [x,y]=pos(c,l,k);
    /* gambar pada skala px agar font kecil tidak dibulatkan browser */
    ctx.save();ctx.translate(x,y);ctx.scale(.1,.1);
    drawSticker(ctx,0,0,c.stickerW*10,c.stickerH*10,i,c,10);
    ctx.restore();
    ctx.lineWidth=c.border?.3:.15;
    ctx.strokeStyle=c.border?c.cut:'#cbd5e1';
    ctx.beginPath();roundPath(ctx,x,y,c.stickerW,c.stickerH,c.radius);ctx.stroke();
  }
  if(c.marks){
    ctx.strokeStyle='#000';ctx.lineWidth=.2;ctx.beginPath();
    cropMarks(c,l,(a,b,d,e)=>{ctx.moveTo(a,b);ctx.lineTo(d,e)});
    ctx.stroke();
  }
}
function save(){
  const data={};
  IDS.forEach(id=>{const e=$(id);data[id]=e.type==='checkbox'?e.checked:e.value});
  try{localStorage.setItem(KEY,JSON.stringify(data))}catch(e){}
}
function restore(){
  try{
    const data=JSON.parse(localStorage.getItem(KEY))||{};
    $('unit').value=data.unit||'mm';
    IDS.forEach(id=>{
      if(!(id in data))return;
      const e=$(id);
      if(e.type==='checkbox')e.checked=data[id];else e.value=data[id];
    });
    labelSatuan();
  }catch(e){}
}
function changed(){save();cancelAnimationFrame(frame);frame=requestAnimationFrame(render)}

function loadImage(file){
  return new Promise((res,rej)=>{
    const url=URL.createObjectURL(file), img=new Image();
    img.onload=()=>{
      const s=Math.min(1,2000/Math.max(img.width,img.height));
      const el=document.createElement('canvas');
      el.width=Math.max(1,Math.round(img.width*s));
      el.height=Math.max(1,Math.round(img.height*s));
      el.getContext('2d').drawImage(img,0,0,el.width,el.height);
      URL.revokeObjectURL(url);
      res({name:file.name,qty:1,el,thumb:el.toDataURL('image/png')});
    };
    img.onerror=()=>{URL.revokeObjectURL(url);rej(new Error('gagal'))};
    img.src=url;
  });
}
async function addFiles(files){
  let fail=0;
  for(const f of Array.from(files)){
    try{images.push(await loadImage(f))}catch(e){fail++}
  }
  if(fail)toast(`${fail} file gagal dibaca`,'err');
  listImages();render();
}
function listImages(){
  const list=$('imageList');
  list.textContent='';
  images.forEach((im,i)=>{
    const d=document.createElement('div'), img=new Image(), b=document.createElement('button');
    d.className='thumb';img.src=im.thumb;img.alt=im.name;
    b.textContent='×';b.setAttribute('aria-label','Hapus '+im.name);
    b.onclick=()=>{images.splice(i,1);listImages();render()};
    d.append(img,b);list.append(kartu(d,i));
  });
  $('clearImg').hidden=!images.length;
  simpanGambar();
}
function fileName(){
  const d=new Date(), p=n=>String(n).padStart(2,'0');
  let n=$('filename').value.trim().replace(/[\\/:*?"<>|]/g,'_');
  if(!n)n=`stickers-${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
  return /\.pdf$/i.test(n)?n:n+'.pdf';
}
const isNative=()=>!!window.Capacitor?.isNativePlatform?.();
async function saveNative(name,data){
  try{
    const {Filesystem,Share}=window.Capacitor.Plugins;
    const {uri}=await Filesystem.writeFile({path:name,data,directory:'CACHE'});
    await Share.share({title:name,files:[uri]});
  }catch(e){
    if(!/cancel/i.test(e.message))toast('Gagal menyimpan: '+e.message,'err');
  }
}
async function exportPDF(){
  const c=getCfg(), l=layout(c), btn=$('export');
  if(l.error)return toast(l.error,'err');
  if(!window.jspdf)return toast('Library PDF belum termuat. Sambungkan internet lalu muat ulang.','err');
  const label=btn.textContent;
  btn.disabled=true;
  try{
    const orient=c.paperW>c.paperH?'landscape':'portrait';
    const doc=new jspdf.jsPDF({unit:'mm',format:[c.paperW,c.paperH],orientation:orient,compress:true});
    const px=Math.min(300/25.4,3000/Math.max(c.stickerW,c.stickerH));
    const cv=document.createElement('canvas');
    cv.width=Math.max(1,Math.round(c.stickerW*px));
    cv.height=Math.max(1,Math.round(c.stickerH*px));
    const ctx=cv.getContext('2d'), cache=new Map();
    const unik=c.labels.some(t=>t.includes('{n}'));
    for(let slot=0;slot<c.qty+l.skip;slot++){
      const k=slot%l.per, i=slot-l.skip;
      if(!k){
        if(slot){
          doc.addPage([c.paperW,c.paperH],orient);
          btn.textContent=`Halaman ${slot/l.per+1}/${l.pages}`;
          await new Promise(r=>setTimeout(r));
        }
        if(c.nomor){doc.setFontSize(7);doc.text(`${slot/l.per+1}/${l.pages}`,c.paperW-3,c.paperH-3,{align:'right'})}
        if(c.marks){doc.setDrawColor(0);doc.setLineWidth(.2);cropMarks(c,l,(a,b,d,e)=>doc.line(a,b,d,e))}
      }
      if(i<0)continue;
      const [x,y]=pos(c,l,k);
      const im=images.length?c.seq[i]:-1;
      const lb=c.labels.length?(images.length?c.seq[i]:i)%c.labels.length:-1;
      const alias=unik?`n${i}`:`s${im}_${lb}`;
      let data=cache.get(alias);
      if(!data){
        ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);
        drawSticker(ctx,0,0,cv.width,cv.height,i,c,px);
        data=cv.toDataURL('image/jpeg',.95);
        if(!unik)cache.set(alias,data);
      }
      doc.addImage(data,'JPEG',x,y,c.stickerW,c.stickerH,alias,'FAST');
      if(c.border){
        doc.setDrawColor(0);doc.setLineWidth(.2);
        doc.setDrawColor(c.cut);
        if(c.radius)doc.roundedRect(x,y,c.stickerW,c.stickerH,c.radius,c.radius);
        else doc.rect(x,y,c.stickerW,c.stickerH);
      }
    }
    const name=fileName();
    if(isNative())return await saveNative(name,doc.output('datauristring').split(',')[1]);
    if(serverOn){
      try{
        const b64=doc.output('datauristring').split(',')[1];
        const r=await fetch('/save',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({filename:name,pdf:b64})});
        const j=await r.json();
        if(!r.ok||!j.ok)throw new Error(j.error||'gagal');
        toast(`Tersimpan: ${j.path} (${j.size.toFixed(1)} KB)`,'ok');
        return;
      }catch(e){
        doc.save(name);
        toast('Server gagal menyimpan, PDF diunduh lewat browser.','err');
        return;
      }
    }
    doc.save(name);
    toast(`${name} diunduh`,'ok');
  }catch(e){
    toast(''+e.message,'err');
  }finally{
    btn.textContent=label;btn.disabled=false;
  }
}
async function ping(){
  try{
    const ctl=new AbortController(), t=setTimeout(()=>ctl.abort(),1500);
    const r=await fetch('/ping',{cache:'no-store',signal:ctl.signal});
    const j=await r.json();
    clearTimeout(t);
    if(j.ok){serverOn=true;$('modeBadge').textContent='Simpan ke '+j.download_dir;$('modeBadge').classList.add('on');return}
  }catch(e){}
  $('modeBadge').textContent='Mode browser';
}
async function checkUpdate(){
  try{
    const j=await (await fetch('./version.json?t='+Date.now(),{cache:'no-store'})).json();
    if(j.version&&j.version!==APP_VERSION)$('upd').style.display='block';
  }catch(e){}
}
$('upd').onclick=async()=>{
  if('caches'in window)await Promise.all((await caches.keys()).map(k=>caches.delete(k)));
  if('serviceWorker'in navigator)await Promise.all((await navigator.serviceWorker.getRegistrations()).map(r=>r.unregister()));
  location.reload();
};

function exportPNG(){
  const c=getCfg(), l=layout(c);
  if(l.error)return toast(l.error,'err');
  const px=Math.min(300/25.4,4000/Math.max(c.paperW,c.paperH));
  const cv=document.createElement('canvas');
  cv.width=Math.round(c.paperW*px);cv.height=Math.round(c.paperH*px);
  const ctx=cv.getContext('2d');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);
  ctx.scale(px,px);
  for(let k=0;k<l.per;k++){
    const i=page*l.per+k-l.skip;
    if(i<0||i>=c.qty)continue;
    const [x,y]=pos(c,l,k);
    ctx.save();ctx.translate(x,y);ctx.scale(.1,.1);
    drawSticker(ctx,0,0,c.stickerW*10,c.stickerH*10,i,c,10);
    ctx.restore();
    if(c.border){ctx.lineWidth=.2;ctx.strokeStyle=c.cut;ctx.beginPath();roundPath(ctx,x,y,c.stickerW,c.stickerH,c.radius);ctx.stroke()}
  }
  if(c.marks){
    ctx.lineWidth=.2;ctx.strokeStyle='#000';ctx.beginPath();
    cropMarks(c,l,(a,b,d,e)=>{ctx.moveTo(a,b);ctx.lineTo(d,e)});
    ctx.stroke();
  }
  cv.toBlob(b=>{
    if(!b)return toast('Gagal membuat PNG','err');
    if(isNative()){
      const r=new FileReader();
      r.onload=()=>saveNative(fileName().replace(/\.pdf$/i,`-hal${page+1}.png`),r.result.split(',')[1]);
      r.readAsDataURL(b);
      return;
    }
    const a=document.createElement('a');
    a.href=URL.createObjectURL(b);
    a.download=fileName().replace(/\.pdf$/i,`-hal${page+1}.png`);
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  });
}
const PKEY='sticker-presets';
function presets(){try{return JSON.parse(localStorage.getItem(PKEY))||{}}catch(e){return {}}}
function listPresets(sel=''){
  const el=$('preset');
  el.textContent='';
  el.add(new Option('Pilih preset',''));
  Object.keys(presets()).forEach(n=>el.add(new Option(n,n)));
  el.value=sel;
}
function storePresets(data){
  try{localStorage.setItem(PKEY,JSON.stringify(data));return true}
  catch(e){toast('Penyimpanan penuh atau diblokir','err');return false}
}
$('savePreset').onclick=()=>{
  const name=(prompt('Nama preset:',$('preset').value)||'').trim();
  if(!name)return;
  save();
  const all=presets();
  all[name]=localStorage.getItem(KEY);
  if(storePresets(all)){listPresets(name);toast('Preset disimpan','ok')}
};
$('delPreset').onclick=()=>{
  const name=$('preset').value;
  if(!name||!confirm(`Hapus preset ${name}?`))return;
  const all=presets();
  delete all[name];
  if(storePresets(all))listPresets();
};
$('preset').onchange=()=>{
  const data=presets()[$('preset').value];
  if(!data)return;
  localStorage.setItem(KEY,data);
  restore();page=0;render();
};
$('png').onclick=exportPNG;
listPresets();

function setTheme(t){
  if(!['light','dark'].includes(t))t='';
  if(t)document.documentElement.dataset.theme=t;
  else delete document.documentElement.dataset.theme;
  $('theme').value=t;
  const meta=document.querySelector('meta[name=theme-color]');
  meta.content=getComputedStyle(document.documentElement).getPropertyValue('--pri').trim();
  try{localStorage.setItem('sticker-theme',t)}catch(e){}
}
$('theme').onchange=e=>setTheme(e.target.value);
let saved='';
try{saved=localStorage.getItem('sticker-theme')||''}catch(e){}
setTheme(saved);
function setUiStyle(v){
  if(['1','2','3','4','5'].includes(v))document.documentElement.dataset.style=v;
  else delete document.documentElement.dataset.style;
  if($('uiStyle'))$('uiStyle').value=v;
  try{localStorage.setItem('sticker-style',v)}catch(e){}
}
if($('uiStyle')){$('uiStyle').onchange=e=>setUiStyle(e.target.value);setUiStyle((()=>{try{return localStorage.getItem('sticker-style')||''}catch(e){return ''}})());}
['prev','next'].forEach(id=>$(id).addEventListener('click',()=>{
  const cv=$('preview');
  cv.classList.remove('flip');
  void cv.offsetWidth;
  cv.classList.add('flip');
}));

$('copyDetail').onclick=async()=>{
  try{await navigator.clipboard.writeText(detailText.trim());toast('Rincian disalin','ok')}
  catch(e){toast('Gagal menyalin','err')}
};

function putar(m){
  if(!m.r){
    const k=document.createElement('canvas');k.width=m.el.height;k.height=m.el.width;
    const x=k.getContext('2d');x.translate(k.width,0);x.rotate(Math.PI/2);x.drawImage(m.el,0,0);
    m.r=k;
  }
  return m.r;
}
function kartu(d,i){
  const w=document.createElement('div'), q=document.createElement('input'), m=document.createElement('button');
  w.style.width='72px';
  q.type='number';q.min=1;q.value=images[i].qty;q.setAttribute('aria-label','Jumlah');
  q.oninput=()=>{images[i].qty=Math.max(1,parseInt(q.value,10)||1);changed();simpanGambar()};
  m.textContent='◀';m.disabled=!i;m.style.width='100%';
  m.onclick=()=>{[images[i-1],images[i]]=[images[i],images[i-1]];listImages();render()};
  w.append(d,q,m);
  return w;
}
function db(){
  return new Promise((ok,no)=>{
    const r=indexedDB.open('sticker',1);
    r.onupgradeneeded=()=>r.result.createObjectStore('g');
    r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);
  });
}
async function simpanGambar(){
  try{
    const d=await db();
    d.transaction('g','readwrite').objectStore('g').put(images.map(m=>({name:m.name,qty:m.qty,thumb:m.thumb})),'list');
  }catch(e){toast('Gambar gagal disimpan','err')}
}
async function muatGambar(){
  try{
    const d=await db();
    const data=await new Promise((ok,no)=>{
      const r=d.transaction('g').objectStore('g').get('list');
      r.onsuccess=()=>ok(r.result||[]);r.onerror=()=>no(r.error);
    });
    for(const m of data){
      const img=new Image();img.src=m.thumb;await img.decode();
      const el=document.createElement('canvas');el.width=img.width;el.height=img.height;
      el.getContext('2d').drawImage(img,0,0);
      images.push({...m,el});
    }
    if(data.length){listImages();render()}
  }catch(e){toast('Gambar tersimpan gagal dimuat','err')}
}
$('auto').onclick=()=>{
  const c=getCfg();
  let best=null;
  for(const o of ['portrait','landscape'])for(const tukar of [false,true]){
    const t={...c};
    if(o!==$('orientation').value)[t.paperW,t.paperH]=[c.paperH,c.paperW];
    if(tukar)[t.stickerW,t.stickerH]=[c.stickerH,c.stickerW];
    const per=layout(t).per;
    if(!best||per>best.per)best={per,o,t};
  }
  if(!best.per)return toast('Stiker tidak muat','err');
  $('orientation').value=best.o;
  $('stickerW').value=+(best.t.stickerW/F()).toFixed(3);$('stickerH').value=+(best.t.stickerH/F()).toFixed(3);
  changed();toast(best.per+' stiker per halaman','ok');
};
$('genap').onclick=()=>{
  const c=getCfg(), l=layout(c);
  if(l.error)return;
  const sisa=l.pages*l.per-l.skip-c.qty;
  if(images.length){images[images.length-1].qty+=sisa;listImages()}
  else $('quantity').value=c.qty+sisa;
  changed();
};
$('backup').onclick=()=>{
  const teks=JSON.stringify(presets()), nama='preset-stiker.json';
  if(isNative())return saveNative(nama,btoa(unescape(encodeURIComponent(teks))));
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([teks],{type:'application/json'}));
  a.download=nama;a.click();
};
$('restoreBtn').onclick=()=>$('restoreFile').click();
$('restoreFile').onchange=async e=>{
  try{
    const data=JSON.parse(await e.target.files[0].text());
    if(storePresets({...presets(),...data})){listPresets();toast('Preset dipulihkan','ok')}
  }catch(err){toast('File preset tidak valid','err')}
  e.target.value='';
};
const asli=[];
{
  const w=document.createTreeWalker(document.querySelector('main'),NodeFilter.SHOW_TEXT);
  let n;
  while(n=w.nextNode())if(n.textContent.trim()&&!n.parentElement.closest('textarea'))asli.push([n,n.textContent]);
}
function terapkan(){
  const u=$('unit').value, peta=new Map();
  $('texts').value.split('\n').forEach(b=>{
    const i=b.indexOf('=');
    if(i>0)peta.set(b.slice(0,i).trim(),b.slice(i+1).trim());
  });
  for(const [n,t] of asli){
    const k=t.trim(), baru=peta.has(k)?t.replace(k,()=>peta.get(k)):t;
    n.textContent=baru.replace('(mm)',`(${u})`);
  }
  const judul=$('appTitle').value.trim()||'Sticker Layout';
  document.querySelector('h1').textContent=judul;
  document.title=judul;
  if($('accent').value!=='#2563eb')document.documentElement.style.setProperty('--pri',$('accent').value);else document.documentElement.style.removeProperty('--pri');
  document.querySelector('meta[name=theme-color]').content=$('accent').value;
}
function labelSatuan(){$('unit').dataset.lama=$('unit').value;terapkan()}
$('unit').addEventListener('input',()=>{
  const r=SKALA[$('unit').dataset.lama||'mm']/F();
  LEN.forEach(id=>{const e=$(id);e.step='any';if(e.value!=='')e.value=+(e.value*r).toFixed(3)});
  labelSatuan();
});
try{
  const a=JSON.parse(localStorage.getItem('sticker-app'))||{};
  ['appTitle','accent','texts'].forEach(id=>{if(id in a)$(id).value=a[id]});
}catch(e){}
['appTitle','accent','texts'].forEach(id=>$(id).addEventListener('input',()=>{
  localStorage.setItem('sticker-app',JSON.stringify({appTitle:$('appTitle').value,accent:$('accent').value,texts:$('texts').value}));
  terapkan();
}));
LEN.forEach(id=>$(id).step='any');
muatGambar();
restore();
terapkan();
IDS.forEach(id=>{
  const e=$(id);
  const handler=()=>{
    if(id==='paperSize'&&PAPER[e.value])[$('paperW').value,$('paperH').value]=PAPER[e.value].map(x=>+(x/F()).toFixed(3));
    if(id==='paperW'||id==='paperH')$('paperSize').value='Custom';
    changed();
  };
  e.addEventListener('input',handler);
  if(e.tagName==='SELECT')e.addEventListener('change',handler);
});
$('quantity').addEventListener('change',()=>{$('quantity').value=getCfg().qty;changed()});
$('imageInput').onchange=async e=>{await addFiles(e.target.files);e.target.value=''};
const drop=$('drop');
['dragenter','dragover'].forEach(n=>drop.addEventListener(n,e=>{e.preventDefault();drop.classList.add('over')}));
['dragleave','drop'].forEach(n=>drop.addEventListener(n,e=>{e.preventDefault();drop.classList.remove('over')}));
drop.addEventListener('drop',e=>addFiles(e.dataTransfer.files));
$('clearImg').onclick=()=>{if(confirm('Hapus semua gambar?')){images=[];listImages();render()}};
$('fill').onclick=()=>{const l=layout(getCfg());if(!l.error){$('quantity').value=l.per-l.skip;changed()}};
$('reset').onclick=()=>{if(confirm('Reset semua pengaturan?')){try{localStorage.removeItem(KEY)}catch(e){}location.reload()}};
$('prev').onclick=()=>{page--;render()};
$('next').onclick=()=>{page++;render()};
$('export').onclick=exportPDF;
addEventListener('resize',changed);
addEventListener('online',checkUpdate);
setInterval(checkUpdate,300000);
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{});
render();ping();checkUpdate();
