namespace RupeshBhandari.BCGames;

page 80506 "Cycle Count Game"
{
    PageType = Card;
    Caption = 'Cycle Count';
    UsageCategory = Tasks;
    ApplicationArea = All;
    AdditionalSearchTerms = 'game,play,bc games';

    layout
    {
        area(Content)
        {
            usercontrol(Game; "CycleCount AddIn")
            {
                ApplicationArea = All;

                trigger OnControlReady()
                begin
                    // Push everything here: it also runs when BC recreates the control.
                    AddInReady := true;
                    CurrPage.Game.SetCaptions(Captions.Get());
                    CurrPage.Game.SetHtml(Resources.GetText('html/cycle-count.html'));
                    CurrPage.Game.FillParent(10);
                    StartNewGame();
                end;

                trigger OnGameOver(Result: JsonObject)
                var
                    GameScore: Record "BC Game Score";
                begin
                    GameScore.AddResult(Enum::"BC Game"::"Cycle Count", Result, 'counted');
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
            part(TopScores; "BC Game Leaderboard")
            {
                ApplicationArea = All;
                SubPageView = where(Game = const("Cycle Count"));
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
            action(HowToPlay)
            {
                Caption = 'How to Play';
                ToolTip = 'Shows the rules and controls of this game.';
                Image = Help;
                ApplicationArea = All;

                trigger OnAction()
                begin
                    Message(Captions.HowToPlay());
                end;
            }
        }
        area(Promoted)
        {
            actionref(NewGame_Promoted; NewGame) { }
            actionref(Pause_Promoted; Pause) { }
            actionref(HowToPlay_Promoted; HowToPlay) { }
        }
    }

    local procedure StartNewGame()
    var
        GameScore: Record "BC Game Score";
        Settings: JsonObject;
    begin
        if not AddInReady then
            exit;
        Settings.Add('bestScore', GameScore.GetBestScore(Enum::"BC Game"::"Cycle Count"));
        CurrPage.Game.StartGame(Settings);
    end;

    var
        Resources: Codeunit "BC Games Resources";
        Captions: Codeunit "CycleCount Captions";
        AddInReady: Boolean;
}
