namespace RupeshBhandari.BCGames;

/// <summary>The app's start page: one button per game and the scores of all games.</summary>
page 80500 "BC Games"
{
    PageType = Card;
    Caption = 'BC Games';
    UsageCategory = Tasks;
    ApplicationArea = All;
    AdditionalSearchTerms = 'game,games,play,arcade';
    Editable = false;

    layout
    {
        area(Content)
        {
            part(AllScores; "BC Game Leaderboard")
            {
                ApplicationArea = All;
                Caption = 'Top Scores, All Games';
            }
        }
    }

    actions
    {
        area(Processing)
        {
            action(Play2048)
            {
                Caption = '2048';
                ToolTip = 'Slide and merge tiles to reach 2048.';
                Image = NumberGroup;
                ApplicationArea = All;
                RunObject = page "Game 2048";
            }
            action(PlayWarehouseRush)
            {
                Caption = 'Warehouse Rush';
                ToolTip = 'Drive a forklift, pick items and ship sales orders before they expire.';
                Image = Shipment;
                ApplicationArea = All;
                RunObject = page "Warehouse Rush Game";
            }
            action(PlayReconcile)
            {
                Caption = 'Reconcile';
                ToolTip = 'Match bank statement lines to ledger entries before the period closes.';
                Image = Reconcile;
                ApplicationArea = All;
                RunObject = page "Reconcile Game";
            }
            action(PlayPostingSprint)
            {
                Caption = 'Posting Sprint';
                ToolTip = 'Post falling journal lines to Debit or Credit before they hit the ledger.';
                Image = PostingEntries;
                ApplicationArea = All;
                RunObject = page "Posting Sprint Game";
            }
            action(PlayCycleCount)
            {
                Caption = 'Cycle Count';
                ToolTip = 'Count the items in each warehouse bin before it closes.';
                Image = CalculateInventory;
                ApplicationArea = All;
                RunObject = page "Cycle Count Game";
            }
            action(PlayDueDate)
            {
                Caption = 'Due Date';
                ToolTip = 'Collect invoices right on their due date, rhythm-game style.';
                Image = Payment;
                ApplicationArea = All;
                RunObject = page "Due Date Game";
            }
            action(PlayApplyEntries)
            {
                Caption = 'Apply Entries';
                ToolTip = 'Apply open invoices that add up to exactly the payment received.';
                Image = ApplyEntries;
                ApplicationArea = All;
                RunObject = page "Apply Entries Game";
            }
            // new-game.sh: actions above this line
        }
        area(Promoted)
        {
            group(Category_Play)
            {
                Caption = 'Play';

                actionref(Play2048_Promoted; Play2048) { }
                actionref(PlayWarehouseRush_Promoted; PlayWarehouseRush) { }
                actionref(PlayReconcile_Promoted; PlayReconcile) { }
                actionref(PlayPostingSprint_Promoted; PlayPostingSprint) { }
                actionref(PlayCycleCount_Promoted; PlayCycleCount) { }
                actionref(PlayDueDate_Promoted; PlayDueDate) { }
                actionref(PlayApplyEntries_Promoted; PlayApplyEntries) { }
                // new-game.sh: actionrefs above this line
            }
        }
    }
}
