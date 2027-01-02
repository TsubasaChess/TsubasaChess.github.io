(function (g)
{
    "use strict";

    // Centralize all tunable values used by the chess evaluation and search.
    g.ChessEvaluationDictionary = Object.freeze(
    {
        // Material values are expressed in centipawns.
        pieceValues: Object.freeze(
        {
            p: 100,
            n: 320,
            b: 330,
            r: 500,
            q: 900,
            k: 20000
        }),

        // Positional bonuses and penalties used by the evaluation function.
        position: Object.freeze(
        {
            pawnAdvance: 8,
            pawnCenter: 3,
            knightCenter: 12,
            bishopCenter: 7,
            rookOpenFile: 14,
            queenCenter: 2,
            kingEndgameCenter: 9,
            kingMiddlegameCenter: -5,
            endgamePieceCountMax: 4,
            bishopPair: 28,
            checkPenalty: 35
        }),

        // Weights used to order candidate moves before Alpha-Beta search.
        moveOrdering: Object.freeze(
        {
            capturedPieceMultiplier: 10,
            promotionBonus: 500,
            castlingBonus: 35,
            destinationCenterMultiplier: 2
        }),

        // Constants used to represent terminal game outcomes.
        terminal: Object.freeze(
        {
            mateScore: 100000
        })
    });
})(window);
