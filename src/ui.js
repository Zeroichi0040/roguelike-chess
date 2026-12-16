// State, input and drawing. IMG is injected by build.py; board, pieces and rules come from rules.js.
const LAYOUT_KEY="roguelike-chess-layout",SECS_KEY="roguelike-chess-secs";
const store={
  get(k){try{return localStorage.getItem(k);}catch(e){return null;}},
  set(k,v){try{localStorage.setItem(k,v);}catch(e){}}
};
const $=id=>document.getElementById(id);
const boardEl=$("board"),cardsEl=$("cards"),timerEl=$("timer"),secsEl=$("secs");
const iconSrc=p=>IMG[(p[0]==="w"?"white":"black")+"-"+PIECES[p[1]].icon];
const pieceName=p=>(p[0]==="w"?"White ":"Black ")+PIECES[p[1]].name.toLowerCase();
const COL_NAMES="abcdefghijklmnopqrstuvwxyz";
// The board size comes from ROWS and COLS in rules.js; the page just follows it.
document.documentElement.style.setProperty("--cols",COLS);
document.documentElement.style.setProperty("--rows",ROWS);
$("arrows").setAttribute("viewBox","0 0 "+COLS+" "+ROWS);
document.title="Mini Chess "+COLS+"x"+ROWS;
$("title").textContent="Mini Chess "+COLS+"\u00d7"+ROWS;
let drag=null,rightFrom=null;
const arrows=new Set(),marks=new Set();
let game,selected=null;
let phase="prep",prepSide="w",deadline=0,timerId=null,cardSel=null,hoverCell=null;

function validLayout(b){
  if(!Array.isArray(b)||b.length!==ROWS)return false;
  const cnt={};
  for(let r=0;r<ROWS;r++){
    if(!Array.isArray(b[r])||b[r].length!==COLS)return false;
    for(const p of b[r]){
      if(p==="")continue;
      if(typeof p!=="string"||!/^[wb][A-Z]$/.test(p)||!PIECES[p[1]]||!ZONE[p[0]].includes(r))return false;
      cnt[p]=(cnt[p]||0)+1;
      if(cnt[p]>PIECES[p[1]].count)return false;
    }
  }
  return true;
}
function loadLayout(){
  try{const b=JSON.parse(store.get(LAYOUT_KEY));if(validLayout(b))return b;}catch(e){}
  return classicLayout();
}
let layout=loadLayout(); // the arrangement the last round started with
const countOf=(side,t)=>countPieces(game.board,side+t);
const hasKing=side=>countOf(side,"K")>0;
const canPlace=(r,c)=>ZONE[prepSide].includes(r)&&game.board[r][c]==="";

// ---- preparation phase ----
function secs(){const n=Math.round(+secsEl.value);return n>=5&&n<=600?n:30;}
function updateTimer(){
  const s=Math.max(0,Math.ceil((deadline-Date.now())/1000));
  timerEl.textContent=Math.floor(s/60)+":"+String(s%60).padStart(2,"0");
  timerEl.classList.toggle("low",s<=5);
}
function startPrep(side){
  clearInterval(timerId);
  phase="prep";prepSide=side;cardSel=null;hoverCell=null;
  deadline=Date.now()+secs()*1000;
  timerId=setInterval(()=>{if(Date.now()>=deadline)finishPrep(true);else updateTimer();},250);
  render();
}
function autoKing(side){
  const home=side==="w"?ROWS-1:0;
  const cells=[[home,Math.floor(COLS/2)],...ZONE[side].flatMap(r=>range(0,COLS).map(c=>[r,c]))];
  const[r,c]=cells.find(([y,x])=>game.board[y][x]==="");
  game.board[r][c]=side+"K";
}
function finishPrep(timeout){
  if(phase!=="prep")return;
  if(!hasKing(prepSide)){
    if(!timeout)return;
    autoKing(prepSide);
  }
  clearInterval(timerId);
  if(prepSide==="w")startPrep("b");else startPlay();
}
function startPlay(){
  phase="play";
  layout=cloneBoard(game.board);
  store.set(LAYOUT_KEY,JSON.stringify(layout));
  Object.assign(game,{turn:"w",last:null,winner:null,reason:"",history:[]});
  selected=null;cardSel=null;hoverCell=null;
  startResult(game);render();
}
function place(r,c){
  if(!cardSel||!canPlace(r,c))return;
  game.board[r][c]=prepSide+cardSel;
  render();
}
function removeAt(r,c){
  if(phase==="prep"&&ZONE[prepSide].includes(r)&&game.board[r][c]){game.board[r][c]="";render();}
}
function renderCards(){
  cardsEl.dataset.side=prepSide;
  cardsEl.querySelectorAll(".card").forEach(b=>{
    const t=b.dataset.t,left=PIECES[t].count-countOf(prepSide,t);
    if(left<=0&&cardSel===t)cardSel=null;
    b.disabled=left<=0;
    b.classList.toggle("sel",cardSel===t);
    b.querySelector(".cnt").textContent="\u00d7"+left;
    b.querySelector("img").src=iconSrc(prepSide+t);
  });
}
function updatePreview(){
  document.querySelectorAll(".pv").forEach(n=>n.remove());
  document.querySelectorAll(".pv-bad").forEach(n=>n.classList.remove("pv-bad"));
  if(phase!=="prep"||!cardSel||!hoverCell)return;
  const[r,c]=hoverCell,el=squareEl(r,c);
  if(!el)return;
  const ok=canPlace(r,c),img=document.createElement("img");
  img.src=iconSrc(prepSide+cardSel);img.alt="";img.className="pv"+(ok?"":" bad");
  el.appendChild(img);
  if(!ok)el.classList.add("pv-bad");
}
for(const t of Object.keys(PIECES)){
  const b=document.createElement("button");
  b.className="card";b.dataset.t=t;
  b.innerHTML='<span class="cname">'+PIECES[t].name+'</span><span class="cicon"><img alt=""><b class="cnt"></b></span>';
  b.onclick=()=>{cardSel=cardSel===t?null:t;renderCards();updatePreview();};
  cardsEl.appendChild(b);
}
addEventListener("keydown",e=>{
  if(e.key==="Escape"&&phase==="prep"&&cardSel){cardSel=null;renderCards();updatePreview();}
});
$("ready").onclick=()=>finishPrep(false);
$("clear").onclick=()=>{
  if(phase!=="prep")return;
  for(const r of ZONE[prepSide])for(let c=0;c<COLS;c++)game.board[r][c]="";
  render();
};
secsEl.value=store.get(SECS_KEY)||30;
secsEl.value=secs();
secsEl.onchange=()=>{secsEl.value=secs();store.set(SECS_KEY,secsEl.value);};

// ---- playing ----
// New game: restore the last layout and start White's preparation.
function reset(){
  game=newGame(layout);
  cancelDrag();clearDrawings();selected=null;
  startPrep("w");
}
const squareEl=(r,c)=>document.querySelector(`.sq[data-r="${r}"][data-c="${c}"]`);
const legal=(from,r,c)=>legalMoves(game.board,...from).some(([y,x])=>y===r&&x===c);
function makeMove(from,to,animate){
  playMove(game,from,to);
  selected=null;clearDrawings();render();
  if(animate)slide(from,to);
}
// Glide the piece now standing on "to" in from the "from" square.
function slide(from,to){
  const img=squareEl(...to).querySelector("img");
  if(!img)return;
  const a=squareEl(...from).getBoundingClientRect(),b=squareEl(...to).getBoundingClientRect();
  img.style.zIndex=2;
  img.animate([{transform:`translate(${a.left-b.left}px,${a.top-b.top}px)`},{transform:"none"}],{duration:200,easing:"ease-in-out"});
}
function squareAt(x,y){
  const q=document.elementFromPoint(x,y)?.closest(".sq");
  return q?[+q.dataset.r,+q.dataset.c]:null;
}
function cancelDrag(){
  if(!drag)return;
  drag.ghost?.remove();drag=null;
  document.querySelector(".hover")?.classList.remove("hover");
}
function clearDrawings(){arrows.clear();marks.clear();drawArrows();}
function drawArrows(){
  document.querySelectorAll(".sq").forEach(q=>q.classList.toggle("mark",marks.has(q.dataset.r+","+q.dataset.c)));
  $("arrows").innerHTML=[...arrows].map(key=>{
    const[r1,c1,r2,c2]=key.split(",").map(Number);
    const x1=c1+.5,y1=r1+.5,x2=c2+.5,y2=r2+.5,len=Math.hypot(x2-x1,y2-y1),ux=(x2-x1)/len,uy=(y2-y1)/len;
    const bx=x2-ux*.38,by=y2-uy*.38;
    return `<g opacity=".8"><line x1="${x1+ux*.3}" y1="${y1+uy*.3}" x2="${bx}" y2="${by}" stroke="#f5a300" stroke-width=".16"/><polygon fill="#f5a300" points="${x2},${y2} ${bx-uy*.24},${by+ux*.24} ${bx+uy*.24},${by-ux*.24}"/></g>`;
  }).join("");
}
boardEl.addEventListener("contextmenu",e=>e.preventDefault());
boardEl.addEventListener("pointerdown",e=>{
  const sq=squareAt(e.clientX,e.clientY);
  if(!sq||e.button!==0||drag)return;
  if(phase==="prep"){
    if(cardSel)place(...sq);
    else if(e.pointerType==="touch")removeAt(...sq);
    return;
  }
  clearDrawings();
  if(game.winner)return;
  const[r,c]=sq;
  if(selected&&legal(selected,r,c))return makeMove(selected,sq,true);
  if(game.board[r][c][0]!==game.turn){selected=null;render();return;}
  const again=!!selected&&selected[0]===r&&selected[1]===c;
  selected=sq;render();
  drag={from:sq,id:e.pointerId,x:e.clientX,y:e.clientY,again,ghost:null};
});
boardEl.addEventListener("mousedown",e=>{
  if(e.button!==2)return;
  if(phase==="prep"){const sq=squareAt(e.clientX,e.clientY);if(sq)removeAt(...sq);return;}
  if(drag){cancelDrag();selected=null;render();}
  else rightFrom=squareAt(e.clientX,e.clientY);
});
addEventListener("mouseup",e=>{
  if(e.button!==2)return;
  const to=squareAt(e.clientX,e.clientY),from=rightFrom;rightFrom=null;
  if(!from||!to)return;
  const toggle=(set,k)=>set.has(k)?set.delete(k):set.add(k);
  if(from+""===to+"")toggle(marks,from[0]+","+from[1]);
  else toggle(arrows,[...from,...to].join(","));
  drawArrows();
});
boardEl.addEventListener("mousemove",e=>{
  if(phase!=="prep")return;
  hoverCell=squareAt(e.clientX,e.clientY);updatePreview();
});
boardEl.addEventListener("mouseleave",()=>{hoverCell=null;updatePreview();});
addEventListener("pointermove",e=>{
  if(!drag||e.pointerId!==drag.id)return;
  // Left button let go while the right one is still down: no pointerup arrives.
  if(e.pointerType==="mouse"&&!(e.buttons&1)){cancelDrag();render();return;}
  if(!drag.ghost){
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;
    const img=squareEl(...drag.from).querySelector("img"),g=img.cloneNode();
    const size=img.getBoundingClientRect().width;
    g.className="ghost";g.style.width=g.style.height=size+"px";
    document.body.appendChild(g);img.style.opacity=0;drag.ghost=g;
  }
  drag.ghost.style.left=e.clientX+"px";drag.ghost.style.top=e.clientY+"px";
  document.querySelector(".hover")?.classList.remove("hover");
  const sq=squareAt(e.clientX,e.clientY);
  if(sq)squareEl(...sq).classList.add("hover");
});
addEventListener("pointerup",e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const{from,ghost,again}=drag,to=squareAt(e.clientX,e.clientY);
  cancelDrag();
  if(ghost&&to&&legal(from,...to))return makeMove(from,to,false);
  if(!ghost&&again)selected=null;
  render();
});
addEventListener("pointercancel",()=>{if(drag){cancelDrag();render();}});
function render(){
  const prep=phase==="prep";
  boardEl.innerHTML="";
  const targets=selected?legalMoves(game.board,...selected):[];
  const at=(list,r,c)=>list.some(([y,x])=>y===r&&x===c);
  game.board.forEach((row,r)=>row.forEach((p,c)=>{
    const b=document.createElement("button");
    b.className="sq"+((r+c)%2?" dark":"");
    if(prep&&!ZONE[prepSide].includes(r))b.classList.add("dim");
    b.dataset.r=r;b.dataset.c=c;
    b.setAttribute("aria-label",(p?pieceName(p):"Empty")+" at "+COL_NAMES[c]+(ROWS-r));
    if(game.last&&at(game.last,r,c))b.classList.add("last");
    if(selected&&selected[0]===r&&selected[1]===c)b.classList.add("sel");
    if(at(targets,r,c))b.classList.add(p?"capture":"move");
    if(p){const i=document.createElement("img");i.src=iconSrc(p);i.alt="";b.appendChild(i);}
    // Keyboard only: mouse and touch are handled by the pointer events above.
    b.onclick=e=>{
      if(e.detail)return;
      if(phase==="prep"){if(cardSel)place(r,c);else removeAt(r,c);return;}
      if(game.winner)return;
      if(selected&&legal(selected,r,c))makeMove(selected,[r,c],true);
      else{selected=p[0]===game.turn?[r,c]:null;render();}
    };
    boardEl.appendChild(b);
  }));
  drawArrows();
  const name=s=>s==="w"?"White":"Black";
  $("status").textContent=prep?name(prepSide)+": arrange your pieces":
    game.winner==="draw"?"Draw: "+game.reason:game.winner?name(game.winner)+" wins: "+game.reason+"!":name(game.turn)+" to move";
  $("timerrow").hidden=cardsEl.hidden=$("ready").hidden=$("clear").hidden=!prep;
  $("undo").hidden=prep;
  $("undo").disabled=!game.history.length;
  $("hint").textContent=prep?"Pick a card, then click a cell. Right-click removes a piece (touch: tap a piece).":"Right-click: highlight a square, right-drag: arrow";
  if(prep){
    $("ready").disabled=!hasKing(prepSide);
    renderCards();updateTimer();updatePreview();
  }
}
$("undo").onclick=()=>{
  const undone=undoMove(game);if(!undone)return;
  const[from,to]=undone;
  cancelDrag();clearDrawings();selected=null;render();
  slide(to,from);
};
$("restart").onclick=reset;
reset();
