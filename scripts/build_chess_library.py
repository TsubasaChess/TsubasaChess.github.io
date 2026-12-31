import io
import json
import os
import re
import unicodedata
import zipfile
from collections import Counter, defaultdict

import chess
import chess.pgn


ZIP_PATH = "chess-library/All_Games.zip"
OUT_DIR = "chess-library"
USER_PATTERNS = ("szymanski", "tsubasa", "oozoratsubasa")
MAX_PLIES = None  # None oznacza wszystkie półruchy partii


def norm(value):
    """Normalizuje nazwę zawodnika do porównywania."""
    normalized = unicodedata.normalize("NFKD", (value or "").lower())
    without_diacritics = "".join(
        char for char in normalized
        if not unicodedata.combining(char)
    )

    return re.sub(r"[^a-z0-9]", "", without_diacritics)


def is_user(name):
    """Rozpoznaje partie użytkownika na podstawie nazw zapisanych w PGN."""
    normalized_name = norm(name)

    return (
        any(pattern in normalized_name for pattern in USER_PATTERNS)
        or ("marcin" in normalized_name and "szyman" in normalized_name)
    )


def classify(headers, source):
    """Klasyfikuje partie według źródła i tempa gry."""
    if source == "ChessBase":
        return "OTB", 5

    time_control = (headers.get("TimeControl") or "").lower()
    event = (headers.get("Event") or "").lower()
    site = (headers.get("Site") or "").lower()

    if (
        "daily" in time_control
        or "correspond" in time_control
        or "daily" in event
        or "correspond" in event
        or re.match(r"^1/\d+", time_control)
    ):
        return "Daily", 5

    match = re.match(r"(\d+)(?:\+(\d+))?", time_control)

    if match:
        seconds = int(match.group(1))

        if seconds < 180:
            return "Bullet", 1

        if seconds < 600:
            return "Blitz", 2

        return "Rapid", 3

    if "chess.com" in site or "lichess" in site:
        return "Unknown", 0

    return "OTB", 5


def save_json(path, data):
    """Zapisuje plik JSON w czytelnym kodowaniu UTF-8."""
    with open(path, "w", encoding="utf-8") as file:
        json.dump(data, file, ensure_ascii=False, separators=(",", ":"))


def serialize_book(book):
    """Przygotowuje pozycje i ruchy do zapisu w książce debiutowej."""
    return {
        fen: [
            {"uci": move, "count": len(games)}
            for move, games in sorted(
                moves.items(),
                key=lambda item: (-len(item[1]), item[0])
            )
        ]
        for fen, moves in book.items()
    }


def main():
    os.makedirs(OUT_DIR, exist_ok=True)

    records = []
    seen_games = set()

    white_book = defaultdict(lambda: defaultdict(set))
    black_book = defaultdict(lambda: defaultdict(set))
    white_late_games = defaultdict(set)
    black_late_games = defaultdict(set)
    white_early_positions = set()
    black_early_positions = set()

    source_counts = Counter()
    user_games_white = 0
    user_games_black = 0

    with zipfile.ZipFile(ZIP_PATH) as archive:
        pgn_names = [
            name for name in archive.namelist()
            if name.lower().endswith(".pgn")
        ]

        for name in pgn_names:
            source_default = (
                "ChessBase"
                if "chessbase" in name.lower()
                else "Other"
            )

            stream = io.TextIOWrapper(
                io.BytesIO(archive.read(name)),
                encoding="utf-8-sig",
                errors="replace"
            )

            while True:
                game = chess.pgn.read_game(stream)

                if game is None:
                    break

                if game.errors:
                    continue

                headers = dict(game.headers)
                site = (headers.get("Site") or "").lower()

                if source_default == "ChessBase":
                    source = "ChessBase"
                elif "chess.com" in site:
                    source = "Chess.com"
                elif "lichess" in site:
                    source = "Lichess"
                elif "chessclub" in site or "chessclub.com" in site:
                    source = "ICC"
                else:
                    source = source_default

                board = game.board()
                uci_moves = []
                san_moves = []
                positions = []

                for move in game.mainline_moves():
                    positions.append(board.fen(en_passant="fen"))
                    san_moves.append(board.san(move))
                    uci_moves.append(move.uci())
                    board.push(move)

                players = (
                    headers.get("White", ""),
                    headers.get("Black", "")
                )

                game_key = (
                    norm(players[0]),
                    norm(players[1]),
                    headers.get("Date", ""),
                    tuple(uci_moves)
                )

                if game_key in seen_games:
                    continue

                seen_games.add(game_key)

                category, weight = classify(headers, source)

                records.append({
                    "headers": headers,
                    "source": source,
                    "category": category,
                    "weight": weight,
                    "moves": san_moves,
                    "uci": uci_moves
                })

                source_counts[source] += 1

                if is_user(players[0]):
                    user_color = "w"
                    user_games_white += 1
                    target_book = white_book
                elif is_user(players[1]):
                    user_color = "b"
                    user_games_black += 1
                    target_book = black_book
                else:
                    continue

                for ply, move in enumerate(uci_moves[:MAX_PLIES]):
                    position = positions[ply]

                    if position.split()[1] != user_color:
                        continue

                    fen_key = " ".join(position.split()[:2])
                    fullmove = int(position.split()[5])
                    target_book[fen_key][move].add(game_key)

                    if user_color == "w":
                        if fullmove < 11:
                            white_early_positions.add(fen_key)
                        else:
                            white_late_games[fen_key].add(game_key)
                    else:
                        if fullmove < 11:
                            black_early_positions.add(fen_key)
                        else:
                            black_late_games[fen_key].add(game_key)

    # Po 10. pełnym ruchu pomijamy pozycje występujące tylko w jednej partii.
    # Jeżeli pozycja pojawiła się wcześniej, pozostaje w książce.
    for target_book, late_games, early_positions in (
        (white_book, white_late_games, white_early_positions),
        (black_book, black_late_games, black_early_positions)
    ):
        for fen_key in list(target_book):
            if fen_key in early_positions:
                continue

            if len(late_games.get(fen_key, set())) < 2:
                del target_book[fen_key]

    save_json(
        os.path.join(OUT_DIR, "games-index.json"),
        {
            "version": 1,
            "count": len(records),
            "games": records
        }
    )

    save_json(
        os.path.join(OUT_DIR, "opening-book-white.json"),
        {
            "version": 1,
            "color": "w",
            "plies": MAX_PLIES,
            "userGames": user_games_white,
            "positions": serialize_book(white_book)
        }
    )

    save_json(
        os.path.join(OUT_DIR, "opening-book-black.json"),
        {
            "version": 1,
            "color": "b",
            "plies": MAX_PLIES,
            "userGames": user_games_black,
            "positions": serialize_book(black_book)
        }
    )

    legacy_book = os.path.join(OUT_DIR, "opening-book.json")

    if os.path.exists(legacy_book):
        os.remove(legacy_book)

    print(f"Partie w archiwum: {len(records)}")
    print(f"Twoje partie białymi: {user_games_white}")
    print(f"Twoje partie czarnymi: {user_games_black}")
    print(f"Pozycje w książce białymi: {len(white_book)}")
    print(f"Pozycje w książce czarnymi: {len(black_book)}")
    print(f"Źródła: {dict(source_counts)}")


if __name__ == "__main__":
    main()
