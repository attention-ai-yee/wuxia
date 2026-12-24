#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "DuelRules.h"
#include "SwordEffects.generated.h"

class ASwordPlayer;
class ASwordFighter;
class UProceduralMeshComponent;

struct FBladeMark
{
    FVector Hilt,Tip;
    float Age=0;
};

struct FBrushParticle
{
    FVector Point,Speed;
    FLinearColor Colour;
    float Life,Width,Length,Gravity,Time=0;
};

struct FShockWave
{
    FVector At,AxisX,AxisY;
    FLinearColor Colour;
    float Life,Size,Time=0;
};

UCLASS()
class ASwordEffects final : public AActor
{
    GENERATED_BODY()
public:
    ASwordEffects();
    virtual void BeginPlay() override;
    virtual void Tick(float Dt) override;
    void Flash(const Jian::Notice& Notice);
    void Reset();
    UPROPERTY(Transient) TObjectPtr<ASwordPlayer> Player;
private:
    UPROPERTY(VisibleAnywhere) TObjectPtr<UProceduralMeshComponent> Brush;
    TArray<FVector> Vertices;
    TArray<int32> Indices;
    TArray<FColor> Colours;
    TArray<FBladeMark> PlayerTrail,RivalTrail;
    TArray<FBrushParticle> Sparks;
    TArray<FShockWave> Waves;
    int32 PreviousCut[2]={-1,-1};
    double Clock=0.;
    FVector Eye=FVector::ZeroVector;
    FRandomStream Random{2154};
    bool bVisible=false;
    void Quad(FVector A,FVector B,FVector C,FVector D,FLinearColor Front,FLinearColor Back);
    void Arc(FVector Center,FVector X,FVector Y,float Radius,float Start,float Angle,float Width,FLinearColor C);
    void Streak(FVector Tail,FVector Tip,float Width,FLinearColor C);
    void Ribbon(bool Enemy,float Dt);
    void SparksAndWaves(float Dt);
    void SwordArray();
    void Telegraph();
};
