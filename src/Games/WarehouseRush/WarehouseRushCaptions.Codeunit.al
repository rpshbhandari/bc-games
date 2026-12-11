namespace RupeshBhandari.BCGames;

/// <summary>Every text the game shows. Keys match data-caption attributes and Game.caption() calls.</summary>
codeunit 80502 "WarehouseRush Captions"
{
    procedure Get() Captions: JsonObject
    begin
        Captions.Add('title', TitleLbl);
        Captions.Add('score', ScoreLbl);
        Captions.Add('best', BestLbl);
        Captions.Add('shipped', ShippedLbl);
        Captions.Add('orders', OrdersLbl);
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
        TitleLbl: Label 'Warehouse Rush';
        ScoreLbl: Label 'Score';
        BestLbl: Label 'Best';
        ShippedLbl: Label 'Shipped';
        OrdersLbl: Label 'Sales orders';
        IntroLbl: Label 'Drive into a shelf to pick an item, then drive into the yellow dock to ship. Fill each order before its time runs out. Three late orders and the warehouse closes.';
        ClickToPlayLbl: Label 'Click here or press an arrow key to start';
        PausedLbl: Label 'Paused';
        GameOverLbl: Label 'Warehouse closed';
        FinalScoreLbl: Label 'You scored %1 and shipped %2 orders', Comment = '%1 = score, %2 = number of orders shipped';
        PlayAgainLbl: Label 'Play again';
        ControlsLbl: Label 'Arrow keys or WASD to drive, Space to put back the last item, P to pause';
        HowToPlayLbl: Label 'GOAL: Ship every sales order before its timer runs out.\\SCREEN: Brown blocks are shelves; the shape on a shelf is the item it holds (blue circle, orange square, green triangle, purple diamond, red hexagon). The yellow strip on the right is the shipping dock. The blue forklift is you. Each order card on the right lists the items wanted and has a shrinking timer bar.\\1. Drive with the arrow keys or W A S D.\2. To pick an item, drive INTO its shelf: keep pushing toward it. Each push takes one more. You carry up to 3.\3. Drive INTO the yellow dock to ship. Each item goes to the oldest order that needs it.\4. An order is done when all its items are delivered. Partial deliveries count.\5. Space puts back the last item you picked.\\POINTS: 10 per item, plus 25 and 2 per second left for each finished order.\An order that runs out of time costs a heart. Lose 3 and the game ends.\\TIP: Load items for two orders in one trip, and serve red (urgent) cards first.', Comment = 'Shown in a message. Each backslash is a line break.';
}
