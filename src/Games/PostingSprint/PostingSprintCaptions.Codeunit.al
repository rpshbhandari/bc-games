namespace RupeshBhandari.BCGames;

/// <summary>Every text the game shows. Keys match data-caption attributes and Game.caption() calls.</summary>
codeunit 80504 "PostingSprint Captions"
{
    procedure Get() Captions: JsonObject
    begin
        Captions.Add('title', TitleLbl);
        Captions.Add('score', ScoreLbl);
        Captions.Add('best', BestLbl);
        Captions.Add('streak', StreakLbl);
        Captions.Add('debit', DebitLbl);
        Captions.Add('credit', CreditLbl);
        Captions.Add('asset', AssetLbl);
        Captions.Add('expense', ExpenseLbl);
        Captions.Add('liability', LiabilityLbl);
        Captions.Add('equity', EquityLbl);
        Captions.Add('revenue', RevenueLbl);
        Captions.Add('increase', IncreaseLbl);
        Captions.Add('decrease', DecreaseLbl);
        Captions.Add('intro', IntroLbl);
        Captions.Add('rule', RuleLbl);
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
        TitleLbl: Label 'Posting Sprint';
        ScoreLbl: Label 'Score';
        BestLbl: Label 'Best';
        StreakLbl: Label 'Streak';
        DebitLbl: Label 'Debit';
        CreditLbl: Label 'Credit';
        AssetLbl: Label 'Asset';
        ExpenseLbl: Label 'Expense';
        LiabilityLbl: Label 'Liability';
        EquityLbl: Label 'Equity';
        RevenueLbl: Label 'Revenue';
        IncreaseLbl: Label 'increase %1', Comment = '%1 = an amount';
        DecreaseLbl: Label 'decrease %1', Comment = '%1 = an amount';
        IntroLbl: Label 'Journal lines are falling toward the ledger. Post each one to the right side before it lands. Three bad postings and the auditors arrive.';
        RuleLbl: Label 'Debit: assets and expenses going up; liabilities, equity and revenue going down. Credit: the opposite.';
        ClickToPlayLbl: Label 'Click here or press an arrow key to start';
        PausedLbl: Label 'Paused';
        GameOverLbl: Label 'The auditors are here';
        FinalScoreLbl: Label 'You scored %1 with %2 correct postings', Comment = '%1 = score, %2 = number of correct postings';
        PlayAgainLbl: Label 'Play again';
        ControlsLbl: Label 'Left arrow or A posts to Debit, right arrow or D posts to Credit. You can also click the sides. P to pause.';
        HowToPlayLbl: Label 'GOAL: Post each falling journal line to the correct side before it lands.\\1. Left arrow or A posts to Debit. Right arrow or D posts to Credit. You can also click the sides.\2. You always post the lowest line.\\THE RULE:\Asset or Expense increase: Debit. Decrease: Credit.\Liability, Equity or Revenue increase: Credit. Decrease: Debit.\\POINTS: 10 times your streak (up to x5) for each correct posting.\A wrong side or a line that lands costs a heart. Lose 3 and the auditors end the game.\Lines fall faster as you go.', Comment = 'Shown in a message. Each backslash is a line break.';
}
