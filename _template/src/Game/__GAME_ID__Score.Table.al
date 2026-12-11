namespace RupeshBhandari.BCGames.__GAME_ID__;

table __ID_FROM__ "__GAME_ID__ Score"
{
    Caption = '__GAME_TITLE__ Score';
    DataClassification = CustomerContent;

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
        field(4; "Played At"; DateTime)
        {
            Caption = 'Played At';
        }
    }

    keys
    {
        key(PK; "Entry No.") { Clustered = true; }
        key(HighScore; Score) { }
        key(UserHighScore; "User ID", Score) { }
    }

    /// <summary>The best score the current user has reached.</summary>
    procedure GetBestScore(): Integer
    var
        GameScore: Record "__GAME_ID__ Score";
    begin
        GameScore.SetCurrentKey("User ID", Score);
        GameScore.SetRange("User ID", CopyStr(UserId(), 1, MaxStrLen(GameScore."User ID")));
        if GameScore.FindLast() then
            exit(GameScore.Score);
        exit(0);
    end;

    procedure AddScore(NewScore: Integer)
    var
        GameScore: Record "__GAME_ID__ Score";
    begin
        if NewScore <= 0 then
            exit;
        GameScore.Init();
        GameScore."User ID" := CopyStr(UserId(), 1, MaxStrLen(GameScore."User ID"));
        GameScore.Score := NewScore;
        GameScore."Played At" := CurrentDateTime();
        GameScore.Insert(true);
    end;
}
