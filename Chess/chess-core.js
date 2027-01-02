(function (g)
{
    "use strict";

    const files = "abcdefgh";
    const vals = (g.ChessEvaluationDictionary && g.ChessEvaluationDictionary.pieceValues)
        || { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

    // Copy a board while keeping immutable piece objects shared.
    const clone = b => b.slice();

    // Convert file and rank coordinates into a zero-based board index.
    const sq = (f, r) => r * 8 + f;

    // Convert a zero-based board index into algebraic square notation.
    const alg = i => files[i % 8] + (Math.floor(i / 8) + 1);

    // Convert algebraic square notation into a zero-based board index.
    const idx = s => files.indexOf(s[0]) + 8 * (+s[1] - 1);

    class Chess
    {
        // Create a chess position from FEN or the standard starting position.
        constructor(fen)
        {
            this.load(fen || "start");
        }

        // Load and validate a FEN position.
        load(f)
        {
            const start = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
            const value = f === "start" ? start : f.trim().replace(/\\s+/g, " ");
            const parts = value.split(" ");

            if (parts.length < 4)
            {
                throw Error("Invalid FEN");
            }

            this.b = Array(64).fill(null);

            const rows = parts[0].split("/");

            if (rows.length !== 8)
            {
                throw Error("Invalid FEN board");
            }

            rows.forEach((row, rowIndex) =>
            {
                let file = 0;

                for (const char of row)
                {
                    if (/[1-8]/.test(char))
                    {
                        file += Number(char);
                    }
                    else
                    {
                        if (!/[prnbqkPRNBQK]/.test(char) || file > 7)
                        {
                            throw Error("Invalid FEN piece");
                        }

                        this.b[sq(file++, 7 - rowIndex)] =
                        {
                            c: char.toLowerCase(),
                            s: char === char.toUpperCase() ? "w" : "b"
                        };
                    }
                }

                if (file !== 8)
                {
                    throw Error("Invalid FEN rank");
                }
            });

            this.turn = parts[1] || "w";
            this.cast = parts[2] || "-";
            this.ep = parts[3] || "-";
            this.half = Number(parts[4] || 0);
            this.full = Number(parts[5] || 1);

            return this;
        }

        // Serialize the current position into a FEN string.
        fen()
        {
            const rows = [];

            for (let rank = 7; rank >= 0; rank--)
            {
                let row = "";
                let empty = 0;

                for (let file = 0; file < 8; file++)
                {
                    const piece = this.b[sq(file, rank)];

                    if (!piece)
                    {
                        empty++;
                    }
                    else
                    {
                        if (empty)
                        {
                            row += empty;
                            empty = 0;
                        }

                        row += piece.s === "w" ? piece.c.toUpperCase() : piece.c;
                    }
                }

                if (empty)
                {
                    row += empty;
                }

                rows.push(row);
            }

            return rows.join("/")
                + " " + this.turn
                + " " + (this.cast || "-")
                + " " + (this.ep || "-")
                + " " + this.half
                + " " + this.full;
        }

        // Check whether a square is attacked by the specified side.
        attacked(i, by, b = this.b)
        {
            const file = i % 8;
            const rank = i >> 3;

            for (const df of [-1, 1])
            {
                const targetRank = rank + (by === "w" ? -1 : 1);
                const targetFile = file + df;

                if (this.at(targetFile, targetRank))
                {
                    const piece = b[sq(targetFile, targetRank)];

                    if (piece?.s === by && piece.c === "p")
                    {
                        return true;
                    }
                }
            }

            const knightSteps =
            [
                [1, 2], [2, 1], [-1, 2], [-2, 1],
                [1, -2], [2, -1], [-1, -2], [-2, -1]
            ];

            for (const [df, dr] of knightSteps)
            {
                if (this.at(file + df, rank + dr))
                {
                    const piece = b[sq(file + df, rank + dr)];

                    if (piece?.s === by && piece.c === "n")
                    {
                        return true;
                    }
                }
            }

            for (let df = -1; df <= 1; df++)
            {
                for (let dr = -1; dr <= 1; dr++)
                {
                    if (!df && !dr)
                    {
                        continue;
                    }

                    if (this.at(file + df, rank + dr))
                    {
                        const piece = b[sq(file + df, rank + dr)];

                        if (piece?.s === by && piece.c === "k")
                        {
                            return true;
                        }
                    }
                }
            }

            const rays =
            [
                [1, 0, "rq"], [-1, 0, "rq"],
                [0, 1, "rq"], [0, -1, "rq"],
                [1, 1, "bq"], [-1, 1, "bq"],
                [1, -1, "bq"], [-1, -1, "bq"]
            ];

            for (const [df, dr, pieces] of rays)
            {
                let x = file + df;
                let y = rank + dr;

                while (this.at(x, y))
                {
                    const piece = b[sq(x, y)];

                    if (piece)
                    {
                        if (piece.s === by && pieces.includes(piece.c))
                        {
                            return true;
                        }

                        break;
                    }

                    x += df;
                    y += dr;
                }
            }

            return false;
        }

        // Return whether file and rank coordinates are on the board.
        at(file, rank)
        {
            return file >= 0 && file < 8 && rank >= 0 && rank < 8;
        }

        // Find the king belonging to the requested side.
        king(side, b = this.b)
        {
            return b.findIndex(piece => piece?.s === side && piece.c === "k");
        }

        // Check whether the requested side's king is under attack.
        check(side = this.turn, b = this.b)
        {
            const kingSquare = this.king(side, b);

            return kingSquare < 0
                || this.attacked(kingSquare, side === "w" ? "b" : "w", b);
        }

        // Generate pseudo-legal moves without checking king safety.
        pseudo()
        {
            const out = [];
            const side = this.turn;
            const board = this.b;

            for (let i = 0; i < 64; i++)
            {
                const piece = board[i];

                if (!piece || piece.s !== side)
                {
                    continue;
                }

                const file = i % 8;
                const rank = i >> 3;

                const add = (to, extra = {}) =>
                {
                    if (to >= 0 && to < 64 && board[to]?.s !== side)
                    {
                        out.push({ from: i, to, ...extra });
                    }
                };

                if (piece.c === "p")
                {
                    const direction = side === "w" ? 1 : -1;
                    const nextRank = rank + direction;

                    if (this.at(file, nextRank) && !board[sq(file, nextRank)])
                    {
                        if (nextRank === 0 || nextRank === 7)
                        {
                            for (const promotion of ["q", "r", "b", "n"])
                            {
                                add(sq(file, nextRank), { promotion });
                            }
                        }
                        else
                        {
                            add(sq(file, nextRank));
                        }

                        if (rank === (side === "w" ? 1 : 6)
                            && !board[sq(file, rank + 2 * direction)])
                        {
                            add(sq(file, rank + 2 * direction));
                        }
                    }

                    for (const df of [-1, 1])
                    {
                        if (!this.at(file + df, nextRank))
                        {
                            continue;
                        }

                        const to = sq(file + df, nextRank);

                        if (board[to]?.s !== side && board[to])
                        {
                            if (nextRank === 0 || nextRank === 7)
                            {
                                for (const promotion of ["q", "r", "b", "n"])
                                {
                                    add(to, { promotion });
                                }
                            }
                            else
                            {
                                add(to);
                            }
                        }

                        if (alg(to) === this.ep)
                        {
                            add(to, { ep: true });
                        }
                    }
                }
                else
                {
                    const directions = piece.c === "n"
                        ? [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]
                        : piece.c === "k"
                            ? [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
                            : piece.c === "b"
                                ? [[1, 1], [1, -1], [-1, 1], [-1, -1]]
                                : piece.c === "r"
                                    ? [[1, 0], [-1, 0], [0, 1], [0, -1]]
                                    : [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

                    for (const [df, dr] of directions)
                    {
                        let x = file + df;
                        let y = rank + dr;

                        while (this.at(x, y))
                        {
                            const to = sq(x, y);

                            if (board[to]?.s === side)
                            {
                                break;
                            }

                            add(to);

                            if (board[to] || piece.c === "n" || piece.c === "k")
                            {
                                break;
                            }

                            x += df;
                            y += dr;
                        }
                    }
                }
            }

            if (side === "w"
                && board[4]?.c === "k"
                && board[4]?.s === "w"
                && !this.check("w"))
            {
                if (this.cast.includes("K")
                    && !board[5]
                    && !board[6]
                    && !this.attacked(5, "b")
                    && !this.attacked(6, "b")
                    && board[7]?.c === "r"
                    && board[7]?.s === "w")
                {
                    out.push({ from: 4, to: 6, castle: "K" });
                }

                if (this.cast.includes("Q")
                    && !board[1]
                    && !board[2]
                    && !board[3]
                    && !this.attacked(3, "b")
                    && !this.attacked(2, "b")
                    && board[0]?.c === "r"
                    && board[0]?.s === "w")
                {
                    out.push({ from: 4, to: 2, castle: "Q" });
                }
            }

            if (side === "b"
                && board[60]?.c === "k"
                && board[60]?.s === "b"
                && !this.check("b"))
            {
                if (this.cast.includes("k")
                    && !board[61]
                    && !board[62]
                    && !this.attacked(61, "w")
                    && !this.attacked(62, "w")
                    && board[63]?.c === "r"
                    && board[63]?.s === "b")
                {
                    out.push({ from: 60, to: 62, castle: "k" });
                }

                if (this.cast.includes("q")
                    && !board[57]
                    && !board[58]
                    && !board[59]
                    && !this.attacked(59, "w")
                    && !this.attacked(58, "w")
                    && board[56]?.c === "r"
                    && board[56]?.s === "b")
                {
                    out.push({ from: 60, to: 58, castle: "q" });
                }
            }

            return out;
        }

        // Apply a move and update all FEN state fields.
        make(m)
        {
            const piece = this.b[m.from];

            const captured = m.ep
                ? this.b[m.to + (piece.s === "w" ? -8 : 8)]
                : this.b[m.to];

            this.b[m.to] = m.ep ? null : this.b[m.to];
            this.b[m.from] = null;

            if (m.ep)
            {
                this.b[m.to + (piece.s === "w" ? -8 : 8)] = null;
            }

            if (m.castle)
            {
                const rookFrom = m.castle === "K" ? 7
                    : m.castle === "Q" ? 0
                        : m.castle === "k" ? 63 : 56;

                const rookTo = m.to === 6 ? 5
                    : m.to === 2 ? 3
                        : m.to === 62 ? 61 : 59;

                this.b[rookTo] = this.b[rookFrom];
                this.b[rookFrom] = null;
            }

            this.b[m.to] =
            {
                c: m.promotion || piece.c,
                s: piece.s
            };

            if (piece.c === "k")
            {
                this.cast = this.cast.replace(
                    piece.s === "w" ? /[KQ]/g : /[kq]/g,
                    ""
                );
            }

            if (piece.c === "r")
            {
                if (m.from === 0)
                {
                    this.cast = this.cast.replace("Q", "");
                }

                if (m.from === 7)
                {
                    this.cast = this.cast.replace("K", "");
                }

                if (m.from === 56)
                {
                    this.cast = this.cast.replace("q", "");
                }

                if (m.from === 63)
                {
                    this.cast = this.cast.replace("k", "");
                }
            }

            if (captured?.c === "r")
            {
                if (m.to === 0)
                {
                    this.cast = this.cast.replace("Q", "");
                }

                if (m.to === 7)
                {
                    this.cast = this.cast.replace("K", "");
                }

                if (m.to === 56)
                {
                    this.cast = this.cast.replace("q", "");
                }

                if (m.to === 63)
                {
                    this.cast = this.cast.replace("k", "");
                }
            }

            this.ep = piece.c === "p" && Math.abs(m.to - m.from) === 16
                ? alg((m.to + m.from) / 2)
                : "-";

            this.half = piece.c === "p" || captured ? 0 : this.half + 1;

            if (this.turn === "b")
            {
                this.full++;
            }

            this.turn = this.turn === "w" ? "b" : "w";

            return m;
        }

        // Clone the position using a shallow board copy; piece objects are immutable.
        clone()
        {
            const copy = Object.create(Chess.prototype);

            copy.b = clone(this.b);
            copy.turn = this.turn;
            copy.cast = this.cast;
            copy.ep = this.ep;
            copy.half = this.half;
            copy.full = this.full;

            return copy;
        }

        // Generate legal moves by rejecting moves that leave the moving side in check.
        moves()
        {
            return this.pseudo().filter(move =>
            {
                const copy = this.clone();
                copy.make(move);

                return !copy.check(this.turn);
            });
        }

        // Find and execute a legal move matching the supplied move coordinates.
        move(m)
        {
            const legal = this.moves().find(move =>
                move.from === m.from
                && move.to === m.to
                && (move.promotion || "") === (m.promotion || "")
            );

            if (!legal)
            {
                throw Error("Illegal move");
            }

            return this.make(legal);
        }

        // Convert a legal move into Standard Algebraic Notation.
        san(m)
        {
            const piece = this.b[m.from];
            const capture = !!this.b[m.to] || m.ep;
            let san = "";

            if (m.castle)
            {
                san = m.to % 8 === 6 ? "O-O" : "O-O-O";
            }
            else
            {
                san = piece.c === "p"
                    ? (capture ? files[m.from % 8] : "")
                    : piece.c.toUpperCase();

                if (piece.c !== "p")
                {
                    const alternatives = this.moves().filter(move =>
                        move.to === m.to
                        && move.from !== m.from
                        && this.b[move.from]?.c === piece.c
                    );

                    if (alternatives.length)
                    {
                        if (!alternatives.some(move => move.from % 8 !== m.from % 8))
                        {
                            san += files[m.from % 8];
                        }
                        else if (!alternatives.some(move => (move.from >> 3) !== (m.from >> 3)))
                        {
                            san += (m.from >> 3) + 1;
                        }
                        else
                        {
                            san += alg(m.from);
                        }
                    }
                }

                if (capture)
                {
                    san += "x";
                }

                san += alg(m.to);

                if (m.promotion)
                {
                    san += "=" + m.promotion.toUpperCase();
                }
            }

            const copy = new Chess(this.fen());
            copy.make(m);

            if (copy.check())
            {
                san += copy.moves().length ? "+" : "#";
            }

            return san;
        }

        // Resolve a SAN token to one legal move in the current position.
        parseSan(token)
        {
            const value = token
                .replace(/[!?+#]+$/g, "")
                .replace(/0-0-0/g, "O-O-O")
                .replace(/0-0/g, "O-O")
                .replace(/e.p./g, "")
                .trim();

            const candidates = this.moves();

            if (value === "O-O" || value === "O-O-O")
            {
                const castle = candidates.find(move =>
                    move.castle
                    && (value === "O-O" ? move.to % 8 === 6 : move.to % 8 === 2)
                );

                if (castle)
                {
                    return castle;
                }
            }

            const match = value.match(/^([KQRBN])?([a-h1-8]{0,2})(x?)([a-h][1-8])(?:=?([QRBN]))?$/);

            if (!match)
            {
                throw Error("Unsupported/invalid SAN: " + token);
            }

            const piece = (match[1] || "P").toLowerCase();
            const disambiguation = match[2];
            const target = idx(match[4]);
            const promotion = match[5]?.toLowerCase();

            const found = candidates.filter(move =>
                this.b[move.from]?.c === piece
                && move.to === target
                && (!promotion || move.promotion === promotion)
                && (!disambiguation || disambiguation.split("").every(char =>
                    /[a-h]/.test(char)
                        ? files[move.from % 8] === char
                        : (move.from >> 3) + 1 === +char
                ))
            );

            if (found.length !== 1)
            {
                throw Error("Cannot resolve SAN: " + token);
            }

            return found[0];
        }
    }

    // Remove comments, variations, and numeric annotation glyphs from PGN movetext.
    function stripPgn(value)
    {
        return value
            .replace(/\\{[^}]*\\}/gs, " ")
            .replace(/;[^\\n]*/g, " ")
            .replace(/\\([^()]*\\)/g, " ")
            .replace(/\\$\\d+/g, " ")
            .replace(/\\s+/g, " ")
            .trim();
    }

    // Parse a PGN game and return headers, moves, positions, and move records.
    function parsePGN(src)
    {
        const headers = {};

        const body = src.replace(/^\\s*\\[([^\\s]+)\\s+"((?:\\\\.|[^"])*)"\\]\\s*$/gm,
            (_, key, value) =>
            {
                headers[key] = value.replace(/\\\\(["\\\\])/g, "$1");
                return "";
            }
        );

        const text = stripPgn(body)
            .replace(/\\d+\\.(\\.\\.)?/g, " ")
            .replace(/\\.\\.\\./g, " ")
            .replace(/(1-0|0-1|1\\/2-1\\/2|\\*)/g, " ")
            .trim();

        const start = headers.SetUp === "1" && headers.FEN ? headers.FEN : null;
        const game = new Chess(start || "start");
        const positions = [game.fen()];
        const sans = [];
        const records = [];

        for (const token of text.split(/\\s+/).filter(Boolean))
        {
            const move = game.parseSan(token);
            const san = game.san(move);
            const piece = game.b[move.from];

            records.push(
            {
                from: alg(move.from),
                to: alg(move.to),
                piece: piece.c,
                capture: !!game.b[move.to] || !!move.ep,
                castle: move.castle || "",
                promotion: move.promotion || ""
            });

            game.make(move);
            sans.push(san);
            positions.push(game.fen());
        }

        return {
            headers,
            sans,
            positions,
            records,
            result: headers.Result || ""
        };
    }

    g.ChessCore =
    {
        Chess,
        parsePGN,
        alg,
        idx,
        vals
    };
})(window);
