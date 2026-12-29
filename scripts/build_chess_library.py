import io, json, os, re, zipfile, hashlib, unicodedata
from collections import defaultdict, Counter
import chess
import chess.pgn

ZIP_PATH = "chess-library/All_Games.zip"
OUT_DIR = "chess-library"
USER_PATTERNS = ("szymanski", "szymanski", "tsubasa", "oozoratsubasa")
MAX_PLIES = 14

def norm(s):
    return re.sub(r"[^a-z0-9]", "", "".join(c for c in unicodedata.normalize("NFKD", (s or "").lower()) if not unicodedata.combining(c)))

def is_user(name):
    n = norm(name)
    return any(p in n for p in USER_PATTERNS) or ("marcin" in n and "szyman" in n)

def classify(headers, source):
    if source == "ChessBase":
        return "OTB", 5
    tc = (headers.get("TimeControl") or "").lower()
    event = (headers.get("Event") or "").lower()
    site = (headers.get("Site") or "").lower()
    if "daily" in tc or "correspond" in tc or "daily" in event or "correspond" in event or re.match(r"^1/\d+", tc):
        return "Daily", 5
    m = re.match(r"(\d+)(?:\+(\d+))?", tc)
    if m:
        sec = int(m.group(1))
        if sec < 180: return "Bullet", 1
        if sec < 600: return "Blitz", 2
        return "Rapid", 3
    if "chess.com" in site or "lichess" in site:
        return "Unknown", 0
    return "OTB", 5

def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    records, seen = [], set()
    book = defaultdict(Counter)
    source_counts = Counter()
    user_games = 0
    with zipfile.ZipFile(ZIP_PATH) as z:
        pgn_names = [n for n in z.namelist() if n.lower().endswith(".pgn")]
        for name in pgn_names:
            source_default = "ChessBase" if "chessbase" in name.lower() else "Other"
            stream = io.TextIOWrapper(io.BytesIO(z.read(name)), encoding="utf-8-sig", errors="replace")
            while True:
                game = chess.pgn.read_game(stream)
                if game is None: break
                if game.errors: continue
                headers = dict(game.headers)
                site = (headers.get("Site") or "").lower()
                source = "ChessBase" if source_default == "ChessBase" else ("Chess.com" if "chess.com" in site else ("Lichess" if "lichess" in site else ("ICC" if "chessclub" in site or "chessclub.com" in site else source_default)))
                board = game.board()
                uci_moves = []
                san_moves = []
                positions = []
                for move in game.mainline_moves():
                    positions.append(board.fen(en_passant="fen"))
                    san_moves.append(board.san(move))
                    uci_moves.append(move.uci())
                    board.push(move)
                players = (headers.get("White", ""), headers.get("Black", ""))
                key = (norm(players[0]), norm(players[1]), headers.get("Date",""), tuple(uci_moves))
                if key in seen: continue
                seen.add(key)
                category, weight = classify(headers, source)
                rec = {"headers": headers, "source": source, "category": category, "weight": weight,
                       "moves": san_moves, "uci": uci_moves}
                records.append(rec)
                source_counts[source] += 1
                user_color = "w" if is_user(players[0]) else ("b" if is_user(players[1]) else None)
                if user_color:
                    user_games += 1
                    for ply, uci in enumerate(uci_moves[:MAX_PLIES]):
                        if positions[ply].split()[1] != user_color: continue
                        fen_key = " ".join(positions[ply].split()[:4])
                        book[fen_key][uci] += 1
    book_out = {fen: [{"uci": u, "count": n} for u,n in sorted(cnt.items(), key=lambda x:(-x[1],x[0]))]
                for fen,cnt in book.items()}
    with open(os.path.join(OUT_DIR,"games-index.json"),"w",encoding="utf-8") as f:
        json.dump({"version":1,"count":len(records),"games":records},f,ensure_ascii=False,separators=(",",":"))
    with open(os.path.join(OUT_DIR,"opening-book.json"),"w",encoding="utf-8") as f:
        json.dump({"version":1,"plies":MAX_PLIES,"userGames":user_games,"positions":book_out},f,ensure_ascii=False,separators=(",",":"))
    print(f"Games: {len(records)}; user games: {user_games}; book positions: {len(book_out)}; sources: {dict(source_counts)}")

if __name__ == "__main__":
    main()
