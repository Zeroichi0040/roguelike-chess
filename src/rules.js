// Pure game rules: no DOM, no globals except the constants below. Every function takes the
// board or game it works on. A board is ROWS arrays of COLS strings: "" is empty, anything
// else is side + piece type ("wK" is the white king, "bP" the black pawn).

// ---- board ----
const ROWS=6,COLS=3,SETUP_ROWS=2;
const range=(a,b)=>Array.from({length:b-a},(_,i)=>a+i);
const ZONE={w:range(ROWS-SETUP_ROWS,ROWS),b:range(0,SETUP_ROWS)}; // rows each side may arrange in
const inside=(y,x)=>y>=0&&y<ROWS&&x>=0&&x<COLS;
const otherSide=side=>side==="w"?"b":"w";
const goalRow=side=>side==="w"?0:ROWS-1; // row a pawn must reach to win
const emptyBoard=()=>Array.from({length:ROWS},()=>Array(COLS).fill(""));
const cloneBoard=b=>b.map(r=>[...r]);
const countPieces=(board,piece)=>board.reduce((n,row)=>n+row.filter(p=>p===piece).length,0);

// ---- pieces ----
// One entry per piece type. To add a piece: add it here, with its moves, and put
// white-<icon>.svg and black-<icon>.svg in assets/pieces/. The cards, the layout check
// and the icon bundling all read this table.
//   count: how many each side may deploy.
//   moves(board,r,c,side): every square the piece on (r,c) may move to or capture on.
const PIECES={
  K:{name:"King",icon:"king",count:1,
    // Any neighbouring square not held by its own side. There are no check rules.
    moves(board,r,c,side){
      const out=[];
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
        const y=r+dy,x=c+dx;
        if((dy||dx)&&inside(y,x)&&board[y][x][0]!==side)out.push([y,x]);
      }
      return out;
    }},
  P:{name:"Pawn",icon:"pawn",count:3,
    // One square straight ahead if empty, one square diagonally ahead to capture.
    moves(board,r,c,side){
      const out=[],y=r+(side==="w"?-1:1);
      if(inside(y,c)&&!board[y][c])out.push([y,c]);
      for(const x of[c-1,c+1])
        if(inside(y,x)&&board[y][x]&&board[y][x][0]!==side)out.push([y,x]);
      return out;
    }}
};
function legalMoves(board,r,c){
  const p=board[r][c];
  return p?PIECES[p[1]].moves(board,r,c,p[0]):[];
}
const hasMove=(board,side)=>board.some((row,r)=>row.some((p,c)=>p[0]===side&&legalMoves(board,r,c).length>0));

// The default arrangement: king on the back row, pawns across the second row.
function classicLayout(){
  const b=emptyBoard(),mid=Math.floor(COLS/2);
  b[0][mid]="bK";b[ROWS-1][mid]="wK";
  for(let c=0;c<Math.min(PIECES.P.count,COLS);c++){b[1][c]="bP";b[ROWS-2][c]="wP";}
  return b;
}

// ---- win and draw rules ----
// Checked in order after every move and once when play starts; the first one that answers
// ends the game. check(ctx) returns {winner:"w"|"b"|"draw",reason} or null. ctx holds:
//   board, next (side to move), side (who just moved, "" at the start),
//   moved and captured (piece codes, "" if none), to ([row,col] or null).
// A different rule list can be passed to startResult and playMove (for example per run).
const win=(side,reason)=>({winner:side,reason});
const draw=reason=>({winner:"draw",reason});
const RULES=[
  {id:"king-capture",check:c=>c.captured[1]==="K"?win(c.side,"king captured"):null},
  {id:"pawn-race",check:c=>c.moved[1]==="P"&&c.to&&c.to[0]===goalRow(c.side)?win(c.side,"pawn reached the end"):null},
  {id:"only-kings",check:c=>c.board.every(row=>row.every(p=>!p||p[1]==="K"))?draw("only kings left"):null},
  {id:"no-moves",check:c=>!hasMove(c.board,c.next)?draw("no moves left"):null}
];
function checkResult(ctx,rules=RULES){
  for(const rule of rules){const res=rule.check(ctx);if(res)return res;}
  return null;
}

// ---- game state ----
// game: {board, turn, last, winner (null|"w"|"b"|"draw"), reason, history}
const newGame=board=>({board:cloneBoard(board),turn:"w",last:null,winner:null,reason:"",history:[]});
// Everything Undo restores. Extend this if the game gains more state.
const snapshot=g=>({board:cloneBoard(g.board),turn:g.turn,last:g.last});
// Run the rules on the starting position (an empty or stuck setup can end the game at once).
function startResult(g,rules=RULES){
  const res=checkResult({board:g.board,next:g.turn,side:"",moved:"",captured:"",to:null},rules);
  g.winner=res?res.winner:null;g.reason=res?res.reason:"";
}
// Play the move [from]->[to] for the side to move. The caller has checked it is legal.
function playMove(g,from,to,rules=RULES){
  g.history.push(snapshot(g));
  const[sr,sc]=from,[r,c]=to,side=g.turn,moved=g.board[sr][sc],captured=g.board[r][c];
  g.board[r][c]=moved;g.board[sr][sc]="";
  g.last=[from,to];
  const next=otherSide(side);
  const res=checkResult({board:g.board,next,side,moved,captured,to},rules);
  if(res){g.winner=res.winner;g.reason=res.reason;}
  if(!res||res.winner==="draw")g.turn=next;
}
// Take back the last move. Returns that move as [from,to], or null if there is none.
function undoMove(g){
  const s=g.history.pop();
  if(!s)return null;
  const undone=g.last;
  Object.assign(g,s,{winner:null,reason:""});
  return undone;
}
