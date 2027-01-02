(function (g)
{
    "use strict";

    const EVAL = ChessEvaluationDictionary;
    const MATE_SCORE = EVAL.terminal.mateScore;

    // Evaluate the current position from the side-to-move perspective.
    function evaluatePosition(pos)
    {
        const cfg = EVAL.position;

        let white = 0;
        let bishopPair =
        {
            w: 0,
            b: 0
        };

        let remainingPieces = 0;

        for (let i = 0; i < 64; i++)
        {
            const piece = pos.b[i];

            if (piece && piece.c !== "k" && piece.c !== "p")
            {
                remainingPieces++;
            }
        }

        const endgame = remainingPieces <= cfg.endgamePieceCountMax;

        for (let i = 0; i < 64; i++)
        {
            const p = pos.b[i];

            if (!p)
            {
                continue;
            }

            const f = i % 8;
            const r = i >> 3;
            const sign = p.s === "w" ? 1 : -1;
            const center = 7 - (Math.abs(3.5 - f) + Math.abs(3.5 - r));

            let bonus = 0;

            if (p.c === "p")
            {
                const advance = p.s === "w" ? r : 7 - r;
                bonus = advance * cfg.pawnAdvance + center * cfg.pawnCenter;
            }
            else if (p.c === "n")
            {
                bonus = center * cfg.knightCenter;
            }
            else if (p.c === "b")
            {
                bonus = center * cfg.bishopCenter;
                bishopPair[p.s]++;
            }
            else if (p.c === "r")
            {
                let open = true;

                for (let y = 0; y < 8; y++)
                {
                    const q = pos.b[y * 8 + f];

                    if (q && q.c === "p")
                    {
                        open = false;
                        break;
                    }
                }

                if (open)
                {
                    bonus += cfg.rookOpenFile;
                }
            }
            else if (p.c === "q")
            {
                bonus = center * cfg.queenCenter;
            }
            else if (p.c === "k")
            {
                bonus = endgame
                    ? center * cfg.kingEndgameCenter
                    : center * cfg.kingMiddlegameCenter;
            }

            white += sign * (ChessCore.vals[p.c] + bonus);
        }

        if (bishopPair.w >= 2)
        {
            white += cfg.bishopPair;
        }

        if (bishopPair.b >= 2)
        {
            white -= cfg.bishopPair;
        }

        if (pos.check(pos.turn))
        {
            white += pos.turn === "w"
                ? -cfg.checkPenalty
                : cfg.checkPenalty;
        }

        return pos.turn === "w" ? white : -white;
    }

    // Assign a move-ordering score to help Alpha-Beta search strong moves first.
    function moveOrder(pos, m)
    {
        const cfg = EVAL.moveOrdering;
        const mover = pos.b[m.from];

        const target = m.ep
            ? { c: "p" }
            : pos.b[m.to];

        let value = 0;

        if (target)
        {
            value += cfg.capturedPieceMultiplier * ChessCore.vals[target.c]
                - ChessCore.vals[mover.c];
        }

        if (m.promotion)
        {
            value += ChessCore.vals[m.promotion] + cfg.promotionBonus;
        }

        if (m.castle)
        {
            value += cfg.castlingBonus;
        }

        const f = m.to % 8;
        const r = m.to >> 3;

        value += (7 - (Math.abs(3.5 - f) + Math.abs(3.5 - r)))
            * cfg.destinationCenterMultiplier;

        return value;
    }

    let searchNodes = 0;

    let searchStats =
    {
        nodes: 0,
        evaluated: 0,
        generatedMoves: 0,
        visitedMoves: 0,
        cutoffs: 0,
        maxPly: 0,
        prunedMoves: 0
    };

    const SEARCH_TIMEOUT = Object.freeze({});

    // Run a Negamax Alpha-Beta search and stop when the shared deadline expires.
    async function search(pos, depth, alpha, beta, ply, deadline = Infinity)
    {
        if (Date.now() >= deadline)
        {
            throw SEARCH_TIMEOUT;
        }

        searchNodes++;
        searchStats.nodes++;
        searchStats.maxPly = Math.max(searchStats.maxPly, ply);

        if (searchNodes % 160 === 0)
        {
            await new Promise(resolve => setTimeout(resolve, 0));

            if (Date.now() >= deadline)
            {
                throw SEARCH_TIMEOUT;
            }
        }

        const moves = pos.moves();
        searchStats.generatedMoves += moves.length;

        if (!moves.length)
        {
            return pos.check(pos.turn) ? -MATE_SCORE + ply : 0;
        }

        if (depth <= 0)
        {
            searchStats.evaluated++;
            return evaluatePosition(pos);
        }

        const orderedMoves = moves.map(move =>
        ({
            move,
            score: moveOrder(pos, move)
        }));

        orderedMoves.sort((a, b) => b.score - a.score);

        let best = -Infinity;

        for (let moveIndex = 0; moveIndex < orderedMoves.length; moveIndex++)
        {
            const m = orderedMoves[moveIndex].move;

            if (Date.now() >= deadline)
            {
                throw SEARCH_TIMEOUT;
            }

            searchStats.visitedMoves++;

            const child = pos.clone();
            child.make(m);

            const score = -await search(
                child,
                depth - 1,
                -beta,
                -alpha,
                ply + 1,
                deadline
            );

            if (score > best)
            {
                best = score;
            }

            if (score > alpha)
            {
                alpha = score;
            }

            if (alpha >= beta)
            {
                searchStats.cutoffs++;
                searchStats.prunedMoves += orderedMoves.length - moveIndex - 1;
                break;
            }
        }

        return best;
    }

    g.ChessEngine =
    {
        evaluatePosition,
        moveOrder,
        search,
        searchTimeout: SEARCH_TIMEOUT,
        mateScore: MATE_SCORE,

        // Reset all counters before starting a new root search.
        resetSearchNodes()
        {
            searchNodes = 0;

            searchStats =
            {
                nodes: 0,
                evaluated: 0,
                generatedMoves: 0,
                visitedMoves: 0,
                cutoffs: 0,
                maxPly: 0,
                prunedMoves: 0
            };
        },

        // Return a detached snapshot of the current search statistics.
        getSearchStats()
        {
            return { ...searchStats };
        }
    };
})(window);
