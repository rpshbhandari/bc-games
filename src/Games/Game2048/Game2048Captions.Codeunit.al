namespace RupeshBhandari.BCGames;

/// <summary>Every text the game shows. Keys match data-caption attributes and caption() calls in game.js.</summary>
codeunit 80501 "Game2048 Captions"
{
    procedure Get() Captions: JsonObject
    begin
        Captions.Add('title', TitleLbl);
        Captions.Add('score', ScoreLbl);
        Captions.Add('best', BestLbl);
        Captions.Add('controls', ControlsLbl);
        Captions.Add('undo', UndoLbl);
        Captions.Add('clickToPlay', ClickToPlayLbl);
        Captions.Add('gameOver', GameOverLbl);
        Captions.Add('reached', ReachedLbl);
        Captions.Add('tryAgain', TryAgainLbl);
    end;

    /// <summary>The rules, shown by the page's How to Play action. '\' is a line break in a Message.</summary>
    procedure HowToPlay(): Text
    begin
        exit(HowToPlayLbl);
    end;

    var
        TitleLbl: Label '2048', Locked = true;
        ScoreLbl: Label 'Score';
        BestLbl: Label 'Best';
        ControlsLbl: Label 'Arrow keys or WASD to move, Ctrl+Z to undo';
        UndoLbl: Label 'Undo';
        ClickToPlayLbl: Label 'Click the board to play';
        GameOverLbl: Label 'Game over!';
        ReachedLbl: Label 'You reached %1!', Comment = '%1 = the highest tile, e.g. 2048';
        TryAgainLbl: Label 'Try again';
        HowToPlayLbl: Label 'GOAL: Merge tiles to make a 2048 tile, then keep going.\\1. Click the board, then slide all tiles with the arrow keys or W A S D.\2. Two tiles with the same number merge into one with double the value, and you score that value.\3. After every move a new 2 (sometimes a 4) appears.\4. Ctrl+Z or Undo takes back a move, up to 20 moves.\\The game ends when the board is full and no neighbouring tiles match.\\TIP: Keep your biggest tile in a corner and build toward it.', Comment = 'Shown in a message. Each backslash is a line break.';
}
