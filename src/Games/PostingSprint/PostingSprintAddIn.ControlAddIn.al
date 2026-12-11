namespace RupeshBhandari.BCGames;

/// <summary>
/// The Posting Sprint control add-in. The plumbing (captions, content, height,
/// shortcut forwarding) comes unchanged from AL-Starter ControlAddIn; the game
/// adds its own script, style sheet, procedures and events below.
/// </summary>
controladdin "PostingSprint AddIn"
{
    Scripts =
        'src/ControlAddIn/js/height.js',
        'src/ControlAddIn/js/keyforwarder.js',
        'src/ControlAddIn/js/starter.js',
        'src/Games/PostingSprint/game.js';
    StartupScript = 'src/ControlAddIn/js/startup.js';
    RecreateScript = 'src/ControlAddIn/js/startup.js';
    StyleSheets =
        'src/ControlAddIn/css/starter.css',
        'src/Games/PostingSprint/game.css';

    RequestedHeight = 520;
    MinimumHeight = 360;
    RequestedWidth = 450;
    MinimumWidth = 320;
    VerticalStretch = true;
    VerticalShrink = true;
    HorizontalStretch = true;
    HorizontalShrink = true;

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
    /// <summary>Starts a new round. Settings carries what AL owns, e.g. { "bestScore": 120 }.</summary>
    procedure StartGame(Settings: JsonObject);
    procedure PauseGame();
    procedure ResumeGame();

    /// <summary>A round ended. Result is { "score": n, ... } and is what AL stores.</summary>
    event OnGameOver(Result: JsonObject);
}
