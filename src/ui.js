// State, input and drawing. IMG is injected by build.py.
let drag=null,rightFrom=null;
const arrows=new Set(),marks=new Set();
const NAMES={wK:"White king",wP:"White pawn",bK:"Black king",bP:"Black pawn"};
let board,turn,selected,last,winner,history;
function reset(){
  board=[["","bK",""],["bP","bP","bP"],["","",""],["","",""],["wP","wP","wP"],["","wK",""]];
  cancelDrag();clearDrawings();turn="w";selected=null;last=null;winner=null;history=[];render();
}
const squareEl=(r,c)=>document.querySelector(`.sq[data-r="${r}"][data-c="${c}"]`);
const legal=(from,r,c)=>moves(...from).some(([y,x])=>y===r&&x===c);
function makeMove(from,to,animate){
  const[sr,sc]=from,[r,c]=to;
  history.push({board:board.map(x=>[...x]),turn,last});
  const taken=board[r][c];
  board[r][c]=board[sr][sc];board[sr][sc]="";
  last=[from,to];selected=null;
  if(taken[1]==="K")winner=turn;
  else{
    turn=turn==="w"?"b":"w";
    if(!hasMove(turn))winner="draw";
  }
  clearDrawings();render();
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
  document.querySelectorAll(".sq").forEach(q=>q.classList.toggle("mark",marks.has(q.dataset.r+q.dataset.c)));
  document.getElementById("arrows").innerHTML=[...arrows].map(key=>{
    const[r1,c1,r2,c2]=[...key].map(Number);
    const x1=c1+.5,y1=r1+.5,x2=c2+.5,y2=r2+.5,len=Math.hypot(x2-x1,y2-y1),ux=(x2-x1)/len,uy=(y2-y1)/len;
    const bx=x2-ux*.38,by=y2-uy*.38;
    return `<g opacity=".8"><line x1="${x1+ux*.3}" y1="${y1+uy*.3}" x2="${bx}" y2="${by}" stroke="#f5a300" stroke-width=".16"/><polygon fill="#f5a300" points="${x2},${y2} ${bx-uy*.24},${by+ux*.24} ${bx+uy*.24},${by-ux*.24}"/></g>`;
  }).join("");
}
const boardEl=document.getElementById("board");
boardEl.addEventListener("contextmenu",e=>e.preventDefault());
boardEl.addEventListener("pointerdown",e=>{
  const sq=squareAt(e.clientX,e.clientY);
  if(!sq||e.button!==0||drag)return;
  clearDrawings();
  if(winner)return;
  const[r,c]=sq;
  if(selected&&legal(selected,r,c))return makeMove(selected,sq,true);
  if(board[r][c][0]!==turn){selected=null;render();return;}
  const again=!!selected&&selected[0]===r&&selected[1]===c;
  selected=sq;render();
  drag={from:sq,id:e.pointerId,x:e.clientX,y:e.clientY,again,ghost:null};
});
boardEl.addEventListener("mousedown",e=>{
  if(e.button!==2)return;
  if(drag){cancelDrag();selected=null;render();}
  else rightFrom=squareAt(e.clientX,e.clientY);
});
addEventListener("mouseup",e=>{
  if(e.button!==2)return;
  const to=squareAt(e.clientX,e.clientY),from=rightFrom;rightFrom=null;
  if(!from||!to)return;
  const toggle=(set,k)=>set.has(k)?set.delete(k):set.add(k);
  if(from+""===to+"")toggle(marks,""+from[0]+from[1]);
  else toggle(arrows,[...from,...to].join(""));
  drawArrows();
});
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
  const el=document.getElementById("board");el.innerHTML="";
  const targets=selected?moves(...selected):[];
  const at=(list,r,c)=>list.some(([y,x])=>y===r&&x===c);
  board.forEach((row,r)=>row.forEach((p,c)=>{
    const b=document.createElement("button");
    b.className="sq"+((r+c)%2?" dark":"");
    b.dataset.r=r;b.dataset.c=c;
    b.setAttribute("aria-label",(p?NAMES[p]:"Empty")+" at "+"abc"[c]+(6-r));
    if(last&&at(last,r,c))b.classList.add("last");
    if(selected&&selected[0]===r&&selected[1]===c)b.classList.add("sel");
    if(at(targets,r,c))b.classList.add(p?"capture":"move");
    if(p){const i=document.createElement("img");i.src=IMG[p];i.alt="";b.appendChild(i);}
    // Keyboard only: mouse and touch are handled by the pointer events above.
    b.onclick=e=>{
      if(e.detail||winner)return;
      if(selected&&legal(selected,r,c))makeMove(selected,[r,c],true);
      else{selected=p[0]===turn?[r,c]:null;render();}
    };
    el.appendChild(b);
  }));
  drawArrows();
  const name=s=>s==="w"?"White":"Black";
  document.getElementById("status").textContent=
    winner==="draw"?"Draw: no moves left":winner?name(winner)+" wins: king captured!":name(turn)+" to move";
  document.getElementById("undo").disabled=!history.length;
}
document.getElementById("undo").onclick=()=>{
  const s=history.pop();if(!s)return;
  const[from,to]=last;
  cancelDrag();clearDrawings();
  ({board,turn,last}=s);selected=null;winner=null;render();
  slide(to,from);
};
document.getElementById("restart").onclick=reset;
reset();
