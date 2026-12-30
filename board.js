// Индекс игрока 0 — создатель, 1 — гость. Первым всегда ходит X.
// После реванша игроки меняются фигурами, счёт остаётся за игроком.
const lines = [
  [0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]
];
export class Match {
  constructor() {
    this.round=0;
    this.wins=[0,0];
    this.reset();
  }
  reset() {
    this.board=Array(9).fill('');
    this.seq=0;
    this.line=null;
    this.winner=null;
    this.finished=false;
    this.votes=[false,false];
    this.last=-1;
  }
  get x(){ return this.round%2; }
  get next(){ return (this.x+this.seq)%2; }
  apply(action,player) {
    if (action.round!==this.round || (player!==0 && player!==1)) return false;
    if (action.type==='again' && this.finished && !this.votes[player]) {
      this.votes[player]=true;
      if (this.votes.every(Boolean)) {
        this.round++;
        this.reset();
      }
      return true;
    }
    const i=action.cell;
    if (action.type!=='move' || this.finished || action.seq!==this.seq ||
        player!==this.next || !Number.isInteger(i) || i<0 || i>=9 || this.board[i]) return false;
    const mark=player===this.x?'x':'o';
    this.board[i]=mark;
    this.seq++;
    this.last=i;
    this.line=lines.find(line=>line.every(pos=>this.board[pos]===mark));
    if (this.line) {
      this.winner=player;
      this.wins[player]++;
    }
    this.finished=Boolean(this.line)||this.seq===9;
    return true;
  }
}

