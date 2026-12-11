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
}
