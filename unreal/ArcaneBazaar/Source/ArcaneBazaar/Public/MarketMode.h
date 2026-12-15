#pragma once
#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "GameFramework/HUD.h"
#include "MarketFight.h"
#include "MarketMode.generated.h"

UCLASS()
class ARCANEBAZAAR_API AMarketMode : public AGameModeBase
{
    GENERATED_BODY()
  public:
    AMarketMode();
};

UCLASS()
class ARCANEBAZAAR_API AMarketHUD : public AHUD
{
    GENERATED_BODY()
  public:
    virtual void BeginPlay() override;
    virtual void DrawHUD() override;
    virtual void Tick(float DeltaSeconds) override;
    virtual void NotifyHitBoxClick(FName BoxName) override;

    UFUNCTION(BlueprintImplementableEvent, Category = "Hunt")
    void OnCast(int32 SideIndex, int32 Slot, int32 ItemIndex);
    UFUNCTION(BlueprintImplementableEvent, Category = "Hunt")
    void OnReveal(int32 MonsterId);

  private:
    UPROPERTY(Transient)
    TMap<FString, TObjectPtr<UTexture2D>> Images;
    enum class Stage
    {
        Hero,
        Hunt,
        Intro,
        Fight,
        Result
    };
    Stage Screen = Stage::Hero;
    int32 HeroIndex = 0, MonsterIndex = 0, Page = 0;
    float Seconds = 0, Scale = 1, Left = 0, Top = 0;
    Market::Fight Match{0, 0, 1, 42};
    void Picture(const FString &Key, float X, float Y, float W, float H);
    void Panel(float X, float Y, float W, float H, FLinearColor Color);
    void Caption(const FString &Value, float X, float Y, float Size);
    void Button(FName Key, const FString &Value, float X, float Y, float W, float H);
};
