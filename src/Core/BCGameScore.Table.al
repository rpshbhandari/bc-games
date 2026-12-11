namespace RupeshBhandari.BCGames;

/// <summary>
/// One row per finished game, for every game in the app.
/// Fields 1-5 are the old "Leaderboard 2048" fields, so 2048 scores carry over.
/// </summary>
table 80500 "BC Game Score"
{
    Caption = 'Game Score';
    DataClassification = CustomerContent;
    LookupPageId = "BC Game Leaderboard";
    DrillDownPageId = "BC Game Leaderboard";

    fields
    {
        field(1; "Entry No."; Integer)
        {
            Caption = 'Entry No.';
            AutoIncrement = true;
        }
        field(2; "User ID"; Code[50])
        {
            Caption = 'User ID';
            DataClassification = EndUserIdentifiableInformation;
        }
        field(3; Score; Integer)
        {
            Caption = 'Score';
        }
        field(4; Detail; Integer)
        {
            Caption = 'Detail';
            ToolTip = 'A game-specific number: highest tile (2048), orders shipped (Warehouse Rush), rounds balanced (Reconcile), correct postings (Posting Sprint).';
        }
        field(5; "Played At"; DateTime)
        {
            Caption = 'Played At';
        }
        field(6; Game; Enum "BC Game")
        {
            Caption = 'Game';
        }
    }

    keys
    {
        key(PK; "Entry No.") { Clustered = true; }
        key(HighScore; Score) { }
        key(UserHighScore; Game, "User ID", Score) { }
    }

    /// <summary>The best score the current user has reached in a game.</summary>
    procedure GetBestScore(ForGame: Enum "BC Game"): Integer
    var
        GameScore: Record "BC Game Score";
    begin
        GameScore.SetCurrentKey(Game, "User ID", Score);
        GameScore.SetRange(Game, ForGame);
        GameScore.SetRange("User ID", CopyStr(UserId(), 1, MaxStrLen(GameScore."User ID")));
        if GameScore.FindLast() then
            exit(GameScore.Score);
        exit(0);
    end;

    /// <summary>Stores a finished game from the add-in's OnGameOver result: { "score": n } plus the number under DetailKey.</summary>
    procedure AddResult(ForGame: Enum "BC Game"; Result: JsonObject; DetailKey: Text)
    var
        GameScore: Record "BC Game Score";
        NewScore: Integer;
    begin
        NewScore := GetInteger(Result, 'score');
        if NewScore <= 0 then
            exit;
        GameScore.Init();
        GameScore.Game := ForGame;
        GameScore."User ID" := CopyStr(UserId(), 1, MaxStrLen(GameScore."User ID"));
        GameScore.Score := NewScore;
        GameScore.Detail := GetInteger(Result, DetailKey);
        GameScore."Played At" := CurrentDateTime();
        GameScore.Insert(true);
    end;

    local procedure GetInteger(Data: JsonObject; KeyName: Text): Integer
    var
        Token: JsonToken;
    begin
        if (KeyName <> '') and Data.Get(KeyName, Token) then
            if Token.IsValue() then
                exit(Token.AsValue().AsInteger());
        exit(0);
    end;
}
