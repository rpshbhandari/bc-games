namespace RupeshBhandari.BCGames;

/// <summary>
/// The games in this app. new-game.sh adds a value above the marker line.
/// Existing scores rely on these ordinals: never renumber a value.
/// </summary>
enum 80500 "BC Game"
{
    Extensible = false;

    value(0; "2048") { Caption = '2048'; }
    value(1; "Warehouse Rush") { Caption = 'Warehouse Rush'; }
    value(2; Reconcile) { Caption = 'Reconcile'; }
    value(3; "Posting Sprint") { Caption = 'Posting Sprint'; }
    value(4; "Cycle Count") { Caption = 'Cycle Count'; }
    value(5; "Due Date") { Caption = 'Due Date'; }
    value(6; "Apply Entries") { Caption = 'Apply Entries'; }
    // new-game.sh: enum values above this line
}
