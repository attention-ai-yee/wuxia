#pragma once
#include "CoreMinimal.h"
#include "GameFramework/PlayerController.h"
#include "DuelRules.h"
#include "SwordPlayer.generated.h"

class ASwordFighter;
class ASwordEffects;
class USoundBase;
class UAudioComponent;

struct FSwordText
{
    FString Word;
    FVector Point;
    FLinearColor Tint;
    double Age=0, Duration=.68;
    bool Large=false;
};

UCLASS()
class ASwordPlayer final : public APlayerController
{
    GENERATED_BODY()
public:
    virtual void PlayerTick(float DeltaSeconds) override;
    void FrameCamera(float Dt,FMinimalViewInfo& Out);
    UPROPERTY(Transient) TObjectPtr<ASwordFighter> Hero;
    UPROPERTY(Transient) TObjectPtr<ASwordFighter> Rival;
    UPROPERTY(Transient) TObjectPtr<ASwordEffects> Effects;

    Jian::Duel Round;
    Jian::Arts Style;
    int32 Level=2;
    bool bNight=false, bHelp=false, bFreeCamera=false, bWalking=false, bHideUI=false;
    double Clock=0., HurtEdge=0., Impact=0., HintLife=0., CastLife=0., Banner=0., TrainingAge=0.;
    FString Hint, BrushTitle;
    TArray<FSwordText> Floats;
    FLinearColor CastTint;
    void Note(const FString& Message,double Seconds=1.4);
    void Calligraphy(const FString& Name,const FLinearColor& Colour,double Seconds=.72);
#if !UE_BUILD_SHIPPING
    void TraceMotion() const;
#endif

private:
    UPROPERTY(Transient) TMap<FName,TObjectPtr<USoundBase>> Sounds;
    UPROPERTY(Transient) TObjectPtr<UAudioComponent> BattleMusic;
    UPROPERTY(Transient) TArray<TObjectPtr<UAudioComponent>> ScenicMusic;
    FVector StartAt=FVector::ZeroVector, WaitAt=FVector::ZeroVector, ReturnAt=FVector::ZeroVector;
    FVector FocusPoint=FVector::ZeroVector;
    double Yaw=-90., Pitch=-5., Arm=475., RestoreYaw=-90., RestorePitch=-5., Zoom=0., OrbitHold=0.;
    double Kick=0., KickTime=0., KickScale=0., ObstaclePitch=0.;
    bool bReady=false,bCameraCut=true;
    int32 Steps=0;
    double InitialDirection=-90.;
    void Prepare();
    void BeginDuel();
    void EndDuel(bool Away=false);
    void ConfigureArts();
    void Simulate(double Dt);
    void ReadCommands();
    void HandleNotices();
    void LoadAudio();
    void Music(bool Start);
    void PlayCue(FName Sound,float Loudness=1.f,float PitchRate=1.f);
    void KickView(double Scale,double Time=.18);
    void TickUI(double Dt);

#if !UE_BUILD_SHIPPING
    FString Scenario, Capture;
    int32 FilmTick=0;
    TSet<FKey> Pad;
    void TestPad();
    void TraceFrame();
#endif
};
