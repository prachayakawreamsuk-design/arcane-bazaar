#include "MarketMode.h"
#include "Engine/Canvas.h"
#include "Engine/Texture2D.h"
#include "GameFramework/PlayerController.h"
#include "ImageUtils.h"
#include "Misc/Paths.h"
AMarketMode::AMarketMode()
{
    HUDClass = AMarketHUD::StaticClass();
    DefaultPawnClass = nullptr;
}
void AMarketHUD::BeginPlay()
{
    Super::BeginPlay();
    if (auto *PC = GetOwningPlayerController())
    {
        PC->bShowMouseCursor = true;
        PC->bEnableClickEvents = true;
        PC->bEnableTouchEvents = true;
        PC->SetInputMode(FInputModeGameAndUI().SetHideCursorDuringCapture(false));
    }
}
void AMarketHUD::NotifyHitBoxClick(FName Key)
{
    Super::NotifyHitBoxClick(Key);
    if (Screen == Stage::Result)
    {
        Screen = Stage::Hero;
        return;
    }
    if (Screen == Stage::Intro && Key == "Skip")
    {
        Seconds = 0;
        Screen = Stage::Fight;
        return;
    }
    if (Screen == Stage::Hunt && Key == "Next")
    {
        Page = (Page + 1) % 10;
        return;
    }
    for (int i = 0; i < 3; ++i)
    {
        if (Key != FName(*FString::FromInt(i)) && Key != FName(*FString::Printf(TEXT("Art%d"), i)))
            continue;
        if (Screen == Stage::Hero)
        {
            HeroIndex = i;
            Screen = Stage::Hunt;
            return;
        }
        if (Screen != Stage::Hunt)
            return;
        MonsterIndex = 10 * i + (Page + (i == 1 ? 1 : 0)) % 10;
        Match = Market::Fight(HeroIndex, MonsterIndex, 1, 42);
        Screen = Stage::Intro;
        Seconds = 0;
        OnReveal(100 + MonsterIndex);
        return;
    }
}
void AMarketHUD::Tick(float DeltaSeconds)
{
    Super::Tick(DeltaSeconds);
    if (Screen == Stage::Intro)
    {
        Seconds += DeltaSeconds;
        if (Seconds >= 4.4f)
        {
            Screen = Stage::Fight;
            Seconds = 0;
        }
        return;
    }
    if (Screen != Stage::Fight)
        return;
    Seconds += DeltaSeconds;
    while (Seconds >= 0.05f && !Match.done())
    {
        Seconds -= 0.05f;
        Match.step();
        for (int i = 0; i < 2; i++)
            for (auto &x : Match.sides[i].cards)
                if (x.last == Match.tick)
                    OnCast(i, x.pos, x.id);
    }
    if (Match.done())
        Screen = Stage::Result;
}
void AMarketHUD::Panel(float X, float Y, float W, float H, FLinearColor Color)
{
    DrawRect(Color, Left + X * Scale, Top + Y * Scale, W * Scale, H * Scale);
}
void AMarketHUD::Caption(const FString &Value, float X, float Y, float Size)
{
    float W = 0, H = 0;
    GetTextSize(Value, W, H, nullptr, Size * Scale);
    DrawText(Value, FLinearColor(1, .81f, .42f), Left + X * Scale - W * .5f, Top + Y * Scale - H * .5f, nullptr,
             Size * Scale);
}
void AMarketHUD::Button(FName Key, const FString &Value, float X, float Y, float W, float H)
{
    Panel(X, Y, W, H, {.92f, .51f, .12f});
    Panel(X + 2, Y + 2, W - 4, H - 4, {.04f, .012f, .055f});
    Caption(Value, X + W / 2, Y + H / 2, 1.45f);
    AddHitBox({Left + X * Scale, Top + Y * Scale}, {W * Scale, H * Scale}, Key, true);
}
void AMarketHUD::Picture(const FString &Key, float X, float Y, float W, float H)
{
    if (!Images.Contains(Key))
        Images.Add(
            Key, FImageUtils::ImportFileAsTexture2D(FPaths::ProjectContentDir() / TEXT("Hunt") / (Key + TEXT(".jpg"))));
    if (UTexture2D *Image = Images.FindRef(Key).Get())
        DrawTexture(Image, Left + X * Scale, Top + Y * Scale, W * Scale, H * Scale, 0, 0, 1, 1);
}
void AMarketHUD::DrawHUD()
{
    Super::DrawHUD();
    if (!Canvas)
        return;
    Scale = FMath::Min(Canvas->SizeX / 1280.f, Canvas->SizeY / 720.f);
    Left = (Canvas->SizeX - 1280 * Scale) * .5f;
    Top = (Canvas->SizeY - 720 * Scale) * .5f;
    Picture(TEXT("market"), 0, 0, 1280, 720);
    Panel(0, 0, 1280, 720, {.012f, .004f, .025f, .72f});
    if (Screen == Stage::Hero || Screen == Stage::Hunt)
    {
        bool Pick = Screen == Stage::Hero;
        Caption(Pick ? TEXT("ARCANE BAZAAR   /   Choose a hero") : TEXT("NOON   /   Choose your hunt"), 640, 90, 2.4f);
        const TCHAR *Lanes[] = {TEXT("EASY"), TEXT("NORMAL"), TEXT("HARD")};
        for (int i = 0; i < 3; i++)
        {
            int M = i * 10 + (Page + (i == 1 ? 1 : 0)) % 10;
            float X = 135.f + i * 350.f;
            const char *RawName = Pick ? Market::heroName(i) : Market::nameOf(M);
            FString Name = UTF8_TO_TCHAR(RawName);
            Picture(Pick ? FString::Printf(TEXT("h%d"), i) : FString::Printf(TEXT("m%d"), M), X, 198, 310, 310);
            if (!Pick)
                Caption(Lanes[i], X + 155, 166, 1.5f);
            Button(FName(*FString::FromInt(i)), Name, X, 512, 310, 66);
            AddHitBox({Left + X * Scale, Top + 198 * Scale}, {310 * Scale, 310 * Scale},
                      FName(*FString::Printf(TEXT("Art%d"), i)), true);
        }
        if (!Pick)
            Button("Next", TEXT("Browse encounters"), 490, 618, 300, 56);
        return;
    }
    if (Screen == Stage::Intro)
    {
        float Z = Seconds * 6.f;
        if (MonsterIndex == 20)
            Picture(TEXT("ignaroth"), -Z, -Z * .5625f, 1280 + 2 * Z, 720 + 1.125f * Z);
        else
            Picture(FString::Printf(TEXT("m%d"), MonsterIndex), 390 - Z, 64 - Z, 500 + 2 * Z, 500 + 2 * Z);
        Panel(0, 550, 1280, 125, {.01f, .003f, .025f, .85f});
        Caption(UTF8_TO_TCHAR(Match.sides[1].name), 640, 607, 3);
        Button("Skip", TEXT("Skip"), 1080, 578, 146, 58);
        return;
    }
    for (int i = 0; i < 2; i++)
    {
        auto &a = Match.sides[i];
        float Y = i ? 118.f : 437.f;
        Caption(
            FString::Printf(TEXT("%s     %d HP     %d shield"), UTF8_TO_TCHAR(a.name), FMath::Max(0, a.hp), a.shield),
            640, i ? 61.f : 658.f, 1.8f);
        for (auto &x : a.cards)
        {
            float X = 640.f + (x.pos - .5f * a.slots) * 108.f, W = x.size * 108.f - 6;
            Panel(X - 3, Y - 3, W + 6, 172, x.frozen ? FLinearColor(.07f, .6f, 1) : FLinearColor(.8f, .45f, .12f));
            Picture(FString::Printf(TEXT("i%d"), x.id), X, Y, W, 166);
            if (x.cd)
                Panel(X, Y + 158, W * FMath::Min(1.f, float(x.bar / x.cd)), 8, {.1f, .92f, .86f});
        }
    }
    if (Screen == Stage::Result)
        Button("Reset",
               Match.result() > 0   ? TEXT("Victory   /   Return")
               : Match.result() < 0 ? TEXT("Defeat   /   Return")
                                    : TEXT("Draw   /   Return"),
               445, 327, 390, 66);
    else
        Caption(FString::Printf(TEXT("%.1f s"), Match.tick * .05), 640, 360, 1.8f);
}
