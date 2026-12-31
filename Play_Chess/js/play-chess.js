(()=>
{
    const opponents=[["frieren",
    "Frieren",
    "♀",
    "🧝🏻‍♀️",
    "#b9d8f4"],
    ["bakugo",
    "Bakugo Katsuki",
    "♂",
    "💥",
    "#e5a04d"],
    ["tsubasa",
    "Tsubasa",
    "♂",
    "⚽",
    "#a8d7b1"],
    ["fern",
    "Fern",
    "♀",
    "🪄",
    "#cbb8e8"],
    ["capybara",
    "Captain Capybara",
    "♂",
    "🧢",
    "#f2d47b"],
    ["redpanda",
    "Red Panda",
    "♀",
    "🦊",
    "#f2b1ad"],
    ["panda",
    "Giant Panda",
    "♀",
    "🐼",
    "#b9dfd0"],
    ["gorilla",
    "Gorilla",
    "♂",
    "🦍",
    "#f3b18a"]];
    
    // Limity głębokości zachowują różnice siły postaci.
    const characterDepths=[18,14,10,8,5,4,2,1];
    const characterLevels=["Expert","Expert","Expert","Advanced","Intermediate","Intermediate","Beginner","Beginner"];
    const standardLevels=["Beginner","Intermediate","Advanced","Expert"];
    let standardLevel=3;
    let animeMode=false;

    function updateOpponent()
    {
        const o=opponents[opponentIndex];
        const a=$('opponentAvatar'),
        n=$('opponentName'),
        sub=$('opponentSub');
        if (a)
        {
            a.setAttribute('role',
            'img');
            a.setAttribute('aria-label',
            o[1]);
            if (opponentIndex===1)
            {
                a.innerHTML =
                    '<img class="opponent-portrait" '
                    + 'alt="Bakugo Katsuki" '
                    + 'src="../assets/bakugo-avatar.jpg">';
                a.style.backgroundImage='none';
            }
            else
            {
                const spriteIndex=opponentIndex>1?opponentIndex-1:opponentIndex;
                const col=spriteIndex%4,
                row=Math.floor(spriteIndex/4);
                a.textContent='';
                a.style.backgroundImage="url('../assets/opponents.webp')";
                a.style.backgroundSize='400% 200%';
                a.style.backgroundPosition=(col*100/3)+'% '+(row*100)+'%';
            }
        }
        if (n)n.textContent=o[1];
        if (sub)
        {
            sub.textContent=animeMode
                ? characterLevels[opponentIndex]
                : standardLevels[standardLevel];
        }
        updateClockDisplay();
    }
    
    const $=id=>document.getElementById(id),
    C=ChessCore.Chess;
    let openingBooks =
    {
        w:null,
        b:null
    };

    let openingBookPromises =
    {
        w:null,
        b:null
    };

    function loadOpeningBook(color)
    {
        if (openingBooks[color])
        {
            return Promise.resolve(openingBooks[color]);
        }

        if (!openingBookPromises[color])
        {
            const file=color==="w"
                ? "opening-book-white.json"
                : "opening-book-black.json";

            openingBookPromises[color]=fetch("../chess-library/"+file,
            {
                cache:"no-cache"
            })
                .then(response=>response.ok?response.json():null)
                .then(book=>
                {
                    openingBooks[color]=book;
                    return book;
                })
                .catch(() => null);
        }

        return openingBookPromises[color];
    }

    let g=new C(),
    hist=[],
    positionHistory=[],
    gameOver="",
    playerName="",
    selected=null,
    lastMove=null,
    flipped=false,
    busy=false,
    clocks=
    {
        w:910000,
        b:910000
    }
,
    clockLast=Date.now(),
    clockStopped=false,
    moveList=[],
    moveStartNumber=1,
    moveStartTurn="w",
    playerSide="w",
    opponentIndex=0;
    positionHistory = [g.fen()];

    function piecePath(p)
    {
        return "../Chess/pieces/cburnett/"+p.s+p.c.toUpperCase()+".svg";
    }
    function say(s,
    queue=false)
    {
        if (!$("sound").checked||!("speechSynthesis"in window))return;
        let u=new SpeechSynthesisUtterance(s);
        u.lang=$("lang").value==="pl"?"pl-PL":"en-US";
        let vs = speechSynthesis.getVoices().filter(voice =>
        {
            return voice.lang.toLowerCase().startsWith(u.lang.toLowerCase());
        });
        let female =
            /female|woman|zira|samantha|karen|susan|victoria|aria|jenny|eva|paulina|zofia|ewa|agnieszka|magda|ania|katarzyna/i;
        let male =
            /male|man|david|mark|guy|james|daniel|george|thomas|matthew/i;
        u.voice=vs.find(v=>(opponents[opponentIndex][2]==="♀"?female:male).test(v.name))||vs[0];
        if (opponentIndex===3)
        {
            u.pitch=1.2;
            u.rate=1.08;
        }
        else if (opponentIndex===0)
        {
            u.pitch=.88;
            u.rate=.92;
        }
        if (!queue)speechSynthesis.cancel();
        speechSynthesis.speak(u);
    }
    
    const characterLines=
    {
        frieren:
        {
            pl:["Dobrze. Zobaczmy, jak ta partia się potoczy.",
            "Szachy są ciekawe. Czasem jeden ruch zmienia wszystko.",
            "Nie musimy się spieszyć. Mamy dużo czasu.",
            "Ten ruch wygląda obiecująco. Chyba.",
            "Ciekawe. Nie spodziewałam się tego.",
            "Himmel pewnie uznałby ten ruch za efektowny."],
            en:["All right. Let's see how this game develops.",
            "Chess is interesting. One move can change everything.",
            "There is no need to hurry. We have time.",
            "That move looks promising. Probably.",
            "Interesting. I didn't expect that.",
            "Himmel would probably call that move impressive."]
        }
,
        fern:
        {
            pl:["Powodzenia! Proszę tylko nie lekceważyć moich ruchów.",
            "O, to było naprawdę dobre! Ale jeszcze nie koniec.",
            "Proszę uważać na przekątną. To może być ważne.",
            "Skupmy się. Każdy ruch ma znaczenie!",
            "Czy na pewno chce pan zostawić tę figurę bez obrony?",
            "Świetnie! Lubię partie, w których trzeba pomyśleć."],
            en:["Good luck! Just please don't underestimate my moves.",
            "Oh, that was really good! But we're not finished yet.",
            "Please watch the diagonal. It may become important.",
            "Let's focus. Every move matters!",
            "Are you sure you want to leave that piece undefended?",
            "Wonderful! I like games that make me think."]
        }
    }
;
    
    let computerMoveCount=0,
    lastSearchReport=null,
    dragState=null,
    suppressClickUntil=0;
    
    function speakCharacterLine()
    {
        if (opponentIndex!==0&&opponentIndex!==3)return;
        const lang=$("lang").value==="pl"?"pl":"en",
        pool=characterLines[opponentIndex===0?"frieren":"fern"][lang];
        say(pool[Math.floor(Math.random()*pool.length)],
        true);
    }
    
    function chessMoveSpeech(m,
    position)
    {
        const pl=$("lang").value==="pl",
        names=pl?
        {
            k:"Król",
            q:"Hetman",
            r:"Wieża",
            b:"Goniec",
            n:"Skoczek",
            p:"Pion"
        }
        :
        {
            k:"King",
            q:"Queen",
            r:"Rook",
            b:"Bishop",
            n:"Knight",
            p:"Pawn"
        }
;
        if (m.castle)
        {
            const longCastling = m.castle.toLowerCase().includes("q");

            if (pl)
            {
                return longCastling ? "Długa roszada" : "Krótka roszada";
            }

            return longCastling ? "Long castling" : "Short castling";
        }
        const piece=m.promotion||position.b[m.from]?.c,
        sq=String.fromCharCode(97+(m.to%8))+" "+(
        {
            1:pl?"jeden":"one",
            2:pl?"dwa":"two",
            3:pl?"trzy":"three",
            4:pl?"cztery":"four",
            5:pl?"pięć":"five",
            6:pl?"sześć":"six",
            7:pl?"siedem":"seven",
            8:pl?"osiem":"eight"
        }
        )[Math.floor(m.to/8)+1];
        return names[piece]+", "+sq;
    }
    function positionKey()
    {
        const fields = g.fen().split(" ");
        const ep = g.moves().some(move => move.ep) ? fields[3] : "-";
        return fields.slice(0, 3).join(" ") + " " + ep;
    }

    function isDeadPosition()
    {
        const pieces = g.b.filter(piece => piece && piece.c !== "k");

        if (pieces.length === 0)
        {
            return true;
        }

        if (pieces.length === 1)
        {
            return pieces[0].c === "b" || pieces[0].c === "n";
        }

        if (pieces.every(piece => piece.c === "b"))
        {
            const colors = g.b
                .map((piece, index) => piece && piece.c === "b"
                    ? (Math.floor(index / 8) + index % 8) % 2
                    : null)
                .filter(color => color !== null);

            return new Set(colors).size === 1;
        }

        return false;
    }

    function finishGame(message, result)
    {
        if (gameOver)
        {
            return;
        }

        gameOver = message;
        clockStopped = true;
        busy = true;
        selected = null;
        $("status").textContent = message;

        const shade = document.createElement("div");
        shade.className = "promotion-shade game-over-shade";

        const dialog = document.createElement("div");
        dialog.className = "promotion-dialog game-over-dialog";

        const heading = document.createElement("h2");
        heading.textContent = message;
        dialog.append(heading);

        const score = document.createElement("p");
        score.className = "game-result";
        score.textContent = "Result: " + result;
        dialog.append(score);

        const button = document.createElement("button");
        button.className = "primary";
        button.textContent = "OK";
        button.onclick = () =>
        {
            // Zamknięcie komunikatu nie resetuje zakończonej partii.
            shade.remove();
            draw();
        };
        dialog.append(button);

        shade.append(dialog);
        document.body.append(shade);
    }

    function checkGameEnd()
    {
        const moves = g.moves();
        const fields = g.fen().split(" ");
        const halfMoves = Number(fields[4] || 0);
        const currentKey = positionKey();
        const repetitions = positionHistory.filter(key => key === currentKey).length;

        if (moves.length === 0)
        {
            if (g.check())
            {
                const playerMated = g.turn === playerSide;
                const result = g.turn === "w" ? "0-1" : "1-0";
                finishGame(playerMated ? "You are checkmated." : "Checkmate! You win.", result);
            }
            else
            {
                finishGame("Draw by stalemate.", "½-½");
            }

            return true;
        }

        if (isDeadPosition())
        {
            finishGame("Draw by dead position.", "½-½");
            return true;
        }

        if (halfMoves >= 100)
        {
            finishGame("Draw by the 50-move rule.", "½-½");
            return true;
        }

        if (repetitions >= 3)
        {
            finishGame("Draw by threefold repetition.", "½-½");
            return true;
        }

        return false;
    }

    function draw()
    {
        let b=$("board");
        b.innerHTML="";
        let moves=g.moves();
        for (let n=0;
        n<64;
        n++)
        {
            let row=n>>3,
            col=n%8,
            i=flipped?row*8+(7-col):(7-row)*8+col,
            p=g.b[i],
            btn=document.createElement("button");
            btn.className="sq "+(((i%8+(i>>3))%2)?"light":"dark");
            if (lastMove&&(lastMove.from===i||lastMove.to===i))btn.classList.add("last-move");
            if (selected===i)btn.classList.add("sel");
            if (
                selected !== null
                && moves.some(move => move.from === selected && move.to === i)
            )
            {
                btn.classList.add(p ? "capture" : "target");
            }
            if (p)
            {
                let img=document.createElement("img");
                img.src=piecePath(p);
                img.alt=(p.s==="w"?"White ":"Black ")+p.c;
                img.draggable=false;
                btn.append(img);
            }
            btn.dataset.square=String(i);
            btn.onclick=()=>
            {
                if (Date.now()<suppressClickUntil)return;
                click(i);
            }
;
            b.append(btn);
        }
        if (gameOver)
        {
            $("status").textContent = gameOver;
        }
        else if (busy)
        {
            $("status").textContent = opponents[opponentIndex][1] + " is thinking…";
        }
        else if (g.turn === playerSide)
        {
            $("status").textContent = "Your move";
        }
        else
        {
            $("status").textContent = opponents[opponentIndex][1] + " to move…";
        }
        const moveRows=[];
        for (let i=0;
        i<moveList.length;
        i++)
        {
            const offset=i+(moveStartTurn==="b"?1:0),
            number=moveStartNumber+Math.floor(offset/2);
            if (
            offset % 2 === 1
            && moveRows.length
            && moveRows[moveRows.length - 1].startsWith(number + ". ")
        )
        {
            moveRows[moveRows.length - 1] += "   " + moveList[i];
        }
            else moveRows.push((offset%2===0?number+". ":number+"... ")+moveList[i]);
        }
        $("moves").textContent=moveRows.join("\n")||"Game started.";
        renderAlphaBeta();
        updateClockDisplay();

        if (!gameOver)
        {
            checkGameEnd();
        }
    }
    function renderAlphaBeta()
    {
        const panel=$("alphaBeta");
        if (!panel)return;

        panel.innerHTML="";
        const heading=document.createElement("strong");
        heading.textContent="Alpha-Beta";
        panel.append(heading);

        if (!lastSearchReport)
        {
            panel.append("Oczekiwanie na ruch komputera.");
            return;
        }

        const report=lastSearchReport;
        const rows=[
            "Źródło ruchu: "+report.source,
            "Głębokość: "+report.depth+" półruchów",
            "Czas całkowity: "+report.time+" ms",
            "Odwiedzone węzły: "+report.nodes,
            "Ocenione pozycje: "+report.evaluated,
            "Sprawdzone ruchy: "+report.visitedMoves,
            "Cięcia Alpha-Beta: "+report.cutoffs,
            "Pominięte ruchy: "+report.prunedMoves,
            "Ruch wybrany: "+report.move,
            "Ruchy w książce: "+report.bookChoices,
            "Ocena pozycji: "+(report.positionEvaluation||"—")+" (białe + / czarne −)"
        ];

        if (report.mateThreatAvoided)
        {
            rows.push("Ochrona króla: odrzucono ruchy pozwalające na mata w jednym.");
        }

        for (const row of rows)
        {
            const line=document.createElement("div");
            line.textContent=row;
            panel.append(line);
        }

        if (report.depthTimes?.length)
        {
            const subheading=document.createElement("strong");
            subheading.textContent="Czas poszczególnych głębokości";
            subheading.style.marginTop="10px";
            panel.append(subheading);

            for (const item of report.depthTimes)
            {
                const line=document.createElement("div");
                line.textContent="Głębokość "+item.depth+": "+item.time+" ms";
                panel.append(line);
            }
        }

        if (report.interrupted)
        {
            const line=document.createElement("div");
            line.textContent="Zatrzymano po limicie czasu; użyto ostatniego ukończonego wyniku.";
            panel.append(line);
        }
    }

    function click(i)
    {
        if (busy||g.turn!==playerSide)return;
        let p=g.b[i];
        if (selected!==null)
        {
            let opts=g.moves().filter(m=>m.from===selected&&m.to===i);
            if (opts.length)
            {
                if (opts.length>1)
                {
                    showPromotion(opts);
                    return;
                }
                playHumanMove(opts[0]);
                return;
            }
        }
        selected=p?.s===playerSide?i:null;
        draw();
    }
    function playHumanMove(m)
    {
        const mover=g.turn,
        san=g.san(m);
        hist.push(
        {
            fen:g.fen(),
            moves:[...moveList],
            clocks:
            {
                ...clocks
            }
,
            positions: [...positionHistory],
            lastMove:lastMove?
            {
                ...lastMove
            }
            :null
        }
        );
        if (!completeClockMove(mover))return;
        lastMove=
        {
            from:m.from,
            to:m.to
        }
;
        g.make(m);
        moveList.push(san);
        positionHistory.push(positionKey());
        selected=null;
        draw();
        if (g.turn!==playerSide&&g.moves().length)
        {
            busy=true;
            setTimeout(ai,
            350);
        }
    }
    
    function finishDrag(e,
    cancelled=false)
    {
        
         if (!dragState||e.pointerId!==dragState.pointerId)return;
        
         const d=dragState;
        dragState=null;
        
         if (d.ghost)d.ghost.remove();
        
         if (d.source)d.source.classList.remove("drag-source");
        
         if (!d.dragging)return;
        
         if (cancelled)
        {
            selected=null;
            draw();
            return;
        }
        
         suppressClickUntil=Date.now()+350;
        
         const target=document.elementFromPoint(e.clientX,
        e.clientY)?.closest(".sq");
        
         const to=target?Number(target.dataset.square):NaN;
        
         const opts=Number.isInteger(to)?g.moves().filter(m=>m.from===d.from&&m.to===to):[];
        
         if (opts.length>1)showPromotion(opts);
        
         else if (opts.length===1)playHumanMove(opts[0]);
        
         else
        {
            selected=null;
            draw();
        }
        
    }
    
    $("board").addEventListener("pointerdown",
    e=>
    {
        
         if (e.button!==0||busy||g.turn!==playerSide)return;
        
         const sq=e.target.closest(".sq");
        if (!sq)return;
        
         const from=Number(sq.dataset.square),
        p=g.b[from];
        
         if (!p||p.s!==playerSide)return;
        
         const img=sq.querySelector("img");
        if (!img)return;
        
         dragState=
        {
            pointerId:e.pointerId,
            from,
            startX:e.clientX,
            startY:e.clientY,
            dragging:false,
            source:sq,
            image:img,
            ghost:null,
            width:img.getBoundingClientRect().width,
            height:img.getBoundingClientRect().height
        }
;
        
    }
    );
    
    document.addEventListener("pointermove",
    e=>
    {
        
         if (!dragState||e.pointerId!==dragState.pointerId)return;
        
         const d=dragState;
        
         if (!d.dragging&&Math.hypot(e.clientX-d.startX,
        e.clientY-d.startY)<7)return;
        
         d.dragging=true;
        selected=d.from;
        
         if (!d.ghost)
        {
            
              d.ghost=d.image.cloneNode(true);
            d.ghost.className="piece-drag-ghost";
            
                d.ghost.style.cssText =
                    "position:fixed;"
                    + "z-index:10000;"
                    + "pointer-events:none;"
                    + "user-select:none;"
                    + "width:" + d.width + "px;"
                    + "height:" + d.height + "px;"
                    + "object-fit:contain;";
            
              document.body.append(d.ghost);
            d.source.classList.add("drag-source");
            
        }
        
         d.ghost.style.left=(e.clientX-d.width/2)+"px";
        
         d.ghost.style.top=(e.clientY-d.height/2)+"px";
        
    }
    );
    
    document.addEventListener("pointerup",
    e=>finishDrag(e));
    
    document.addEventListener("pointercancel",
    e=>finishDrag(e,
    true));
    
    function showPromotion(opts)
    {
        
         const shade=document.createElement("div");
        shade.className="promotion-shade";
        
         const dialog=document.createElement("div");
        dialog.className="promotion-dialog";
        
         const h=document.createElement("h2");
        h.textContent="Choose promotion";
        dialog.append(h);
        
         const row=document.createElement("div");
        row.className="promotion-choices";
        
         for (const type of ["q",
        "r",
        "b",
        "n"])
        {
            const m=opts.find(x=>x.promotion===type);
            if (!m)continue;
            const b=document.createElement("button");
            b.className="promotion-choice";
            const img=document.createElement("img");
            img.src="../Chess/pieces/cburnett/w"+type.toUpperCase()+".svg";
            img.alt=type;
            b.append(img);
            const label=document.createElement("span");
            label.textContent=(
            {
                q:"Queen",
                r:"Rook",
                b:"Bishop",
                n:"Knight"
            }
            )[type];
            b.append(label);
            b.onclick=()=>
            {
                shade.remove();
                playHumanMove(m)
            }
;
            row.append(b);
        }
        
         dialog.append(row);
        shade.append(dialog);
        document.body.append(shade);
        
    }
    
    function moveUci(move)
    {
        return ChessCore.alg(move.from)
            + ChessCore.alg(move.to)
            + (move.promotion || "");
    }

    function chooseWeighted(choices)
    {
        const total=choices.reduce((sum,entry)=>sum+entry.count,0);
        let pick=Math.random()*total;
        return choices.find(entry=>(pick-=entry.count)<=0)||choices[0];
    }

    // Sprawdza, czy po danym ruchu przeciwnik ma natychmiastowego mata.
    function allowsMateInOne(position)
    {
        const replies=position.moves();

        for (const reply of replies)
        {
            const afterReply=position.clone();
            afterReply.make(reply);

            if (!afterReply.check(afterReply.turn))
            {
                continue;
            }

            if (afterReply.moves().length===0)
            {
                return true;
            }
        }

        return false;
    }

    // Odrzuca ruchy, które pozwalają przeciwnikowi zamatować w jednym ruchu.
    function filterMovesAgainstMate(moves)
    {
        const safe=[];

        for (const move of moves)
        {
            const child=g.clone();
            child.make(move);

            if (!allowsMateInOne(child))
            {
                safe.push(move);
            }
        }

        return safe.length ? safe : moves;
    }

    async function searchBestMove(moves,maxDepth,timeLimit=9000,exactRootScores=false)
    {
        const started=Date.now();
        const deadline=started+timeLimit;

        // Przy jednym legalnym ruchu nie ma czego porównywać ani przeszukiwać.
        if (moves.length===1)
        {
            const child=g.clone();
            child.make(moves[0]);
            const forcedMoveScore=-ChessEngine.evaluatePosition(child);

            return {
                chosen:moves[0],
                score:forcedMoveScore,
                scores:
                {
                    [moveUci(moves[0])]:forcedMoveScore
                },
                stats:
                {
                    nodes:0,
                    evaluated:1,
                    generatedMoves:0,
                    visitedMoves:0,
                    cutoffs:0,
                    maxPly:0,
                    prunedMoves:0
                },
                depth:0,
                time:Date.now()-started,
                depthTimes:[],
                interrupted:false
            };
        }

        let completed=null;
        const depthTimes=[];
        let interrupted=false;
        let preferredMove=null;

        for (let depth=1;depth<=maxDepth;depth++)
        {
            if (clockStopped||Date.now()>=deadline)
            {
                interrupted=true;
                break;
            }

            ChessEngine.resetSearchNodes();
            let chosen=moves[0];
            let best=-Infinity;
            let alpha=-Infinity;
            let rootVisited=0;
            const scores={};
            let iterationComplete=true;
            const iterationStarted=Date.now();
            const ordered=[...moves].sort((a,b)=>
            {
                const aUci=moveUci(a);
                const bUci=moveUci(b);

                if (preferredMove)
                {
                    if (aUci===preferredMove)return -1;
                    if (bUci===preferredMove)return 1;
                }

                return ChessEngine.moveOrder(g,b)-ChessEngine.moveOrder(g,a);
            });

            try
            {
                for (const move of ordered)
                {
                    if (clockStopped||Date.now()>=deadline)
                    {
                        iterationComplete=false;
                        break;
                    }

                    const child=g.clone();
                    child.make(move);
                    const windowBeta=exactRootScores?Infinity:-alpha;
                    const score=-await ChessEngine.search(
                        child,
                        depth-1,
                        -Infinity,
                        windowBeta,
                        1,
                        deadline
                    );

                    rootVisited++;
                    scores[moveUci(move)]=score;

                    if (score>best)
                    {
                        best=score;
                        chosen=move;
                    }

                    if (score>alpha)alpha=score;
                    if (best>=ChessEngine.mateScore-2)break;
                }
            }
            catch (error)
            {
                if (error!==ChessEngine.searchTimeout)throw error;
                iterationComplete=false;
            }

            const foundForcedMate=best>=ChessEngine.mateScore-2;
            if (!iterationComplete||(!foundForcedMate&&rootVisited!==ordered.length))
            {
                interrupted=true;
                break;
            }

            const stats=ChessEngine.getSearchStats();
            stats.visitedMoves+=rootVisited;
            stats.generatedMoves+=moves.length;
            depthTimes.push({depth,time:Date.now()-iterationStarted});

            completed={
                chosen,
                score:best,
                scores,
                stats,
                depth,
                time:Date.now()-started
            };

            preferredMove=moveUci(chosen);

            if (foundForcedMate)break;
        }

        if (!completed)
        {
            completed={
                chosen:moves[0],
                score:-Infinity,
                scores:{},
                stats:
                {
                    nodes:0,
                    evaluated:0,
                    generatedMoves:0,
                    visitedMoves:0,
                    cutoffs:0,
                    maxPly:0,
                    prunedMoves:0
                },
                depth:0,
                time:Date.now()-started
            };
        }

        return {
            ...completed,
            time:Date.now()-started,
            depthTimes,
            interrupted
        };
    }

    async function ai()
    {
        
         if (clockStopped)return;
        
         await loadOpeningBook(g.turn);

         const thinkStarted=Date.now();
         const ms=g.moves();

         if (!ms.length)
        {
            busy=false;
            draw();
            return;
        }

         // Najpierw zabezpieczamy króla przed matem w jednym ruchu.
         // Przy wymuszonym ruchu filtr nie ma alternatyw do odrzucenia.
         const candidateMoves=ms.length===1?ms:filterMovesAgainstMate(ms);
         const mateThreatDetected=candidateMoves.length<ms.length;

         const openingBook=openingBooks[g.turn];
         const key=g.fen().split(" ").slice(0,2).join(" ");
         const bookChoices=(openingBook?.positions?.[key]||[])
            .filter(entry=>candidateMoves.some(move=>moveUci(move)===entry.uci));
         const trustedChoices=bookChoices.filter(entry=>entry.count>=2);
         let chosen=null;
         let report=null;
         const depth=animeMode
            ? characterDepths[opponentIndex]
            : [1,2,3,18][standardLevel];

         if (trustedChoices.length)
        {
            const entry=chooseWeighted(trustedChoices);
            chosen=ms.find(move=>moveUci(move)===entry.uci)||null;
            report={
                source:"Książka debiutowa (ruch zagrany co najmniej 2 razy)",
                depth:0,time:0,nodes:0,evaluated:0,
                visitedMoves:0,cutoffs:0,prunedMoves:0,
                move:entry.uci,bookChoices:trustedChoices.length
            };
        }
         else if (bookChoices.length)
        {
            const search=await searchBestMove(candidateMoves,depth,9000,bookChoices.length>0);
            if (clockStopped)return;

            const acceptable=bookChoices.filter(entry=>
            {
                const move=ms.find(candidate=>moveUci(candidate)===entry.uci);
                if (!move)return false;
                const moveScore=search.scores[entry.uci];
                return Number.isFinite(moveScore)
                    && search.score-moveScore<=100;
            });

            if (acceptable.length)
            {
                const entry=chooseWeighted(acceptable);
                chosen=ms.find(move=>moveUci(move)===entry.uci)||null;
                report={
                    source:"Książka debiutowa (strata oceny do 100 cp)",
                    depth:search.depth,time:search.time,depthTimes:search.depthTimes,interrupted:search.interrupted,nodes:search.stats.nodes,
                    evaluated:search.stats.evaluated,
                    visitedMoves:search.stats.visitedMoves,
                    cutoffs:search.stats.cutoffs,
                    prunedMoves:search.stats.prunedMoves,
                    move:entry.uci,bookChoices:acceptable.length
                };
            }
            else
            {
                chosen=search.chosen;
                report={
                    source:"Silnik Alpha-Beta (ruch z książki gorszy o ponad 100 cp)",
                    depth:search.depth,time:search.time,depthTimes:search.depthTimes,interrupted:search.interrupted,nodes:search.stats.nodes,
                    evaluated:search.stats.evaluated,
                    visitedMoves:search.stats.visitedMoves,
                    cutoffs:search.stats.cutoffs,
                    prunedMoves:search.stats.prunedMoves,
                    move:moveUci(chosen),bookChoices:bookChoices.length
                };
            }
        }
         else
        {
            const search=await searchBestMove(candidateMoves,depth);
            if (clockStopped)return;
            chosen=search.chosen;
            report={
                source:"Silnik Alpha-Beta",
                depth:search.depth,time:search.time,depthTimes:search.depthTimes,interrupted:search.interrupted,nodes:search.stats.nodes,
                evaluated:search.stats.evaluated,
                visitedMoves:search.stats.visitedMoves,
                cutoffs:search.stats.cutoffs,
                prunedMoves:search.stats.prunedMoves,
                move:moveUci(chosen),bookChoices:0
            };
        }

         if (!chosen)chosen=ms[0];
         if (!report)
        {
            report={
                source:"Ruch awaryjny",depth:0,time:0,nodes:0,evaluated:0,
                visitedMoves:0,cutoffs:0,prunedMoves:0,
                move:moveUci(chosen),bookChoices:0
            };
        }
         if (ms.length===1)
        {
            report.source="Ruch wymuszony — jedyny legalny";
        }

         if (mateThreatDetected)
        {
            report.mateThreatAvoided=true;
        }

         if (report.time===0)
        {
            report.time=Date.now()-thinkStarted;
        }
         lastSearchReport=report;

         if (clockStopped)return;
        
         if (opponentIndex===1)
        {
            const wait=3000-(Date.now()-thinkStarted);
            if (wait>0)await new Promise(resolve=>setTimeout(resolve,
            wait));
        }
        
         if (clockStopped)return;
        
         const before=new C(g.fen());
        const san=g.san(chosen),
        mover=g.turn;
        
         hist.push(
        {
            fen:g.fen(),
            moves:[...moveList],
            clocks:
            {
                ...clocks
            }
,
            positions: [...positionHistory],
            lastMove:lastMove?
            {
                ...lastMove
            }
            :null
        }
        );
        
         if (!completeClockMove(mover))
        {
            busy=false;
            draw();
            return;
        }
        
         lastMove=
        {
            from:chosen.from,
            to:chosen.to
        }
;
        g.make(chosen);
        moveList.push(san);
        positionHistory.push(positionKey());

        // Ocena końcowej pozycji zawsze z perspektywy białych.
        const rawEvaluation=ChessEngine.evaluatePosition(g);
        const whiteEvaluation=g.turn==="w"
            ? rawEvaluation
            : -rawEvaluation;
        const evaluationText=(whiteEvaluation>=0?"+":"")
            +(whiteEvaluation/100).toFixed(2);
        lastSearchReport.positionEvaluation=evaluationText;

        busy=false;
        draw();
        
         say(chessMoveSpeech(chosen,
        before));
        computerMoveCount++;
        if (computerMoveCount%4===0&&[0,
        3].includes(opponentIndex))setTimeout(speakCharacterLine,
        1800);
        
    }
    $("new").onclick=()=>
    {
        document.querySelectorAll(".game-over-shade").forEach(dialog => dialog.remove());
        g=new C();
        hist=[];
        positionHistory=[g.fen()];
        gameOver="";
        moveList=[];
        lastMove=null;
        moveStartNumber=1;
        moveStartTurn="w";
        selected=null;
        busy=false;
        computerMoveCount=0;
        lastSearchReport=null;
        clocks=
        {
            w:910000,
            b:910000
        }
;
        clockLast=Date.now();
        clockStopped=false;
        draw();
        if ([0,
        3].includes(opponentIndex))setTimeout(speakCharacterLine,
        900);
        if (g.turn!==playerSide)
        {
            busy=true;
            setTimeout(ai,
            350);
        }
    }
;
    $("undo").onclick=()=>
    {
        if (busy || gameOver)return;
        if (hist.length>=2)
        {
            let target=hist[hist.length-2];
            hist.splice(-2);
            g.load(target.fen);
            moveList=target.moves;
            lastMove=target.lastMove?
            {
                ...target.lastMove
            }
            :null;
            clocks=target.clocks?
            {
                ...target.clocks
            }
            :
            {
                w:910000,
                b:910000
            };
            positionHistory=target.positions
                ? [...target.positions]
                : [g.fen()];
            gameOver="";
        }
        else if (hist.length)
        {
            let target=hist.pop();
            g.load(target.fen);
            moveList=target.moves;
            lastMove=target.lastMove?
            {
                ...target.lastMove
            }
            :null;
            clocks=target.clocks?
            {
                ...target.clocks
            }
            :
            {
                w:910000,
                b:910000
            };
            positionHistory=target.positions
                ? [...target.positions]
                : [g.fen()];
            gameOver="";
        }
        clockLast=Date.now();
        clockStopped=false;
        selected=null;
        draw();
    }
;
    function configureOpponentOptions()
    {
        const select=$("opponent");
        select.innerHTML="";

        if (animeMode)
        {
            opponents.forEach((opponent,index)=>
            {
                const option=document.createElement("option");
                option.value=String(index);
                option.textContent=opponent[1];
                select.append(option);
            });
            select.value=String(opponentIndex);
        }
        else
        {
            standardLevels.forEach((level,index)=>
            {
                const option=document.createElement("option");
                option.value=String(index);
                option.textContent=level;
                select.append(option);
            });
            select.value=String(standardLevel);
            opponentIndex=2;
        }
    }

    function applyPlayerName()
    {
        playerName=$("playerName").value.trim();
        animeMode=/anime/i.test(playerName);
        opponentIndex=2;
        configureOpponentOptions();
        updateOpponent();
        $("new").click();
    }

    $("confirmPlayerName").onclick=applyPlayerName;
    $("playerName").addEventListener("keydown",event=>
    {
        if (event.key==="Enter")
        {
            applyPlayerName();
        }
    });

    $("opponent").onchange=()=>
    {
        if (animeMode)
        {
            opponentIndex=+$("opponent").value;
        }
        else
        {
            standardLevel=+$("opponent").value;
            opponentIndex=2;
        }
        updateOpponent();
        $("new").click();
    };

    $("opponentRow").hidden=false;
    $("opponent").disabled=false;
    configureOpponentOptions();
    opponentIndex=2;

    $("playerSide").onchange=()=>
    {
        playerSide=$("playerSide").value;
        flipped=playerSide==="b";
        $("new").click();
    }
;
    updateOpponent();
    renderAlphaBeta();
    draw();
    if ([0,
    3].includes(opponentIndex))setTimeout(speakCharacterLine,
    1200);
    $("lang").onchange=()=>ChessUI.setLanguageFlag($("lang").value,
    $("langFlag"));
    if (playerSide==="b")
    {
        busy=true;
        setTimeout(ai,
        350);
    }
    
    function formatClock(ms)
    {
        ms=Math.max(0,
        ms);
        const total=Math.ceil(ms/1000),
        m=Math.floor(total/60),
        sec=total%60;
        return String(m).padStart(2,
        "0")+":"+String(sec).padStart(2,
        "0")+(total<10?"."+String(Math.floor(ms%1000/100)):"");
    }
    
    function updateClockDisplay()
    {
        const pc=$("playerClock"),
        oc=$("opponentClock");
        if (pc)pc.textContent=formatClock(clocks[playerSide]);
        if (oc)oc.textContent=formatClock(clocks[playerSide==="w"?"b":"w"]);
    }
    
    function completeClockMove(side)
    {
        const now=Date.now();
        clocks[side]=Math.max(0,
        clocks[side]-(now-clockLast));
        if (clocks[side]<=0)
        {
            clockStopped=true;
            busy=true;
            updateClockDisplay();
            const playerLost = side === playerSide;
            const result = isDeadPosition()
                ? "½-½"
                : side === "w" ? "0-1" : "1-0";

            finishGame(
                isDeadPosition()
                    ? "Draw on time — opponent cannot checkmate."
                    : playerLost ? "You lose on time." : "Your opponent loses on time.",
                result
            );
            return false;
        }
        clocks[side]+=10000;
        clockLast=now;
        updateClockDisplay();
        return true;
    }
    
    setInterval(()=>
    {
        if (clockStopped)return;
        const now=Date.now(),
        side=g.turn,
        elapsed=now-clockLast;
        clockLast=now;
        if (elapsed<=0)return;
        clocks[side]=Math.max(0,
        clocks[side]-elapsed);
        updateClockDisplay();
        if (clocks[side]<=0)
        {
            clockStopped=true;
            busy=true;
            const result = isDeadPosition()
                ? "½-½"
                : side === "w" ? "0-1" : "1-0";

            finishGame(
                isDeadPosition()
                    ? "Draw on time — opponent cannot checkmate."
                    : side === playerSide ? "You lose on time." : "Your opponent loses on time.",
                result
            );
        }
    }
,
    100);
    
}
)();
