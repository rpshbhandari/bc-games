namespace RupeshBhandari.BCGames;

page 80501 "BC Game Leaderboard"
{
    PageType = ListPart;
    SourceTable = "BC Game Score";
    SourceTableView = sorting(Score) order(descending);
    Caption = 'Top Scores';
    Editable = false;

    layout
    {
        area(Content)
        {
            repeater(Scores)
            {
                field(Game; Rec.Game) { ApplicationArea = All; }
                field("User ID"; Rec."User ID") { ApplicationArea = All; }
                field(Score; Rec.Score) { ApplicationArea = All; Style = StrongAccent; }
                field(Detail; Rec.Detail) { ApplicationArea = All; Visible = false; }
                field("Played At"; Rec."Played At") { ApplicationArea = All; }
            }
        }
    }
}
