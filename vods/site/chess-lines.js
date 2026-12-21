// Opening repertoire for the trainer. Moves are SAN; {text} after a move is the coach note shown once it's played.
window.CHESS_REP = [
  {
    id: "london", name: "London System", side: "w", blurb: "1.d4 and 2.Bf4: the same solid setup almost every game.",
    lines: [
      { id: "l-e6", name: "vs ...d5, ...e6",
        pgn: `1.d4 {Queen pawn first. The London is a system: you build the same setup almost every game.}
          d5 2.Bf4 {Bishop out BEFORE e3, otherwise e3 locks it in.}
          Nf6 3.e3 {Start the pyramid: pawns on c3, d4, e3.}
          e6 4.Nf3 Bd6 {Black offers to trade bishops.}
          5.Bg3 {Keep your bishop. If Black takes on g3, recapture hxg3 and your rook gets the open h-file.}
          O-O 6.Bd3 {Point the bishop at h7, right at Black's king.}
          c5 7.c3 {Finish the pyramid. c3 backs up d4, so Black's ...c5 pressure goes nowhere.}
          Nc6 8.Nbd2 {Queen knight to d2, never c3 in the London: c3 is for the pawn, and Nd2 supports a later e4.}` },
      { id: "l-c5", name: "vs ...d5, ...c5",
        pgn: `1.d4 d5 2.Bf4 Nf6 3.e3 c5 {Black hits your center right away.}
          4.c3 {Stay calm. c3 keeps d4 rock solid.}
          Nc6 5.Nd2 {Develop the queen knight to d2 first. It supports e4 later and keeps your options open.}
          e6 6.Ngf3 Bd6 7.Bg3 {Same idea as always: meet ...Bd6 with Bg3.}
          O-O 8.Bd3 {The full London setup. Next: castle, then Ne5 or the e4 break.}` },
      { id: "l-qb6", name: "vs ...c5 and ...Qb6",
        pgn: `1.d4 d5 2.Bf4 Nf6 3.e3 c5 4.c3 Qb6 {Black attacks b2, the pawn your bishop left behind.}
          5.Qb3 {Defend b2 by offering a queen trade. If Black takes, axb3 opens your a-rook.}
          c4 {Black kicks your queen and grabs space.}
          6.Qc2 {Back to c2, eyeing f5 and h7.}
          Bf5 {Black challenges the queen.}
          7.Qc1 {Tuck the queen on c1: it still guards b2, and Black's pawn on c4 can become a target later with b3.}` },
      { id: "l-bf5", name: "vs ...Bf5 (the mirror)",
        pgn: `1.d4 d5 2.Bf4 Bf5 {Black copies you.}
          3.e3 e6 4.Bd3 {Offer to trade light bishops. After ...Bxd3 Qxd3 your queen comes out for free.}
          Bxd3 5.Qxd3 Nf6 6.Nf3 {Simple development. Your queen on d3 eyes the b5 and h7 squares.}` },
      { id: "l-kid", name: "vs ...g6 (King's Indian setup)",
        pgn: `1.d4 Nf6 {Black stays flexible.}
          2.Bf4 {Same move order: bishop first.}
          g6 {Black wants to fianchetto, King's Indian style.}
          3.e3 Bg7 4.Nf3 O-O 5.Be2 {Modest Be2: on d3 your bishop would just bite on Black's g6 pawn.}
          d6 6.h3 {Give your bishop a retreat square. Now ...Nh5 can be met with Bh2.}
          Nbd7 7.O-O {Castle. Watch for ...e5: you can keep the tension with c3.}` },
      { id: "l-c5early", name: "vs early ...c5",
        pgn: `1.d4 Nf6 2.Bf4 c5 {Early ...c5 dodges the usual ...d5 lines.}
          3.e3 {Calm: keep building the pyramid.}
          Nc6 4.c3 {Same rock-solid c3-d4-e3 chain.}
          d5 5.Nd2 {Now we're back in a normal London position.}
          e6 6.Ngf3 Bd6 7.Bg3 O-O 8.Bd3 {Full setup, reached by a different move order. That's the beauty of a system.}` },
    ],
  },
  {
    id: "staunton", name: "Staunton Gambit", side: "w", blurb: "Against the Dutch (1...f5), hit back with 2.e4 and attack.",
    lines: [
      { id: "s-e6", name: "4...e6 main line",
        pgn: `1.d4 f5 {The Dutch Defence: Black grabs e4 with the f-pawn.}
          2.e4 {The Staunton Gambit! Give a pawn to rip open the center and Black's kingside.}
          fxe4 3.Nc3 {Attack e4 straight away.}
          Nf6 4.Bg5 {Pin the knight that defends e4.}
          e6 5.Nxe4 {Pawn back, and you're ahead in development.}
          Be7 6.Bxf6 {Trade so Black can't untangle with ...Nxe4.}
          Bxf6 7.Nf3 O-O 8.Bd3 {Bishop aims at h7. Plan: Qe2, castle long and attack.}` },
      { id: "s-nc6", name: "4...Nc6",
        pgn: `1.d4 f5 2.e4 fxe4 3.Nc3 Nf6 4.Bg5 Nc6 {Black adds pressure on d4.}
          5.d5 {Kick the knight.}
          Ne5 6.Qd4 {Centralize: the queen hits the e5 knight and the e4 pawn.}
          Nf7 7.Bxf6 {Remove the defender.}
          exf6 8.Nxe4 {Pawn back and Black's pawns are a mess.}` },
      { id: "s-g6", name: "4...g6",
        pgn: `1.d4 f5 2.e4 fxe4 3.Nc3 Nf6 4.Bg5 g6 {Black plans to fianchetto and hide the king.}
          5.f3 {Gambit a second pawn to rip open the f-file.}
          exf3 6.Nxf3 Bg7 7.Bd3 {Every piece points at Black's king.}
          O-O 8.O-O d6 9.Qe1 {The queen swings to h4 next for a mating attack.}` },
    ],
  },
  {
    id: "bird", name: "Bird's Opening", side: "w", blurb: "1.f4: a Dutch Defence with an extra move. Grab e5 and go for the king.",
    lines: [
      { id: "b-d5", name: "vs 1...d5",
        pgn: `1.f4 {Bird's Opening: the f-pawn grabs e5, like a Dutch Defence with an extra move.}
          d5 2.Nf3 {Knight first. It guards e5 and covers h4 against ...Qh4+ tricks.}
          Nf6 3.e3 g6 4.b3 {Fianchetto the queen's bishop.}
          Bg7 5.Bb2 {The b2 bishop rakes the long diagonal toward e5 and Black's king.}
          O-O 6.Be2 c5 7.O-O Nc6 8.Qe1 {The classic Bird plan: Qe1, then Qh4 and attack.}` },
      { id: "b-bb5", name: "vs ...c5 and ...Nc6",
        pgn: `1.f4 d5 2.Nf3 Nf6 3.e3 c5 4.b3 Nc6 5.Bb2 e6
          6.Bb5 {Pin the knight. It fights for e4, and Bxc6 can wreck Black's pawns.}
          Bd7 7.O-O {Castle. Next: Qe1 and Ne5, or Bxc6 then Ne5.}` },
      { id: "b-from", name: "From's Gambit (1...e5)",
        pgn: `1.f4 e5 {From's Gambit: Black gives a pawn to open lines toward your king.}
          2.fxe5 {Take it.}
          d6 3.exd6 Bxd6 {Black threatens ...Qh4+.}
          4.Nf3 {The one move to remember. Nf3 covers h4. After 4.Nc3?? Qh4+ 5.g3 Bxg3+ 6.hxg3 Qxg3 is mate.}
          g5 {The point of the gambit: ...g4 kicks your knight.}
          5.d4 {Grab the center and free your c1 bishop.}
          g4 6.Ne5 {Centralize the knight. It eyes f7.}
          Bxe5 7.dxe5 Qxd1+ 8.Kxd1 {Queens are off and you're still a pawn up. The king is safe in the center now.}
          Nc6 9.Bf4 {Hold on to e5.}` },
      { id: "b-g6", name: "vs ...g6 (reversed Leningrad)",
        pgn: `1.f4 Nf6 2.Nf3 g6 3.e3 Bg7 4.Be2 O-O 5.O-O d6
          6.d3 {Get ready for e4 later.}
          c5 7.Qe1 {Same plan as always: the queen heads to h4.}` },
    ],
  },
  {
    id: "caro", name: "Caro-Kann", side: "b", blurb: "1.e4 c6: rock solid, and your light bishop gets out before ...e6.",
    lines: [
      { id: "c-classical", name: "Classical (3.Nc3)",
        pgn: `1.e4 c6 {The Caro-Kann. c6 prepares ...d5 so you can recapture with a pawn.}
          2.d4 d5 {Strike the center.}
          3.Nc3 dxe4 4.Nxe4 Bf5 {The whole point of the Caro: bishop OUTSIDE the pawn chain before ...e6.}
          5.Ng3 Bg6 6.h4 h6 {Make a retreat square on h7 for your bishop.}
          7.Nf3 Nd7 {Stop Ne5 from hitting your bishop.}
          8.h5 Bh7 9.Bd3 Bxd3 10.Qxd3 e6 {Solid. Next: ...Ngf6, ...Qc7 and castle.}` },
      { id: "c-nd2", name: "Classical (3.Nd2)",
        pgn: `1.e4 c6 2.d4 d5 3.Nd2 dxe4 {Same plan against 3.Nd2.}
          4.Nxe4 Bf5 5.Ng3 Bg6 6.Nf3 Nd7 {Guard e5 before White plays Ne5.}
          7.Bd3 Bxd3 8.Qxd3 e6 {Your pieces come out easily. Next: ...Ngf6 and ...Be7.}` },
      { id: "c-advance", name: "Advance (3.e5)",
        pgn: `1.e4 c6 2.d4 d5 3.e5 Bf5 {Same rule: bishop out first.}
          4.Nf3 e6 5.Be2 Nd7 {Get ready for ...c5 and ...Ne7.}
          6.O-O Ne7 {This knight goes to g6 or c6 later.}
          7.Nbd2 h6 {Give your bishop the h7 square in case White plays Nh4.}` },
      { id: "c-bayonet", name: "Advance (4.Nc3 and g4)",
        pgn: `1.e4 c6 2.d4 d5 3.e5 Bf5 4.Nc3 e6 5.g4 {White chases your bishop.}
          Bg6 6.Nge2 c5 {When White lunges on the kingside, strike back in the center.}
          7.h4 h5 {Stop h5 from trapping your bishop.}` },
      { id: "c-exchange", name: "Exchange (3.exd5)",
        pgn: `1.e4 c6 2.d4 d5 3.exd5 cxd5 {Recapture with the pawn.}
          4.Bd3 Nc6 5.c3 Nf6 6.Bf4 Bg4 {Bishop out before ...e6, as always.}
          7.Qb3 {White hits b7.}
          Qd7 {Guard b7 and keep the queens on.}
          8.Nd2 e6 {Solid. Next: ...Bd6 to trade off White's good bishop.}` },
      { id: "c-panov", name: "Panov (4.c4)",
        pgn: `1.e4 c6 2.d4 d5 3.exd5 cxd5 4.c4 {The Panov: White goes for an isolated d-pawn.}
          Nf6 5.Nc3 e6 6.Nf3 Be7 7.cxd5 Nxd5 {Blockade d5 with a piece.}
          8.Bd3 Nc6 9.O-O O-O {Target White's isolated d4 pawn.}` },
      { id: "c-2knights", name: "Two Knights (2.Nc3)",
        pgn: `1.e4 c6 2.Nc3 d5 3.Nf3 Bg4 {Pin the knight.}
          4.h3 Bxf3 {Take it before White gets h3-g4 tricks.}
          5.Qxf3 e6 {Your c6-d5-e6 wall keeps White's queen quiet.}
          6.d4 Nf6 7.Bd3 dxe4 8.Nxe4 Nxe4 9.Qxe4 Nd7 {Easy development. Next: ...Nf6 and ...Bd6.}` },
    ],
  },
  {
    id: "kid", name: "King's Indian", side: "b", blurb: "Let White build a big center, then smash it with ...e5 or ...c5.",
    lines: [
      { id: "k-classical", name: "Classical (Mar del Plata)",
        pgn: `1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 {The King's Indian: fianchetto, castle, then hit the center.}
          4.e4 d6 5.Nf3 O-O {Castle early, your king is safe behind the g7 bishop.}
          6.Be2 e5 {The key King's Indian break: hit d4.}
          7.O-O Nc6 {Pile up on d4.}
          8.d5 Ne7 {This knight is heading to the kingside.}
          9.Ne1 Nd7 {Clear the way for the f-pawn.}
          10.Nd3 f5 {The famous King's Indian attack: your pawns roll on the kingside.}` },
      { id: "k-saemisch", name: "Sämisch (5.f3)",
        pgn: `1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6 5.f3 {White locks down e4 and might attack your king with g4 and h4.}
          O-O 6.Be3 e5 {Hit the center anyway.}
          7.d5 Nh5 {Eye f4 and get ready for ...f5.}
          8.Qd2 f5 9.O-O-O Nd7 {Opposite-side castling: race to attack the other king.}` },
      { id: "k-4pawns", name: "Four Pawns (5.f4)",
        pgn: `1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6 5.f4 {White grabs huge space.}
          O-O 6.Nf3 c5 {Strike at the overextended center.}
          7.d5 e6 8.Be2 exd5 9.cxd5 Re8 {Pressure on e4. The open e-file is yours.}` },
      { id: "k-fianchetto", name: "Fianchetto (g3)",
        pgn: `1.d4 Nf6 2.c4 g6 3.Nf3 Bg7 4.g3 O-O 5.Bg2 d6 6.O-O Nbd7 {Prepare ...e5.}
          7.Nc3 e5 8.e4 c6 {Support ...d5 or ...b5 later and give your queen b6.}` },
      { id: "k-averbakh", name: "Averbakh (6.Bg5)",
        pgn: `1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6 5.Be2 O-O 6.Bg5 {White pins and stops ...e5 for now.}
          c5 {Hit d4 instead.}
          7.d5 h6 {Kick the bishop.}
          8.Be3 e6 {Open the center while White's king is still in the middle.}` },
      { id: "k-nf3", name: "Via 2.Nf3",
        pgn: `1.d4 Nf6 2.Nf3 g6 3.c4 Bg7 4.Nc3 O-O 5.e4 d6 {Different move order, same King's Indian.}
          6.Be2 e5 7.O-O Nc6 8.d5 Ne7 {Back in the main line. Next: ...Nd7 or ...Ne8 and ...f5.}` },
      { id: "k-london", name: "vs the London",
        pgn: `1.d4 Nf6 2.Bf4 g6 3.e3 Bg7 4.Nf3 O-O 5.Be2 d6 6.h3 c5 {Against the London, hit d4 with ...c5.}
          7.c3 Nc6 {Pile on d4. Next: ...Qb6 hitting b2, or ...Nd7 and ...e5.}` },
    ],
  },
];
