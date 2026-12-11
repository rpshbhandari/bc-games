namespace RupeshBhandari.BCGames.__GAME_ID__;

page __ID_FROM__ "__GAME_ID__ Host"
{
    PageType = Card;
    Caption = '__GAME_TITLE__';
    UsageCategory = Tasks;
    ApplicationArea = All;
    AdditionalSearchTerms = 'game,play';

    layout
    {
        area(Content)
        {
            usercontrol(Game; "__GAME_ID__ AddIn")
            {
                ApplicationArea = All;

                trigger OnControlReady()
                begin
                    // Push everything here: it also runs when BC recreates the control.
                    AddInReady := true;
                    CurrPage.Game.SetCaptions(Captions.Get());
                    CurrPage.Game.SetHtml(Resources.GetText('html/game.html'));
                    CurrPage.Game.FillParent(10);
                    StartNewGame();
                end;

                trigger OnGameOver(Result: JsonObject)
                var
                    GameScore: Record "__GAME_ID__ Score";
                    FinalScore: Integer;
                    ScoreToken: JsonToken;
                begin
                    if Result.Get('score', ScoreToken) then
                        FinalScore := ScoreToken.AsValue().AsInteger();
                    GameScore.AddScore(FinalScore);
                    CurrPage.TopScores.Page.Update(false);
                end;

                trigger OnMessage(Name: Text; Data: JsonObject)
                begin
                    case Name of
                        'new-game':
                            StartNewGame();
                    end;
                end;
            }
        }
        area(FactBoxes)
        {
            part(TopScores; "__GAME_ID__ Leaderboard")
            {
                ApplicationArea = All;
            }
        }
    }

    actions
    {
        area(Processing)
        {
            action(NewGame)
            {
                Caption = 'New Game';
                Image = Refresh;
                ApplicationArea = All;

                trigger OnAction()
                begin
                    StartNewGame();
                end;
            }
            action(Pause)
            {
                Caption = 'Pause';
                Image = Stop;
                ApplicationArea = All;

                trigger OnAction()
                begin
                    if AddInReady then
                        CurrPage.Game.PauseGame();
                end;
            }
        }
        area(Promoted)
        {
            actionref(NewGame_Promoted; NewGame) { }
            actionref(Pause_Promoted; Pause) { }
        }
    }

    local procedure StartNewGame()
    var
        GameScore: Record "__GAME_ID__ Score";
        Settings: JsonObject;
    begin
        if not AddInReady then
            exit;
        Settings.Add('bestScore', GameScore.GetBestScore());
        CurrPage.Game.StartGame(Settings);
    end;

    var
        Resources: Codeunit "__GAME_ID__ Resources";
        Captions: Codeunit "__GAME_ID__ Captions";
        AddInReady: Boolean;
}
