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
}
