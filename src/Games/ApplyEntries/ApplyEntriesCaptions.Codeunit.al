namespace RupeshBhandari.BCGames;

/// <summary>Every text the game shows. Keys match data-caption attributes and Game.caption() calls.</summary>
codeunit 80507 "ApplyEntries Captions"
{
    procedure Get() Captions: JsonObject
    begin
        Captions.Add('title', TitleLbl);
        Captions.Add('score', ScoreLbl);
        Captions.Add('best', BestLbl);
        Captions.Add('round', RoundLbl);
        Captions.Add('payment', PaymentLbl);
        Captions.Add('applied', AppliedLbl);
        Captions.Add('remaining', RemainingLbl);
        Captions.Add('balanced', BalancedLbl);
        Captions.Add('timeUp', TimeUpLbl);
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
        TitleLbl: Label 'Apply Entries';
        ScoreLbl: Label 'Score';
        BestLbl: Label 'Best';
        RoundLbl: Label 'Round';
        PaymentLbl: Label 'Payment received';
        AppliedLbl: Label 'Applied';
        RemainingLbl: Label 'Remaining';
        BalancedLbl: Label 'Fully applied! +%1', Comment = '%1 = points earned';
        TimeUpLbl: Label 'Time''s up: these invoices matched';
        IntroLbl: Label 'A customer payment has arrived. Pick the open invoices that add up to exactly the payment amount before time runs out. Each round has more invoices and less time. Miss three payments and the round is over.';
        ClickToPlayLbl: Label 'Click here or press Enter to start';
        PausedLbl: Label 'Paused';
        GameOverLbl: Label 'Unapplied payments piled up';
        FinalScoreLbl: Label 'You scored %1 and applied %2 payments', Comment = '%1 = score, %2 = payments applied';
        PlayAgainLbl: Label 'Play again';
        ControlsLbl: Label 'Click an invoice or press its number (1-9, 0) to apply or unapply it. Backspace clears. P to pause.';
        HowToPlayLbl: Label 'GOAL: Pick open invoices that add up to exactly the payment received.\\1. The payment amount is at the top. Applied shows the total you picked; Remaining shows what is left.\2. Click an invoice, or press its number (1 to 9, and 0 for the tenth), to apply it. Do it again to take it off. Backspace takes all off.\3. When Applied equals the payment exactly, it is fully applied. Any combination that adds up counts.\\POINTS: 50, plus 5 per second left, plus 10 times the round number.\If time runs out you lose a heart and the right invoices are shown in green. Lose 3 and the game ends.\Each round has more invoices and less time.\\TIP: Start with the biggest invoice that fits, then check the cents.', Comment = 'Shown in a message. Each backslash is a line break.';
}
