(function(){
  'use strict';
  const root = document;
  function ready(){
    const dialog=root.getElementById('photo-dialog');
    const original=root.getElementById('photo-dialog-image');
    if(!dialog||!original||dialog.dataset.puzzleInstalled) return;
    dialog.dataset.puzzleInstalled='true';
    const css=`
      .photo-dialog{width:fit-content;min-width:min(340px,92vw);box-sizing:border-box;text-align:center}
      .photo-dialog #photo-dialog-image{display:block;max-height:67dvh;max-width:min(84vw,650px);border-radius:7px;object-fit:contain;margin:0 auto}
      .photo-dialog.puzzle-mode #photo-dialog-image{display:none}
      .photo-dialog .photo-puzzle-actions{display:flex;gap:9px;align-items:center;justify-content:center;flex-wrap:wrap;margin:14px 8px 4px}
      .photo-dialog .photo-puzzle-action{display:inline-flex;justify-content:center;align-items:center;gap:7px;border:1px solid #a98587;border-radius:10px;background:#ad6f82;color:#fff4e4;padding:11px 17px;min-height:40px;font:700 12px/1.2 system-ui,sans-serif;cursor:pointer}
      .photo-dialog .photo-puzzle-action.secondary{background:#343c50;border-color:#6d7285}
      .photo-dialog .photo-puzzle-action:hover{filter:brightness(1.13)}
      .photo-dialog .photo-puzzle-action:focus-visible{outline:3px solid #f5d38a;outline-offset:3px}
      .photo-dialog .photo-puzzle-select{background:#303748;border:1px solid #6e748a;border-radius:9px;color:#fff3df;padding:10px;font:600 12px system-ui,sans-serif;min-height:40px}
      .photo-dialog .photo-puzzle-play{display:none;flex-direction:column;align-items:center;gap:10px;padding:8px 0 2px}
      .photo-dialog.puzzle-mode .photo-puzzle-play{display:flex}
      .photo-dialog.puzzle-mode #photo-puzzle-start{display:none}
      .photo-dialog .photo-puzzle-status{font:700 12px/1.5 system-ui,sans-serif;color:#f3dcc2;min-height:18px;margin:0}
      .photo-dialog .photo-puzzle-board{display:grid;gap:3px;padding:4px;border:2px solid #9d8089;border-radius:10px;background:#121a2a;max-width:85vw;touch-action:manipulation;user-select:none;-webkit-user-select:none;overflow:hidden}
      .photo-dialog .photo-puzzle-piece{display:block;min-width:0;min-height:0;padding:0;margin:0;appearance:none;border:2px solid #1b2332;border-radius:4px;background-repeat:no-repeat;cursor:pointer;transition:filter .12s,box-shadow .12s;image-rendering:auto}
      .photo-dialog .photo-puzzle-piece.can-move{border-color:#e4c492;box-shadow:inset 0 0 0 2px #f5d5a156}
      .photo-dialog .photo-puzzle-piece.can-move:hover{filter:brightness(1.15)}
      .photo-dialog .photo-puzzle-piece:focus-visible{outline:3px solid #f3d58c;outline-offset:-3px}
      .photo-dialog .photo-puzzle-hole{background:repeating-linear-gradient(45deg,#293249,#293249 9px,#333c52 9px,#333c52 18px);border:2px dashed #77738a;border-radius:5px}
      .photo-dialog .photo-puzzle-footnote{color:#bdb5be;font:11px/1.5 system-ui,sans-serif;margin:0}
      .photo-dialog .photo-puzzle-finished{color:#f4d28f;font-weight:800}
      @media(max-width:430px){.photo-dialog{max-width:94vw!important;padding:11px!important}.photo-dialog .photo-puzzle-actions{gap:6px}.photo-dialog .photo-puzzle-action{font-size:11px;padding:10px 12px}}
      @media(prefers-reduced-motion:reduce){.photo-dialog .photo-puzzle-piece{transition:none}}
    `;
    const style=root.createElement('style');style.id='photo-puzzle-styles';style.textContent=css;root.head.appendChild(style);
    const actions=root.createElement('div');actions.className='photo-puzzle-actions';
    const start=root.createElement('button');start.id='photo-puzzle-start';start.className='photo-puzzle-action';start.type='button';start.textContent='🧩 Hacer puzzle';
    const select=root.createElement('select');select.id='photo-puzzle-difficulty';select.className='photo-puzzle-select';select.setAttribute('aria-label','Dificultad del puzzle');
    select.innerHTML='<option value="3">3 × 3 · Fácil</option><option value="4">4 × 4 · Difícil</option>';
    const restart=root.createElement('button');restart.id='photo-puzzle-restart';restart.className='photo-puzzle-action secondary';restart.type='button';restart.textContent='Mezclar de nuevo';restart.hidden=true;
    const back=root.createElement('button');back.id='photo-puzzle-see-photo';back.className='photo-puzzle-action secondary';back.type='button';back.textContent='Ver foto';back.hidden=true;
    actions.append(start,select,restart,back);
    const play=root.createElement('div');play.className='photo-puzzle-play';play.id='photo-puzzle-play';
    const status=root.createElement('p');status.id='photo-puzzle-status';status.className='photo-puzzle-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    const board=root.createElement('div');board.id='photo-puzzle-board';board.className='photo-puzzle-board';board.setAttribute('role','group');board.setAttribute('aria-label','Puzzle de la foto');
    const hint=root.createElement('p');hint.className='photo-puzzle-footnote';hint.textContent='Tocá una pieza que esté al lado del huequito para moverla.';
    play.append(status,board,hint);
    dialog.append(actions,play);
    let tiles=[],n=3,moves=0,complete=false,lastTrigger=null;
    const isNeighbor=(a,b)=>Math.abs(Math.floor(a/n)-Math.floor(b/n))+Math.abs(a%n-b%n)===1;
    const isSolved=()=>tiles.every((t,i)=>t===(i===tiles.length-1?-1:i));
    function configureBoardSize(){
      if(!dialog.classList.contains('puzzle-mode'))return;
      const ratio=original.naturalWidth&&original.naturalHeight?original.naturalWidth/original.naturalHeight:0.84;
      const limitW=Math.min(550,innerWidth-80);
      const limitH=Math.min(620,innerHeight*.58);
      const width=Math.max(165,Math.floor(Math.min(limitW,limitH*ratio)));
      board.style.width=width+'px';board.style.height=Math.floor(width/ratio)+'px';
    }
    function render(){
      board.style.gridTemplateColumns='repeat('+n+',minmax(0,1fr))';
      board.style.gridTemplateRows='repeat('+n+',minmax(0,1fr))';
      const fragment=root.createDocumentFragment();
      const hole=tiles.indexOf(-1);
      const src=JSON.stringify(original.src);
      tiles.forEach((tile,index)=>{
        if(tile===-1){
          if(complete){const finalTile=root.createElement('div');finalTile.className='photo-puzzle-piece';finalTile.style.backgroundImage='url('+src+')';finalTile.style.backgroundSize=(n*100)+'% '+(n*100)+'%';finalTile.style.backgroundPosition='100% 100%';fragment.append(finalTile);}else{const empty=root.createElement('div');empty.className='photo-puzzle-hole';empty.setAttribute('aria-label','Hueco vacío');fragment.append(empty);}return;
        }
        const p=root.createElement('button');p.type='button';p.className='photo-puzzle-piece';p.setAttribute('aria-label','Mover pieza '+(tile+1));
        p.style.backgroundImage='url('+src+')';
        p.style.backgroundSize=(n*100)+'% '+(n*100)+'%';
        p.style.backgroundPosition=((tile%n)/(n-1)*100)+'% '+(Math.floor(tile/n)/(n-1)*100)+'%';
        if(isNeighbor(index,hole))p.classList.add('can-move');
        p.addEventListener('click',()=>move(index));
        fragment.append(p);
      });
      board.replaceChildren(fragment);
      status.textContent=complete?'¡La completaste! ♡':('Movimientos: '+moves+' · '+n+' × '+n);
      status.classList.toggle('photo-puzzle-finished',complete);
    }
    function move(index){
      if(complete)return;
      const hole=tiles.indexOf(-1);
      if(!isNeighbor(index,hole))return;
      [tiles[hole],tiles[index]]=[tiles[index],tiles[hole]];
      moves+=1;
      if(isSolved()) complete=true;
      render();
      if(complete){
        board.style.outline='3px solid #e6c88e';
        hint.textContent='¡Bien ahí! Reconstruiste nuestro recuerdo ♡';
      }
    }
    function shuffle(){
      n=Number(select.value)||3;moves=0;complete=false;
      tiles=Array.from({length:n*n},(_,i)=>i===n*n-1?-1:i);
      let previous=-1;
      for(let i=0;i<n*n*6;i++){
        const hole=tiles.indexOf(-1);
        let candidates=tiles.map((_,j)=>j).filter(j=>isNeighbor(j,hole)&&j!==previous);
        if(!candidates.length)candidates=tiles.map((_,j)=>j).filter(j=>isNeighbor(j,hole));
        const next=candidates[Math.floor(Math.random()*candidates.length)];
        [tiles[hole],tiles[next]]=[tiles[next],tiles[hole]];
        previous=hole;
      }
      if(isSolved()) [tiles[tiles.length-1],tiles[tiles.length-2]]=[tiles[tiles.length-2],tiles[tiles.length-1]];
      board.style.outline='none';
      hint.textContent='Tocá una pieza que esté al lado del huequito para moverla.';
      configureBoardSize();render();
    }
    function showPhoto(){
      dialog.classList.remove('puzzle-mode');
      restart.hidden=true;back.hidden=true;select.hidden=false;
      board.replaceChildren();complete=false;
      original.hidden=false;
    }
    function showPuzzle(){
      dialog.classList.add('puzzle-mode');
      restart.hidden=false;back.hidden=false;select.hidden=true;
      original.hidden=true;
      shuffle();
    }
    start.addEventListener('click',showPuzzle);
    restart.addEventListener('click',shuffle);
    back.addEventListener('click',showPhoto);
    select.addEventListener('change',()=>{if(dialog.classList.contains('puzzle-mode'))shuffle();});
    root.addEventListener('click',event=>{
      const card=event.target.closest?.('.memory-card[data-memory-src]');
      const close=event.target.closest?.('#photo-dialog-close');
      if(card){
        event.preventDefault();
        event.stopImmediatePropagation();
        lastTrigger=card;
        if(dialog.open)dialog.close();
        showPhoto();
        original.src=card.dataset.memorySrc;
        original.alt=card.querySelector('img')?.alt||'Un recuerdo nuestro';
        dialog.showModal();
      }else if(close && dialog.open){
        event.preventDefault();
        event.stopImmediatePropagation();
        dialog.close();
      }
    },true);
    dialog.addEventListener('close',()=>{
      showPhoto();
      if(lastTrigger?.isConnected)lastTrigger.focus({preventScroll:true});
    });
    window.addEventListener('resize',configureBoardSize);
    original.addEventListener('load',configureBoardSize);
    document.addEventListener('keydown',event=>{
      if(!dialog.open||!dialog.classList.contains('puzzle-mode')||complete)return;
      const offsets={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]};
      const delta=offsets[event.key];
      if(!delta)return;
      event.preventDefault();
      const hole=tiles.indexOf(-1);const row=Math.floor(hole/n)+delta[0],col=hole%n+delta[1];
      if(row>=0&&row<n&&col>=0&&col<n)move(row*n+col);
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);
  else ready();
})();
