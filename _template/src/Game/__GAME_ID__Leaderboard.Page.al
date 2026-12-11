namespace RupeshBhandari.BCGames.__GAME_ID__;

page __ID_NEXT__ "__GAME_ID__ Leaderboard"
{
    PageType = ListPart;
    SourceTable = "__GAME_ID__ Score";
    SourceTableView = sorting(Score) order(descending);
    Caption = 'Top Scores';
    Editable = false;

    layout
    {
        area(Content)
        {
            repeater(Scores)
            {
                field("User ID"; Rec."User ID") { ApplicationArea = All; }
                field(Score; Rec.Score) { ApplicationArea = All; Style = StrongAccent; }
                field("Played At"; Rec."Played At") { ApplicationArea = All; }
            }
        }
    }
}
