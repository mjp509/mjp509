// Opening repertoire for the trainer. Moves are SAN; {text} after a move is the coach note shown once it's played.
window.CHESS_REP = [
  {
    id: "caro", name: "Caro-Kann", side: "b", blurb: "1.e4 c6: build a wall, get your bishop out, punish early queens.",
    rules: [["🧱", "c6, then d5: build a wall in the middle."], ["🏃", "Bishop OUT (Bf5 or Bg4) before you play e6."],
      ["👸", "Queen out early? Hit it with a piece, then grab the center."], ["👀", "Every move, ask: what did their last move attack?"]],
    lines: [
      { id: "c-classical", ch: "Main line", name: "3.Nc3 dxe4 4.Nxe4 Bf5",
        pgn: `1.e4 c6 {Caro-Kann! c6 gets d5 ready.}
          2.d4 d5 {Hit the center. Now e4 is attacked.}
          3.Nc3 dxe4 {Take it. White takes back, but you win time.}
          4.Nxe4 Bf5 {Bishop OUT, and it hits the knight.}
          5.Ng3 Bg6 {Step back. The bishop stays outside the wall.}
          6.Nf3 Nd7 {Guard e5 so White's knight can't jump there.}
          7.Bd3 Bxd3 {Trade off White's best attacker.}
          8.Qxd3 e6 {Now e6 is fine: your bishop is already out.}
          9.O-O Ngf6 {Develop, then castle. Easy game.}` },
      { id: "c-h4", ch: "Main line", name: "5.Ng3 Bg6 6.h4",
        pgn: `1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Bf5 5.Ng3 Bg6
          6.h4 {White wants h5 to trap your bishop.}
          h6 {Make an escape square on h7.}
          7.Nf3 Nd7 {Guard e5.}
          8.h5 Bh7 {Hide on h7. Still outside the wall.}
          9.Bd3 Bxd3 {Trade bishops.}
          10.Qxd3 e6 {Wall done. Next: Ngf6, Be7, castle.}` },
      { id: "c-nd2", ch: "Main line", name: "3.Nd2 (same plan)",
        pgn: `1.e4 c6 2.d4 d5 3.Nd2 {Other knight, same idea.}
          dxe4 4.Nxe4 Bf5 {Same plan: bishop out, hit the knight.}
          5.Ng3 Bg6 6.Nf3 Nd7
          7.Bc4 e6 {e6 blocks the bishop's view of f7.}
          8.O-O Ngf6 9.Re1 Be7 {Castle next. Solid as a rock.}` },
      { id: "c-nc5", ch: "Main line", name: "5.Nc5",
        pgn: `1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Bf5
          5.Nc5 {The knight jumps in and eyes b7.}
          b6 {Kick it away.}
          6.Nb3 e6 7.Nf3 Nf6 {Develop. Your bishop is already out.}` },
      { id: "c-bc4g", ch: "Main line", name: "4.Bc4 gambit",
        pgn: `1.e4 c6 2.d4 d5 3.Nc3 dxe4
          4.Bc4 {White gives up a pawn to develop fast.}
          Nf6 {Develop and guard your extra pawn.}
          5.f3 exf3 {Take again.}
          6.Nxf3 Bf5 {Bishop out. You're a pawn up.}` },
      { id: "c-bd3", ch: "Main line", name: "3.Bd3",
        pgn: `1.e4 c6 2.d4 d5 3.Bd3 {Odd move. The bishop blocks the d-file.}
          dxe4 {Take the pawn.}
          4.Bxe4 Nf6 {Hit the bishop and develop.}
          5.Bf3 Bf5 {Bishop out!}
          6.Ne2 e6 {Wall up. Easy development.}` },
      { id: "c-t-bd3", ch: "Main line", trap: true, name: "5.Bd3? Free pawn",
        pgn: `1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Bf5
          5.Bd3 {Mistake! The bishop blocks the queen, so d4 is loose.}
          Qxd4 {Free pawn! Your queen also hits the knight.}
          6.Nf3 Qd8 {Queen goes home safe. You're a pawn up.}
          7.Qe2 Bxe4 {Trade off the knight.}
          8.Bxe4 Nf6 {Hit the bishop and keep developing.}` },
      { id: "c-t-ng5", ch: "Main line", trap: true, name: "5.Ng5 e6 6.Bd3?",
        pgn: `1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Bf5
          5.Ng5 {Beginners love this jump. Stay calm.}
          e6 {Guard f7 and open your other bishop.}
          6.Bd3 {Same mistake: the bishop blocks the d-file.}
          Qxd4 {Free pawn! Spot the pattern?}` },
      { id: "c-t-qf3", ch: "Main line", trap: true, name: "5.Qf3 e6 6.Bd3?",
        pgn: `1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Bf5
          5.Qf3 {Queen out early.}
          e6 {Solid. Now your other bishop can come out.}
          6.Bd3 {The d-file is blocked again.}
          Qxd4 {Free pawn! Third time, same trick.}` },
      { id: "c-t-bd3b", ch: "Main line", trap: true, name: "3.Bd3 ... 5.Bd3?",
        pgn: `1.e4 c6 2.d4 d5 3.Bd3 dxe4 4.Bxe4 Nf6
          5.Bd3 {Back to d3? Now d4 is loose.}
          Qxd4 {Free pawn. Same trick!}` },

      { id: "c-advance", ch: "Advance (3.e5)", name: "4.Nf3",
        pgn: `1.e4 c6 2.d4 d5 3.e5 {White grabs space.}
          Bf5 {Bishop out BEFORE e6.}
          4.Nf3 e6 {Now close the wall.}
          5.Be2 c5 {Hit d4! The key Caro move.}
          6.O-O Nc6 {More pressure on d4.}
          7.c3 cxd4 8.cxd4 Nge7 {This knight can hop to f5 and hit d4 again.}` },
      { id: "c-adv-bd3", ch: "Advance (3.e5)", name: "4.Bd3",
        pgn: `1.e4 c6 2.d4 d5 3.e5 Bf5
          4.Bd3 {White offers a bishop trade.}
          Bxd3 {Take it. Good trade for you.}
          5.Qxd3 e6 6.Nf3 c5 {Hit d4.}
          7.c3 Nc6 {Pile on d4. Next: Qb6.}` },
      { id: "c-bayonet", ch: "Advance (3.e5)", name: "4.Nc3 and g4",
        pgn: `1.e4 c6 2.d4 d5 3.e5 Bf5 4.Nc3 e6
          5.g4 {White chases your bishop.}
          Bg6 {Step back, still outside the wall.}
          6.Nge2 c5 {Pawns rushing on the side? Hit the center.}
          7.h4 h5 {Stop h5 from trapping your bishop.}
          8.Nf4 Bh7 {Safe on h7.}` },
      { id: "c-adv-g4", ch: "Advance (3.e5)", name: "4.g4",
        pgn: `1.e4 c6 2.d4 d5 3.e5 Bf5
          4.g4 {Kick the bishop right away.}
          Be4 {Sit on e4. Annoying for White.}
          5.f3 Bg6 {Back off. Still outside the wall.}
          6.h4 h5 {Stop the h-pawn. Your bishop is safe.}` },
      { id: "c-adv-f4", ch: "Advance (3.e5)", name: "4.f4",
        pgn: `1.e4 c6 2.d4 d5 3.e5 Bf5
          4.f4 {Big pawns, but slow.}
          e6 5.Nf3 c5 {Hit d4.}
          6.c3 Nc6 {Pile on d4. Next: Qb6.}` },
      { id: "c-t-adv-qf3", ch: "Advance (3.e5)", trap: true, name: "4.Qf3? Bxc2",
        pgn: `1.e4 c6 2.d4 d5 3.e5 Bf5
          4.Qf3 {The queen left d1. Who guards c2 now?}
          Bxc2 {Nobody! Free pawn.}
          5.Na3 Be4 {Hit the queen.}
          6.Qg3 Qb6 {Your queen hits b2 and d4. Pawn up.}` },

      { id: "c-exchange", ch: "Exchange (3.exd5)", name: "4.Bd3 ... 6.Bf4",
        pgn: `1.e4 c6 2.d4 d5 3.exd5 cxd5 {ALWAYS take back with the c-pawn first.}
          4.Bd3 Nc6 {Develop and hit d4.}
          5.c3 Nf6 6.Bf4 Bg4 {Bishop out before e6, like always.}
          7.Qb3 {White hits b7.}
          Qd7 {Guard b7.}
          8.Nd2 e6 9.Ngf3 Bxf3 {Trade off a defender.}
          10.Nxf3 Bd6 {Trade off White's good bishop next.}` },
      { id: "c-exch-nf3", ch: "Exchange (3.exd5)", name: "4.Bd3 ... 6.Nf3",
        pgn: `1.e4 c6 2.d4 d5 3.exd5 cxd5 4.Bd3 Nc6 5.c3 Nf6
          6.Nf3 Bg4 {Pin the knight to the queen.}
          7.O-O e6 8.Bf4 Bd6 {Offer a trade, then castle.}` },
      { id: "c-exch-bb5", ch: "Exchange (3.exd5)", name: "4.Bb5+",
        pgn: `1.e4 c6 2.d4 d5 3.exd5 cxd5
          4.Bb5+ {Check!}
          Bd7 {Block with the bishop.}
          5.Bxd7+ Nxd7 {Take back and develop at the same time.}
          6.Nf3 Ngf6 {Next: e6, Bd6, castle.}` },
      { id: "c-panov", ch: "Exchange (3.exd5)", name: "Panov (4.c4)",
        pgn: `1.e4 c6 2.d4 d5 3.exd5 cxd5 4.c4 {The Panov: White plays fast and sharp.}
          Nf6 5.Nc3 e6 6.Nf3 Be7 {Calm development.}
          7.cxd5 Nxd5 {Sit a knight on d5.}
          8.Bd3 Nc6 9.O-O O-O {Castled. Next: hit White's lonely d4 pawn.}` },

      { id: "c-2knights", ch: "Knights first", name: "2.Nc3 d5 3.Nf3",
        pgn: `1.e4 c6 2.Nc3 d5 3.Nf3 Bg4 {Pin the knight.}
          4.h3 Bxf3 {Take it before White gets tricks.}
          5.Qxf3 e6 {Your c6-d5-e6 wall keeps the queen quiet.}
          6.d4 Nf6 7.Bd3 dxe4 8.Nxe4 Nxe4 9.Qxe4 Nd7 {Easy development. Next: Nf6, Bd6.}` },
      { id: "c-2k-d3", ch: "Knights first", name: "2.Nc3 ... 6.d3",
        pgn: `1.e4 c6 2.Nc3 d5 3.Nf3 Bg4 4.h3 Bxf3 5.Qxf3 e6
          6.d3 Nd7 {Quiet White? Just develop.}
          7.g3 Ngf6 8.Bg2 Bc5 {Bishop out, then castle.}` },
      { id: "c-nf3-e5", ch: "Knights first", name: "2.Nf3 d5 3.e5",
        pgn: `1.e4 c6 2.Nf3 d5 3.e5 Bf5 {Bishop out, same as the Advance.}
          4.d4 e6 5.Be2 c5 {Hit d4. Same plan as always.}` },
      { id: "c-nf3-ne5", ch: "Knights first", name: "2.Nf3 d5 3.Ne5",
        pgn: `1.e4 c6 2.Nf3 d5 3.Ne5 {Knight jumps in early.}
          dxe4 {Take the pawn.}
          4.Bc4 e6 {Block the bishop's path to f7.}
          5.Qh5 g6 {Kick the queen.}
          6.Qe2 Nf6 {Develop. You're a pawn up.}` },
      { id: "c-nf3-d3", ch: "Knights first", name: "2.Nf3 d5 3.d3",
        pgn: `1.e4 c6 2.Nf3 d5 3.d3 dxe4 4.dxe4 Qxd1+ {Trade queens.}
          5.Kxd1 Nf6 {White's king can't castle now. Hit e4.}` },
      { id: "c-d3", ch: "Knights first", name: "2.d3",
        pgn: `1.e4 c6 2.d3 {Quiet move.}
          d5 3.Nd2 e5 {Take the center with BOTH pawns.}
          4.Ngf3 Bd6 5.g3 Nf6 6.Bg2 O-O {Castled with a big center.}` },

      { id: "c-qh5", ch: "Early queen & bishop", name: "2.Qh5 Nf6 3.Qe2",
        pgn: `1.e4 c6 2.Qh5 {Queen out on move 2. Punish it!}
          Nf6 {Hit the queen with a knight.}
          3.Qe2 e5 {The queen left, so grab the center.}
          4.Nf3 d5 {Two pawns in the middle. Great!}` },
      { id: "c-t-qh5-e5", ch: "Early queen & bishop", trap: true, name: "2.Qh5 Nf6 3.e5?",
        pgn: `1.e4 c6 2.Qh5 Nf6
          3.e5 {Hits your knight, but forgot the queen!}
          Nxh5 {Free queen!}` },
      { id: "c-t-qh5-qe5", ch: "Early queen & bishop", trap: true, name: "2.Qh5 Nf6 3.Qe5?",
        pgn: `1.e4 c6 2.Qh5 Nf6
          3.Qe5 {The queen goes even deeper.}
          d6 {Kick it again.}
          4.Qg3 Nxe4 {Free pawn, and now you hit the queen.}` },
      { id: "c-t-qh5-qh3", ch: "Early queen & bishop", trap: true, name: "2.Qh5 Nf6 3.Qh3?",
        pgn: `1.e4 c6 2.Qh5 Nf6
          3.Qh3 d5 {This opens your bishop's path to h3!}
          4.exd5 Bxh3 {Free queen!}` },
      { id: "c-qf3", ch: "Early queen & bishop", name: "2.Qf3 d5 3.e5",
        pgn: `1.e4 c6 2.Qf3 {Queen out early, eyeing f7.}
          d5 {Hit e4 and block Bc4 ideas.}
          3.e5 {Careful now!}
          e6 {NOT Bf5: the queen on f3 would eat it!}
          4.d4 c5 {Hit d4.}
          5.c3 Nc6 {Pile on d4.}` },
      { id: "c-qf3-x", ch: "Early queen & bishop", name: "2.Qf3 d5 3.exd5",
        pgn: `1.e4 c6 2.Qf3 d5 3.exd5 cxd5 {Pawn takes. Wall stays.}
          4.d4 Nc6 5.c3 Nf6 {Develop. White's queen is in the way.}` },
      { id: "c-t-qf3-bc4", ch: "Early queen & bishop", trap: true, name: "2.Qf3 d5 3.Bc4?",
        pgn: `1.e4 c6 2.Qf3 d5
          3.Bc4 {Going for Scholar's Mate.}
          dxc4 {Free bishop!}
          4.Qxf7+ {Is that queen protected? No!}
          Kxf7 {Free queen too!}` },
      { id: "c-bc4", ch: "Early queen & bishop", name: "2.Bc4 d5 3.exd5",
        pgn: `1.e4 c6 2.Bc4 {Bishop aims at f7.}
          d5 {Hit it!}
          3.exd5 cxd5 {Take back with the pawn. The bishop is attacked again.}
          4.Bb5+ Bd7 {Block the check.}
          5.Bxd7+ Nxd7 {Take back and develop.}` },
      { id: "c-bc4-bb3", ch: "Early queen & bishop", name: "2.Bc4 d5 3.Bb3",
        pgn: `1.e4 c6 2.Bc4 d5 3.Bb3 dxe4 {Free pawn.}
          4.Qh5 {Queen and bishop both aim at f7!}
          e6 {Block it. NOT Nf6: Qxf7+ wins.}
          5.Nc3 Nf6 {NOW the knight comes out and hits the queen.}
          6.Qe2 Nbd7 {Develop. Pawn up.}` },
      { id: "c-t-bc4-qh5", ch: "Early queen & bishop", trap: true, name: "2.Bc4 d5 3.Qh5?",
        pgn: `1.e4 c6 2.Bc4 d5
          3.Qh5 {Scholar's Mate try.}
          dxc4 {Take the bishop! Now f7 is safe.}
          4.Qxf7+ {No bishop behind it anymore...}
          Kxf7 {Free queen!}` },
    ],
  },
  {
    id: "staunton", name: "Staunton Gambit", side: "w", blurb: "1.d4 f5 2.e4: give a pawn, attack the king. Comes up when Black answers 1.d4 with 1...f5.",
    rules: [["🎁", "2.e4! Give a pawn to open lines fast."], ["📌", "Bg5 hits the f6 knight: the guard of e4."],
      ["🎯", "Win e4 back (Nxe4 or f3), then aim at the king."], ["👑", "Black's king is weak after ...f5. Look for Qh5+!"]],
    lines: [
      { id: "s-e6", ch: "Main line 4.Bg5", name: "4...e6",
        pgn: `1.d4 f5 {The Dutch: Black's f-pawn fights for e4.}
          2.e4 {The Staunton Gambit! Give a pawn, open lines.}
          fxe4 3.Nc3 {Hit e4 and develop.}
          Nf6 {Black guards e4.}
          4.Bg5 {Hit the knight that guards e4.}
          e6 5.Nxe4 {Pawn back! Even material, faster pieces.}
          Be7 6.Bxf6 {Take the defender.}
          Bxf6 7.Nf3 O-O 8.Bd3 {Bishop aims at h7, right at the king.}
          b6 9.Qe2 {Queen joins the attack.}
          Bb7 10.O-O-O {King safe on the queenside. Next: h4 and g4!}` },
      { id: "s-e6-d5", ch: "Main line 4.Bg5", name: "4...e6 ... 8...d5",
        pgn: `1.d4 f5 2.e4 fxe4 3.Nc3 Nf6 4.Bg5 e6 5.Nxe4 Be7 6.Bxf6 Bxf6 7.Nf3 O-O 8.Bd3
          d5 {Black kicks the knight.}
          9.Nxf6+ {Trade it off with check.}
          Qxf6 10.O-O c5 11.c3 {Keep d4 strong. Your bishop still aims at h7.}` },
      { id: "s-e6-b6", ch: "Main line 4.Bg5", name: "4...e6 ... 7...b6",
        pgn: `1.d4 f5 2.e4 fxe4 3.Nc3 Nf6 4.Bg5 e6 5.Nxe4 Be7 6.Bxf6 Bxf6 7.Nf3
          b6 8.Bd3 {Same setup every time: Bd3, Qe2, castle.}
          Bb7 9.Qe2 {Next: castle long, then push your kingside pawns.}` },
      { id: "s-nc6", ch: "Main line 4.Bg5", name: "4...Nc6",
        pgn: `1.d4 f5 2.e4 fxe4 3.Nc3 Nf6 4.Bg5 Nc6
          5.d5 {Kick the knight!}
          Ne5 6.Qd4 {Hit the knight AND e4.}
          Nf7 7.Bxf6 exf6 8.Nxe4 {Pawn back.}
          f5 9.Ng3 {Step back. Not Nc5? because Qe7+ forks!}` },
      { id: "s-nc6-g6", ch: "Main line 4.Bg5", name: "4...Nc6 ... 6...Ng6",
        pgn: `1.d4 f5 2.e4 fxe4 3.Nc3 Nf6 4.Bg5 Nc6 5.d5 Ne5 6.Qd4
          Ng6 7.h4 {Threat: h5, kicking the knight again.}` },
      { id: "s-g6", ch: "Main line 4.Bg5", name: "4...g6",
        pgn: `1.d4 f5 2.e4 fxe4 3.Nc3 Nf6 4.Bg5 g6
          5.h4 {Charge the h-pawn at the g6 wall.}
          Bg7 6.h5 O-O 7.hxg6 hxg6
          8.Bc4+ {Check! And your rook owns the open h-file.}` },
      { id: "s-t-g6", ch: "Main line 4.Bg5", trap: true, name: "4...g6 6...Nxh5? Rook sac",
        pgn: `1.d4 f5 2.e4 fxe4 3.Nc3 Nf6 4.Bg5 g6 5.h4 Bg7 6.h5
          Nxh5 {Black grabs the pawn...}
          7.Rxh5 {Rook sac!}
          gxh5 8.Qxh5+ {Check! Black's king is wide open.}` },
      { id: "s-c6", ch: "Main line 4.Bg5", name: "4...c6",
        pgn: `1.d4 f5 2.e4 fxe4 3.Nc3 Nf6 4.Bg5 c6
          5.f3 {Open the f-file for fast development.}
          exf3 6.Nxf3 e6 7.Bd3 {Aim at h7. Next: castle, then Qe1 to h4.}` },
      { id: "s-b6", ch: "Main line 4.Bg5", name: "4...b6",
        pgn: `1.d4 f5 2.e4 fxe4 3.Nc3 Nf6 4.Bg5 b6
          5.f3 {Same trick: open the f-file.}
          exf3 6.Nxf3 Bb7 7.Bd3 e6 8.O-O {Castle. Next: Ne5 and Qe1 to h4.}` },
      { id: "s-d6", ch: "Main line 4.Bg5", name: "4...d6",
        pgn: `1.d4 f5 2.e4 fxe4 3.Nc3 Nf6 4.Bg5 d6
          5.f3 exf3 6.Nxf3 {Fast pieces for one pawn.}
          e6 7.Bd3 {Aim at h7. Next: Qe2 and castle.}` },
      { id: "s-t-h6", ch: "Main line 4.Bg5", trap: true, name: "4...h6? Qh5+",
        pgn: `1.d4 f5 2.e4 fxe4 3.Nc3 Nf6 4.Bg5 h6
          5.Bxf6 exf6 6.Qh5+ {Check on the open diagonal!}
          g6 7.Qxg6+ {The h-pawn moved, so g6 is loose.}
          Ke7 8.Nd5+ {Knight check that also hits f6 and c7.}` },
      { id: "s-t-d5", ch: "Main line 4.Bg5", trap: true, name: "4...d5? Qh5+",
        pgn: `1.d4 f5 2.e4 fxe4 3.Nc3 Nf6 4.Bg5 d5
          5.Bxf6 exf6 6.Qh5+ g6 7.Qxd5 {Grab the loose d5 pawn.}
          Qxd5 8.Nxd5 {Threat: Nxc7+ and Nxf6+.}` },
      { id: "s-t-e5", ch: "Main line 4.Bg5", trap: true, name: "4...e5? The pin",
        pgn: `1.d4 f5 2.e4 fxe4 3.Nc3 Nf6 4.Bg5 e5
          5.dxe5 {The f6 knight is pinned to the queen!}
          Ng4 6.Bxd8 {The knight moved. Free queen!}` },

      { id: "s-t-3d5", ch: "Black's 3rd move", trap: true, name: "3...d5? Qh5+",
        pgn: `1.d4 f5 2.e4 fxe4 3.Nc3 d5
          4.Qh5+ {Check! The f-pawn is gone, so the king is open.}
          g6 5.Qxd5 {Free pawn.}
          Qxd5 6.Nxd5 {Threat: Nxc7+ fork!}` },
      { id: "s-t-3e5", ch: "Black's 3rd move", trap: true, name: "3...e5? Qh5+",
        pgn: `1.d4 f5 2.e4 fxe4 3.Nc3 e5
          4.Qh5+ g6 5.Qxe5+ {Check, and the h8 rook is next.}
          Qe7 6.Qxh8 {Free rook!}` },
      { id: "s-3g6", ch: "Black's 3rd move", name: "3...g6",
        pgn: `1.d4 f5 2.e4 fxe4 3.Nc3 g6 4.Nxe4 {Pawn back.}
          Bg7 5.h4 {Same idea: the h-pawn hits the g6 wall.}` },
      { id: "s-3e6", ch: "Black's 3rd move", name: "3...e6",
        pgn: `1.d4 f5 2.e4 fxe4 3.Nc3 e6 4.Nxe4 {Pawn back.}
          Nf6 5.Bd3 {Develop toward Black's king.}
          Be7 6.Nf3 {Next: castle and Qe2.}` },
      { id: "s-3c6", ch: "Black's 3rd move", name: "3...c6",
        pgn: `1.d4 f5 2.e4 fxe4 3.Nc3 c6 4.Nxe4 d5
          5.Ng5 {The knight eyes e6, f7 and h7.}
          Nf6 6.Bd3 Bg4 7.N1f3 {Black's kingside is full of holes.}` },

      { id: "s-d6x", ch: "Black says no", name: "2...d6",
        pgn: `1.d4 f5 2.e4 d6 {Black won't take.}
          3.exf5 {Then you take!}
          Bxf5 4.Bd3 {Offer a trade.}
          Bxd3 5.Qxd3 Nf6 6.Nf3 {Easy development, big center.}` },
      { id: "s-e6x", ch: "Black says no", name: "2...e6",
        pgn: `1.d4 f5 2.e4 e6 3.exf5 exf5 4.Bd3 {Aim at the f5 pawn.}
          Nf6 5.Nf3 {Castle next.}` },
      { id: "s-e5x", ch: "Black says no", name: "2...e5",
        pgn: `1.d4 f5 2.e4 e5 {Black hits back.}
          3.dxe5 fxe4 4.Nc3 {Hit e4.}
          Nc6 5.Nxe4 {Pawn up with a great center.}` },
      { id: "s-d5x", ch: "Black says no", name: "2...d5",
        pgn: `1.d4 f5 2.e4 d5 3.exd5 Qxd5
          4.Nc3 {Hit the queen with a knight.}
          Qa5 5.Nf3 Nf6 6.Bc4 {Fast development. Black's queen wasted time.}` },
      { id: "s-t-d5q", ch: "Black says no", trap: true, name: "2...d5 ... 4...Qxd4??",
        pgn: `1.d4 f5 2.e4 d5 3.exd5 Qxd5 4.Nc3
          Qxd4 {Black grabs a pawn...}
          5.Qxd4 {...but nothing protected the queen. Free queen!}` },
      { id: "s-nf6x", ch: "Black says no", name: "2...Nf6 3.e5 Nd5",
        pgn: `1.d4 f5 2.e4 Nf6 3.e5 {Kick the knight!}
          Nd5 4.c4 {Kick it again.}
          Nb6 5.c5 Nd5 6.Nc3 Nxc3 7.bxc3 {Big center. Black's knight wasted moves.}` },
      { id: "s-t-nf6", ch: "Black says no", trap: true, name: "2...Nf6 3.e5 Ne4? 4.f3",
        pgn: `1.d4 f5 2.e4 Nf6 3.e5 Ne4
          4.f3 {The knight has no safe squares!}
          Ng5 5.Bxg5 {Free knight.}` },
      { id: "s-t-g6x", ch: "Black says no", trap: true, name: "2...g6? Mate in 4",
        pgn: `1.d4 f5 2.e4 g6 3.exf5 gxf5 {Big mistake!}
          4.Qh5# {Checkmate!}` },
    ],
  },
  {
    id: "london", name: "London System", side: "w", blurb: "1.d4 and 2.Bf4: the same easy setup against almost anything. (1...f5? That's the Staunton.)",
    rules: [["📐", "Same setup every game: d4, Bf4, e3, Nf3, c3, Bd3, Nbd2, castle."], ["🏃", "Bishop OUT to f4 before e3, or it's stuck inside."],
      ["🛡️", "...Bd6 hits your bishop? Step back to g3. If they take, hxg3 opens your rook."], ["👀", "...Qb6 hits b2! Guard it with Qb3 or b3. Early on, Nc3 can punish it."]],
    lines: [
      { id: "l-main", ch: "Main line (1...d5)", name: "3...e6 4.Nf3 Bd6 5.Bg3",
        pgn: `1.d4 d5 {Black grabs the center too.}
          2.Bf4 {The London! Bishop out first, before e3 locks it in.}
          Nf6 3.e3 {Now e3 is fine: the bishop is already out.}
          e6 4.Nf3 Bd6 {Black offers to trade off your good bishop.}
          5.Bg3 {Step back and keep it.}
          O-O 6.Bd3 {Bishop aims at h7, right at the king.}
          c5 7.c3 {Keep d4 strong.}
          Nc6 8.Nbd2 {Setup done. Next: castle, then Ne5.}` },
      { id: "l-bxg3", ch: "Main line (1...d5)", name: "5...Bxg3 6.hxg3",
        pgn: `1.d4 d5 2.Bf4 Nf6 3.e3 e6 4.Nf3 Bd6 5.Bg3
          Bxg3 {Black trades anyway.}
          6.hxg3 {Take toward the middle. Your rook on h1 now sees the h-file.}
          O-O 7.Bd3 {Bishop and rook both aim at h7.}` },
      { id: "l-c5", ch: "Main line (1...d5)", name: "3...c5 4.c3 Nc6",
        pgn: `1.d4 d5 2.Bf4 Nf6 3.e3 c5 {Black hits d4.}
          4.c3 {Guard it with a pawn.}
          Nc6 5.Nd2 e6 6.Ngf3 Bd6
          7.Bg3 {Same trick: step back.}
          O-O 8.Bd3 {Same setup as always.}` },
      { id: "l-e6", ch: "Main line (1...d5)", name: "2...e6 3.e3 Bd6",
        pgn: `1.d4 d5 2.Bf4 e6 3.e3 Bd6 {Bishop trade offer, early.}
          4.Bg3 {Step back.}
          Nf6 5.Nf3 {Back in the usual setup.}` },
      { id: "l-qb6", ch: "Main line (1...d5)", name: "4...Qb6 5.Qb3 Qxb3",
        pgn: `1.d4 d5 2.Bf4 Nf6 3.e3 c5 4.c3
          Qb6 {The queen hits b2.}
          5.Qb3 {Guard it and offer a trade.}
          Qxb3 6.axb3 {Your rook gets the open a-file.}
          Nc6 7.Nf3 {No queens, and your rook has the a-file. You're a bit better.}` },
      { id: "l-qb6c4", ch: "Main line (1...d5)", name: "4...Qb6 5.Qb3 c4",
        pgn: `1.d4 d5 2.Bf4 Nf6 3.e3 c5 4.c3 Qb6 5.Qb3
          c4 {Black kicks the queen.}
          6.Qc2 {Step back. Black's queen got nothing. Next: Nd2, Ngf3.}` },
      { id: "l-nc6", ch: "Main line (1...d5)", name: "2...Nc6 3.e3 Nb4",
        pgn: `1.d4 d5 2.Bf4 Nc6 3.e3
          Nb4 {The knight eyes c2.}
          4.a3 {Kick it. Your queen already guards c2.}
          Nc6 5.c4 {Hit the center. Black lost two moves.}` },
      { id: "l-bf5", ch: "Copycat bishops", name: "2...Bf5 3.e3 e6 4.Bd3",
        pgn: `1.d4 d5 2.Bf4 Bf5 {Black copies you.}
          3.e3 e6 4.Bd3 {Offer the bishop trade.}
          Bxd3 5.cxd3 {Take with the pawn. It guards e4 and opens the c-file.}
          Nf6 6.Nf3 {Easy game.}` },
      { id: "l-nf6bf5", ch: "Copycat bishops", name: "3...Bf5 4.Bd3",
        pgn: `1.d4 d5 2.Bf4 Nf6 3.e3 Bf5
          4.Bd3 {Same answer: offer the trade.}
          Bxd3 5.cxd3 {Pawn takes.}
          e6 6.Nf3` },
      { id: "l-bg4", ch: "Copycat bishops", name: "3...Bg4 4.f3 chase it",
        pgn: `1.d4 d5 2.Bf4 Nf6 3.e3 Bg4 {Bishop out early.}
          4.f3 {Kick it.}
          Bf5 5.g4 {Kick it again!}
          Bg6 6.h4 {Threat: h5, trapping the bishop.}
          h6 7.h5 Bh7 {It escaped, but you own the kingside. Next: c4 and Nc3.}` },
      { id: "l-t-bg4", ch: "Copycat bishops", trap: true, name: "3...Bg4 ... 6...e6? 7.h5",
        pgn: `1.d4 d5 2.Bf4 Nf6 3.e3 Bg4 4.f3 Bh5 5.g4 Bg6 6.h4
          e6 {Black forgets about the bishop...}
          7.h5 {Trapped! The bishop has no squares. Free piece.}` },
      { id: "l-c5qb6", ch: "Early queen (...Qb6)", name: "2...c5 3.e3 Qb6 4.Nc3",
        pgn: `1.d4 d5 2.Bf4 c5 3.e3 Qb6 {The queen hits b2 early.}
          4.Nc3 {Let it take. The d5 pawn is loose.}
          Nf6 5.Nb5 {Threat: Nc7+, forking king and rook.}
          Na6 6.c3 {Black had to guard c7. You're a bit better.}` },
      { id: "l-t-qxb2", ch: "Early queen (...Qb6)", trap: true, name: "4...Qxb2? 5.Nxd5",
        pgn: `1.d4 d5 2.Bf4 c5 3.e3 Qb6 4.Nc3
          Qxb2 {Black grabs the pawn...}
          5.Nxd5 {Take the loose pawn! Threats: Nc7+ and Rb1.}
          Na6 {Black guards c7.}
          6.Bxa6 {Take the guard.}
          bxa6 7.Rb1 {Hit the queen. Next: Nc7+ forks the king and rook.}` },
      { id: "l-kid", ch: "1...Nf6", name: "2...g6 (King's Indian)",
        pgn: `1.d4 Nf6 2.Bf4 g6 3.e3 Bg7 4.Nf3 O-O
          5.Be2 {Simple: bishop out, castle next.}
          d6 6.h3 {A home for your bishop on h2 if ...Nh5 comes.}
          Nbd7 7.O-O {Castle. Next: c3 and Nbd2.}` },
      { id: "l-nf6e6", ch: "1...Nf6", name: "2...e6 3.e3 c5",
        pgn: `1.d4 Nf6 2.Bf4 e6 3.e3 c5 4.c3 {Guard d4.}
          Nc6 5.Nd2 d5 6.Ngf3 Bd6 7.Bg3 O-O 8.Bd3 {The same London setup again.}` },
      { id: "l-t-e5", ch: "1...Nf6", trap: true, name: "2...d6 3.e3 e5? Free pawn",
        pgn: `1.d4 Nf6 2.Bf4 d6 3.e3
          e5 {Black pushes into your bishop...}
          4.dxe5 dxe5 5.Qxd8+ {Trade queens with check.}
          Kxd8 6.Bxe5 {Free pawn, and Black's king can't castle.}` },
      { id: "l-t-d6", ch: "Other first moves", trap: true, name: "1...d6 2.Bf4 e5? Free pawn",
        pgn: `1.d4 d6 2.Bf4 e5 {Same mistake, one move earlier.}
          3.dxe5 dxe5 4.Qxd8+ Kxd8 5.Bxe5 {Free pawn, no castling for Black.}` },
      { id: "l-c6", ch: "Other first moves", name: "1...c6 2.Bf4 Qb6 3.b3",
        pgn: `1.d4 c6 2.Bf4 Qb6 {The queen hits b2 already.}
          3.b3 {Guard it with a pawn. Done.}
          d5 4.e3 Bf5 5.Nf3 {A normal London.}` },
      { id: "l-englund", ch: "Other first moves", name: "1...e5 (Englund Gambit)",
        pgn: `1.d4 e5 {A gambit: Black gives a pawn.}
          2.dxe5 Nc6 3.Nf3 Qe7 {The queen wants to hit e5, or b2 with check.}
          4.Nc3 {Develop. Now ...Qb4 isn't check.}
          Nxe5 5.Bf4 {Hit the knight.}
          Nxf3+ 6.gxf3 {Not exf3: Black's queen pins that pawn. You're better.}` },
      { id: "l-t-englund", ch: "Other first moves", trap: true, name: "1...e5 ... 5...Qxb2? 7.Nb5",
        pgn: `1.d4 e5 2.dxe5 Nc6 3.Nf3 Qe7 4.Nc3
          Qb4 5.Bd2 {Guard the knight.}
          Qxb2 {Black grabs b2...}
          6.Rb1 {Hit the queen.}
          Qa3 7.Nb5 {Hit it again, and threaten Nxc7+!}
          Qxa2 8.Nxc7+ {Fork!}
          Kd8 9.Nxa8 {Free rook.}` },
    ],
  },
];
