namespace RupeshBhandari.BCGames;

page 80502 "Game 2048"
{
    PageType = Card;
    Caption = '2048';
    UsageCategory = Tasks;
    ApplicationArea = All;
    AdditionalSearchTerms = 'game,play,bc games';

    layout
    {
        area(Content)
        {
            usercontrol(Game; "Game2048 AddIn")
            {
                ApplicationArea = All;

                trigger OnControlReady()
                begin
                    // Push everything here: it also runs when BC recreates the control.
                    AddInReady := true;
                    CurrPage.Game.SetCaptions(Captions.Get());
                    CurrPage.Game.SetHtml(Resources.GetText('html/2048.html'));
                    CurrPage.Game.SetHeight(560); // fixed-size board
                    StartNewGame();
                end;

                trigger OnGameOver(Result: JsonObject)
                var
                    GameScore: Record "BC Game Score";
                begin
                    GameScore.AddResult(Enum::"BC Game"::"2048", Result, 'maxTile');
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
                SubPageView = where(Game = const("2048"));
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
            action(UndoMove)
            {
                Caption = 'Undo';
                Image = Undo;
                ApplicationArea = All;

                trigger OnAction()
                begin
                    if AddInReady then
                        CurrPage.Game.Undo();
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
            actionref(UndoMove_Promoted; UndoMove) { }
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
        Settings.Add('bestScore', GameScore.GetBestScore(Enum::"BC Game"::"2048"));
        CurrPage.Game.StartGame(Settings);
    end;

    var
        Resources: Codeunit "BC Games Resources";
        Captions: Codeunit "Game2048 Captions";
        AddInReady: Boolean;
}
