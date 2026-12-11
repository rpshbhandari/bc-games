namespace RupeshBhandari.BCGames.__GAME_ID__;

using System.Text;

/// <summary>Reads files from the app's Resources folder. Paths are relative to it.</summary>
codeunit __ID_FROM__ "__GAME_ID__ Resources"
{
    procedure GetText(ResourcePath: Text): Text
    begin
        exit(NavApp.GetResourceAsText(ResourcePath, TextEncoding::UTF8));
    end;

    procedure GetImageDataUri(ResourcePath: Text): Text
    var
        Base64Convert: Codeunit "Base64 Convert";
        ImageStream: InStream;
        DataUriTok: Label 'data:%1;base64,%2', Locked = true;
    begin
        NavApp.GetResource(ResourcePath, ImageStream);
        exit(StrSubstNo(DataUriTok, GetMimeType(ResourcePath), Base64Convert.ToBase64(ImageStream)));
    end;

    local procedure GetMimeType(ResourcePath: Text): Text
    begin
        case ResourcePath.Substring(ResourcePath.LastIndexOf('.') + 1).ToLower() of
            'svg':
                exit('image/svg+xml');
            'png':
                exit('image/png');
            'jpg', 'jpeg':
                exit('image/jpeg');
            'gif':
                exit('image/gif');
            'webp':
                exit('image/webp');
        end;
        exit('application/octet-stream');
    end;
}
