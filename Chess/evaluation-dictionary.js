/* Słownik parametrów używanych przez silnik szachowy.
   Zmiana wartości w tym pliku wpływa na ocenę pozycji lub kolejność przeszukiwania ruchów.
   Nie umieszczamy tutaj funkcji ani algorytmów. */
(function (g) {
  "use strict";

  g.ChessEvaluationDictionary = Object.freeze({
    // Wartości materialne figur, wyrażone w umownych punktach.
    pieceValues: Object.freeze({
      p: 100,   // Pion
      n: 320,   // Skoczek
      b: 330,   // Goniec
      r: 500,   // Wieża
      q: 900,   // Hetman
      k: 20000  // Król — wartość techniczna, nie jest zwykłą wartością wymiany
    }),

    // Współczynniki oceny ustawienia figur na szachownicy.
    position: Object.freeze({
      pawnAdvance: 8,                 // Premia za każde pole zaawansowania piona
      pawnCenter: 3,                  // Premia za centralne ustawienie piona
      knightCenter: 12,               // Premia za centralne ustawienie skoczka
      bishopCenter: 7,                // Premia za centralne ustawienie gońca
      rookOpenFile: 14,               // Premia za wieżę na półotwartej lub otwartej linii bez pionów
      queenCenter: 2,                 // Niewielka premia za centralne ustawienie hetmana
      kingEndgameCenter: 9,           // Premia za aktywność króla w końcówce
      kingMiddlegameCenter: -5,       // Kara za przedwczesne wychodzenie króla do centrum
      endgamePieceCountMax: 4,        // Próg rozpoznania końcówki: maksymalna liczba figur poza królami i pionami
      bishopPair: 28,                 // Premia za posiadanie pary gońców
      checkPenalty: 35                // Kara dla strony, której król jest szachowany
    }),

    // Parametry porządkowania ruchów przed przeszukiwaniem.
    // Nie są bezpośrednimi premiami do oceny pozycji, ale wpływają na kolejność analizy.
    moveOrdering: Object.freeze({
      capturedPieceMultiplier: 10,    // Mnożnik wartości zbijanej figury
      promotionBonus: 500,            // Dodatkowa premia za ruch z promocją
      castlingBonus: 35,              // Priorytet ruchu wykonującego roszadę
      destinationCenterMultiplier: 2 // Premia za zakończenie ruchu w centrum
    }),

    // Parametry rozpoznawania wyniku partii.
    terminal: Object.freeze({
      mateScore: 100000               // Wartość używana do oznaczenia mata
    })
  });
})(window);
