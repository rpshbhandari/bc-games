namespace RupeshBhandari.BCGames;

/// <summary>Every text the game shows. Keys match data-caption attributes and Game.caption() calls.</summary>
codeunit 80503 "Reconcile Captions"
{
    procedure Get() Captions: JsonObject
    begin
        Captions.Add('title', TitleLbl);
        Captions.Add('score', ScoreLbl);
        Captions.Add('best', BestLbl);
        Captions.Add('round', RoundLbl);
        Captions.Add('streak', StreakLbl);
        Captions.Add('time', TimeLbl);
        Captions.Add('bank', BankLbl);
        Captions.Add('ledger', LedgerLbl);
        Captions.Add('intro', IntroLbl);
        Captions.Add('clickToPlay', ClickToPlayLbl);
        Captions.Add('paused', PausedLbl);
        Captions.Add('balanced', BalancedLbl);
        Captions.Add('roundBonus', RoundBonusLbl);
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
        TitleLbl: Label 'Reconcile';
        ScoreLbl: Label 'Score';
        BestLbl: Label 'Best';
        RoundLbl: Label 'Round';
        StreakLbl: Label 'Streak';
        TimeLbl: Label 'Time';
        BankLbl: Label 'Bank';
        LedgerLbl: Label 'Ledger';
        IntroLbl: Label 'Turn over two cards to match each bank statement line with its ledger entry. Watch out for look-alike amounts: a wrong match costs time, a run of right ones multiplies your points.';
        ClickToPlayLbl: Label 'Click here or press Space to start';
        PausedLbl: Label 'Paused';
        BalancedLbl: Label 'Books balanced!';
        RoundBonusLbl: Label 'Round bonus +%1', Comment = '%1 = bonus points';
        GameOverLbl: Label 'Period closed';
        FinalScoreLbl: Label 'You scored %1 and balanced %2 rounds', Comment = '%1 = score, %2 = rounds completed';
        PlayAgainLbl: Label 'Play again';
        ControlsLbl: Label 'Click a card, or use the arrow keys and Space. P to pause.';
        HowToPlayLbl: Label 'GOAL: Match every bank statement line with the ledger entry for the same amount before time runs out.\\1. Click a card, or use the arrow keys and Space, to turn it over. Turn over two.\2. A Bank card and a Ledger card with the same amount are a match and stay face up.\3. Each match scores 10 times your streak. Matches in a row raise the streak up to x5.\4. A wrong pair turns back over, resets the streak and costs 3 seconds.\5. Clear the board for a bonus, 20 more seconds and a bigger board.\\You start with 60 seconds. The game ends when the clock reaches zero.\\TIP: Look-alike amounts (1,250.00 and 1,520.00) are there to trick you. Read every digit.', Comment = 'Shown in a message. Each backslash is a line break.';
}
