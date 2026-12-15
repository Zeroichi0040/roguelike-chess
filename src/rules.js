// Game rules only: what each piece may do. Reads the global `board`.
function moves(r,c){
  const p=board[r][c],out=[];
  if(!p)return out;
  const side=p[0];
  const inside=(y,x)=>y>=0&&y<6&&x>=0&&x<3;
  if(p[1]==="K"){
    // No check rules: the king may go to any neighbouring square not held by its own side.
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      const y=r+dy,x=c+dx;
      if((dy||dx)&&inside(y,x)&&board[y][x][0]!==side)out.push([y,x]);
    }
  }else{
    const y=r+(side==="w"?-1:1);
    if(inside(y,c)&&!board[y][c])out.push([y,c]);
    for(const x of[c-1,c+1])
      if(inside(y,x)&&board[y][x]&&board[y][x][0]!==side)out.push([y,x]);
  }
  return out;
}
const hasMove=side=>board.some((row,r)=>row.some((p,c)=>p[0]===side&&moves(r,c).length));
// Row a pawn must reach to win the game.
const goalRow=side=>side==="w"?0:5;
