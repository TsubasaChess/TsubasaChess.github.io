(function (g)
{
    
        "use strict";

    const EVAL=ChessEvaluationDictionary,
     MATE_SCORE=EVAL.terminal.mateScore;
    
    function evaluatePosition(pos)
    {
        
         const cfg=EVAL.position;
        
         let white=0,
        bishopPair=
        {
            w:0,
            b:0
        }
;
        
         for (let i=0;
        i<64;
        i++)
        {
            
              const p=pos.b[i];
            if (!p)continue;
            
              const f=i%8,
            r=i>>3,
            sign=p.s==="w"?1:-1;
            
              const center=7-(Math.abs(3.5-f)+Math.abs(3.5-r));
            
              let bonus=0;
            
              if (p.c === "p")
              {
                  const advance = p.s === "w" ? r : 7 - r;
                  bonus = advance * cfg.pawnAdvance + center * cfg.pawnCenter;
              }
            
              else if (p.c==="n")bonus=center*cfg.knightCenter;
            
              else if (p.c==="b")
            {
                bonus=center*cfg.bishopCenter;
                bishopPair[p.s]++;
            }
            
              else if (p.c==="r")
            {
                let open=true;
                for (let y=0;
                y<8;
                y++)
                {
                    const q=pos.b[y*8+f];
                    if (q&&q.c==="p")
                    {
                        open=false;
                        break;
                    }
                }
                if (open)bonus+=cfg.rookOpenFile;
            }
            
              else if (p.c==="q")bonus=center*cfg.queenCenter;
            
              else if (p.c==="k")
            {
                const remainingPieces = pos.b.filter(piece =>
                    piece
                    && piece.c !== "k"
                    && piece.c !== "p"
                ).length;
                const endgame = remainingPieces <= cfg.endgamePieceCountMax;
                bonus = endgame
                    ? center * cfg.kingEndgameCenter
                    : center * cfg.kingMiddlegameCenter;
            }
            
              white+=sign*(ChessCore.vals[p.c]+bonus);
            
        }
        
         if (bishopPair.w>=2)white+=cfg.bishopPair;
        if (bishopPair.b>=2)white-=cfg.bishopPair;
        
         if (pos.check(pos.turn))
         {
             white += pos.turn === "w"
                 ? -cfg.checkPenalty
                 : cfg.checkPenalty;
         }
        
         return pos.turn==="w"?white:-white;
        
    }
    
    function moveOrder(pos,
    m)
    {
        
         const cfg=EVAL.moveOrdering;
        
         const mover=pos.b[m.from],
        target=m.ep?
        {
            c:"p"
        }
        :pos.b[m.to];
        
         let v=0;
        if (target)
        {
            v += cfg.capturedPieceMultiplier * ChessCore.vals[target.c]
                - ChessCore.vals[mover.c];
        }
        
         if (m.promotion)v+=ChessCore.vals[m.promotion]+cfg.promotionBonus;
        
         if (m.castle)v+=cfg.castlingBonus;
        
         const f=m.to%8,
        r=m.to>>3;
        v+=(7-(Math.abs(3.5-f)+Math.abs(3.5-r)))*cfg.destinationCenterMultiplier;
        
         return v;
        
    }
    
    let searchNodes=0;
    
    async function search(pos,
    depth,
    alpha,
    beta,
    ply)
    {
        
         if (++searchNodes%160===0)await new Promise(resolve=>setTimeout(resolve,
        0));
        
         const moves=pos.moves();
        
         if (!moves.length)return pos.check(pos.turn)?-MATE_SCORE+ply:0;
        
         if (depth<=0)return evaluatePosition(pos);
        
         moves.sort((a,
        b)=>moveOrder(pos,
        b)-moveOrder(pos,
        a));
        
         let best=-Infinity;
        
         for (const m of moves)
        {
            
              const child=new ChessCore.Chess(pos.fen());
            child.make(m);
            
              const score=-await search(child,
            depth-1,
            -beta,
            -alpha,
            ply+1);
            
              if (score>best)best=score;
            
              if (score>alpha)alpha=score;
            
              if (alpha>=beta)break;
            
        }
        
         return best;
        
    }
    
    g.ChessEngine =
    {
        
            evaluatePosition,
        
            moveOrder,
        
            search,
        
            mateScore: MATE_SCORE,
        
            resetSearchNodes()
        {
            
                    searchNodes = 0;
            
        }
        
    }
;

}
)(window);
