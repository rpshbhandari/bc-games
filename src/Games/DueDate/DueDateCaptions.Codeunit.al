namespace RupeshBhandari.BCGames;

/// <summary>Every text the game shows. Keys match data-caption attributes and Game.caption() calls.</summary>
codeunit 80506 "DueDate Captions"
{
    procedure Get() Captions: JsonObject
    begin
        Captions.Add('title', TitleLbl);
        Captions.Add('score', ScoreLbl);
        Captions.Add('best', BestLbl);
        Captions.Add('streak', StreakLbl);
        Captions.Add('cash', CashLbl);
        Captions.Add('today', TodayLbl);
        Captions.Add('perfect', PerfectLbl);
        Captions.Add('good', GoodLbl);
        Captions.Add('early', EarlyLbl);
        Captions.Add('overdue', OverdueLbl);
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
        TitleLbl: Label 'Due Date';
        ScoreLbl: Label 'Score';
        BestLbl: Label 'Best';
        StreakLbl: Label 'Streak';
        CashLbl: Label 'Cash';
        TodayLbl: Label 'Today';
        PerfectLbl: Label 'On the day!';
        GoodLbl: Label 'Collected';
        EarlyLbl: Label 'Too early';
        OverdueLbl: Label 'Overdue!';
        IntroLbl: Label 'Invoices slide toward today. Press the key of their row the moment they reach the blue zone to collect the payment. Spot on earns most; overdue invoices drain your cash. Run out of cash and the business goes under.';
        ClickToPlayLbl: Label 'Click here or press Space to start';
        PausedLbl: Label 'Paused';
        GameOverLbl: Label 'Out of cash';
        FinalScoreLbl: Label 'You scored %1 and collected %2 invoices', Comment = '%1 = score, %2 = invoices collected';
        PlayAgainLbl: Label 'Play again';
        ControlsLbl: Label 'Rows: J, K, L (or 1, 2, 3). Press when an invoice is in the Today zone. P to pause.';
        HowToPlayLbl: Label 'GOAL: Collect each invoice when it reaches the blue Today zone.\\1. Invoices slide from right to left in three rows.\2. Press the row key when an invoice is inside the blue zone: J (or 1) top, K (or 2) middle, L (or 3) bottom.\3. In the middle of the zone: 30 points. Anywhere in the zone: 15 points. Both give back some cash.\4. Pressing when nothing is in the zone costs a little cash. An invoice that slides past is overdue and costs a lot.\5. Collections in a row multiply your points, up to x4.\\The Cash bar is your life. When it is empty the game ends.\\TIP: Keep your fingers on J, K and L and watch the zone, not the right side.', Comment = 'Shown in a message. Each backslash is a line break.';
}
