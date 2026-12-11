namespace RupeshBhandari.BCGames;

/// <summary>
/// The 2048 control add-in. The plumbing (captions, content, height, shortcut
/// forwarding) comes unchanged from AL-Starter ControlAddIn; the game adds its
/// own script, style sheet, procedures and events below.
/// </summary>
controladdin "Game2048 AddIn"
{
    Scripts =
        'src/ControlAddIn/js/height.js',
        'src/ControlAddIn/js/keyforwarder.js',
        'src/ControlAddIn/js/starter.js',
        'src/Games/Game2048/game.js';
    StartupScript = 'src/ControlAddIn/js/startup.js';
    RecreateScript = 'src/ControlAddIn/js/startup.js';
    StyleSheets =
        'src/ControlAddIn/css/starter.css',
        'src/Games/Game2048/game.css';

    RequestedHeight = 540;
    MinimumHeight = 540;
    RequestedWidth = 450;
    MinimumWidth = 450;
    VerticalStretch = false;
    VerticalShrink = false;
    HorizontalStretch = true;
    HorizontalShrink = false;

    // ---- Starter contract (keep) -------------------------------------------
    event OnControlReady();
    event OnMessage(Name: Text; Data: JsonObject);
    procedure SetCaptions(Captions: JsonObject);
    procedure SetHtml(Html: Text);
    procedure SetImage(ElementId: Text; Source: Text);
    procedure UseStandardHeight();
    procedure FillParent(Offset: Integer);
    procedure SetHeight(Pixels: Integer);

    // ---- Game contract -----------------------------------------------------
    /// <summary>Starts a new game. Settings is { "bestScore": n } for the current user.</summary>
    procedure StartGame(Settings: JsonObject);
    /// <summary>Takes back the last move (up to 20). Does nothing once the game is over.</summary>
    procedure Undo();

    /// <summary>The board is full and no move is left. Result is { "score": n, "maxTile": n }.</summary>
    event OnGameOver(Result: JsonObject);
}
