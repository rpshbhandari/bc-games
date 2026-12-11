namespace RupeshBhandari.BCGames.__GAME_ID__;

/// <summary>Every text the game shows. Keys match data-caption attributes and Game.caption() calls.</summary>
codeunit __ID_NEXT__ "__GAME_ID__ Captions"
{
    procedure Get() Captions: JsonObject
    begin
        Captions.Add('title', TitleLbl);
        Captions.Add('score', ScoreLbl);
        Captions.Add('best', BestLbl);
        Captions.Add('time', TimeLbl);
        Captions.Add('clickToPlay', ClickToPlayLbl);
        Captions.Add('paused', PausedLbl);
        Captions.Add('gameOver', GameOverLbl);
        Captions.Add('finalScore', FinalScoreLbl);
        Captions.Add('playAgain', PlayAgainLbl);
        Captions.Add('controls', ControlsLbl);
    end;

    var
        TitleLbl: Label '__GAME_TITLE__';
        ScoreLbl: Label 'Score';
        BestLbl: Label 'Best';
        TimeLbl: Label 'Time';
        ClickToPlayLbl: Label 'Click here to play';
        PausedLbl: Label 'Paused';
        GameOverLbl: Label 'Game over';
        FinalScoreLbl: Label 'You scored %1', Comment = '%1 = the final score';
        PlayAgainLbl: Label 'Play again';
        ControlsLbl: Label 'Arrow keys or WASD to move, P to pause';
}
