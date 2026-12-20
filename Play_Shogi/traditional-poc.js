
(()=>{
document.getElementById('status').textContent='Local script started. Preparing the board…';
try {
const base='/Play_Shogi/pieces/kanji_brown/';
const files={
'K':'OU','R':'HI','B':'KA','G':'KI','S':'GI','N':'KE','L':'KY','P':'FU',
'+R':'RY','+B':'UM','+S':'NG','+N':'NK','+L':'NY','+P':'TO'
};
const labels={K:'King',R:'Rook',B:'Bishop',G:'Gold',S:'Silver',N:'Knight',L:'Lance',P:'Pawn','+R':'Promoted rook','+B':'Promoted bishop','+S':'Promoted silver','+N':'Promoted knight','+L':'Promoted lance','+P':'Promoted pawn'};
const asset=(piece)=>base+files[piece]+'.svg';
const board=document.getElementById('board'),status=document.getElementById('status');
let mode='initial',flipped=false;
function initialPosition(){
 const b=Array(81).fill(null),back=['L','N','S','G','K','G','S','N','L'];
 for(let x=0;x<9;x++){b[x]={p:back[x],s:-1};b[18+x]={p:'P',s:-1};b[54+x]={p:'P',s:1};b[72+x]={p:back[x],s:1};}
 b[10]={p:'R',s:-1};b[16]={p:'B',s:-1};b[64]={p:'B',s:1};b[70]={p:'R',s:1};
 return b;
}
function promotedPosition(){
 const b=initialPosition();
 const demo=[['+R',1,3],['+B',1,4],['+S',1,5],['+N',1,6],['+L',1,7],['+P',1,8],['+R',-1,9],['+B',-1,10],['+S',-1,11],['+N',-1,12],['+L',-1,13],['+P',-1,14]];
 demo.forEach(([p,s,i])=>{b[i]={p,s};});
 return b;
}
function render(){
 const b=mode==='initial'?initialPosition():promotedPosition();board.innerHTML='';
 for(let n=0;n<81;n++){
  const i=flipped?80-n:n,p=b[i],cell=document.createElement('div');cell.className='cell';
  if(p){const img=document.createElement('img');img.src=asset(p.p);if(p.s===-1)img.style.transform='rotate(180deg)';img.alt=(p.s===1?'Sente ':'Gote ')+labels[p.p];img.loading='eager';img.onerror=()=>{status.textContent='Could not load SVG: '+img.src;};cell.appendChild(img);}
  if(n%9===0){const c=document.createElement('span');c.className='coord';c.textContent=9-Math.floor(i/9);cell.appendChild(c);}
  board.appendChild(cell);
 }
 status.textContent='Board rendered. Checking SVG image loading…';
 const imgs=[...board.querySelectorAll('img')];let done=0,failed=0;
 imgs.forEach(img=>{const finish=()=>{done++;if(done===imgs.length)status.textContent=failed?'Loaded '+(done-failed)+' piece images; '+failed+' failed.':'Success: all '+done+' board piece images loaded.';};if(img.complete){if(img.naturalWidth===0)failed++;finish();}else{img.addEventListener('load',finish,{once:true});img.addEventListener('error',()=>{failed++;finish();},{once:true});}});
}
function renderSamples(){
 const el=document.getElementById('sample');el.innerHTML='';
 ['K','R','B','G','S','N','L','P','+R','+B','+S','+N','+L','+P'].forEach(p=>{
  const item=document.createElement('div');item.className='sample-item';
  const img=document.createElement('img');img.src=asset(p);img.alt=labels[p];
  const label=document.createElement('div');label.textContent=labels[p];item.append(img,label);el.append(item);
 });
}
document.getElementById('initial').onclick=()=>{mode='initial';document.getElementById('initial').classList.add('active');document.getElementById('promoted').classList.remove('active');render();};
document.getElementById('promoted').onclick=()=>{mode='promoted';document.getElementById('promoted').classList.add('active');document.getElementById('initial').classList.remove('active');render();};
document.getElementById('flip').onclick=()=>{flipped=!flipped;render();};
renderSamples();render();
} catch(error) {
 document.getElementById('status').textContent='JavaScript error: '+(error && error.message ? error.message : String(error));
 console.error('Traditional Shogi POC error:',error);
}
})();
