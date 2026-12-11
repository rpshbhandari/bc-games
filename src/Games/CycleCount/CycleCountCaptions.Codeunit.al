namespace RupeshBhandari.BCGames;

/// <summary>Every text the game shows. Keys match data-caption attributes and Game.caption() calls.</summary>
codeunit 80505 "CycleCount Captions"
{
    procedure Get() Captions: JsonObject
    begin
        Captions.Add('title', TitleLbl);
        Captions.Add('score', ScoreLbl);
        Captions.Add('best', BestLbl);
        Captions.Add('counted', CountedLbl);
        Captions.Add('countAll', CountAllLbl);
        Captions.Add('countOnly', CountOnlyLbl);
        Captions.Add('howMany', HowManyLbl);
        Captions.Add('correct', CorrectLbl);
        Captions.Add('wrong', WrongLbl);
        Captions.Add('intro', IntroLbl);
        Captions.Add('clickToPlay', ClickToPlayLbl);
        Captions.Add('paused', PausedLbl);
        Captions.Add('gameOver', GameOverLbl);
        Captions.Add('finalScore', FinalScoreLbl);
        Captions.Add('playAgain', PlayAgainLbl);
        Captions.Add('controls', ControlsLbl);
    end;

    /// <summary>The rules, shown by the page's How to Play action. '\' is a line break in a Message.</summary>
    procedure HowToPlay(): Text
    begin
        exit(HowToPlayLbl);
    end;

    var
        TitleLbl: Label 'Cycle Count';
        ScoreLbl: Label 'Score';
        BestLbl: Label 'Best';
        CountedLbl: Label 'Bins counted';
        CountAllLbl: Label 'Count every item in the bin';
        CountOnlyLbl: Label 'Count only these:';
        HowManyLbl: Label 'How many? Type the number, then Enter';
        CorrectLbl: Label 'Correct! +%1', Comment = '%1 = points earned';
        WrongLbl: Label 'Off! There were %1', Comment = '%1 = the right count';
        IntroLbl: Label 'Each bin opens for a moment. Count what you see, then type the number and press Enter. Bins get fuller and faster, and later you count only one kind of item. Three wrong counts and the auditor stops the count.';
        ClickToPlayLbl: Label 'Click here or press Enter to start';
        PausedLbl: Label 'Paused';
        GameOverLbl: Label 'Inventory adjusted';
        FinalScoreLbl: Label 'You scored %1 and counted %2 bins right', Comment = '%1 = score, %2 = bins counted correctly';
        PlayAgainLbl: Label 'Play again';
        ControlsLbl: Label 'Number keys to type the count, Backspace to fix it, Enter to confirm. P to pause.';
        HowToPlayLbl: Label 'GOAL: Count the items in each bin correctly.\\1. The top line says what to count: every item, or only one shape.\2. The bin opens for a moment, then closes.\3. Type the number with the number keys and press Enter. Backspace fixes a typo. You have 7 seconds.\\POINTS: 10, plus 2 per item, plus 2 per second left.\A wrong count, or no answer, costs a heart and shows you the bin again. Lose 3 and the game ends.\Bins get fuller and open for less time. Later you count only one shape among others.\\TIP: Count in groups of two or three.', Comment = 'Shown in a message. Each backslash is a line break.';
}
