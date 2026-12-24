#pragma once
#include "CoreMinimal.h"
#include "GameFramework/HUD.h"
#include "SwordHUD.generated.h"

class ASwordPlayer;
class UFont;

UCLASS()
class ASwordHUD final : public AHUD
{
    GENERATED_BODY()
public:
    virtual void DrawHUD() override;
private:
    float W=1440.f,H=810.f,Scale=1.f, OldLife=1.f,OldEnemy=1.f;
    UPROPERTY(Transient) TObjectPtr<UFont> InkFont;
    UPROPERTY(Transient) TObjectPtr<UFont> PlainFont;
    void TextAt(float X,float Y,const FString& Value,float Size,FLinearColor Tint,bool Brush=false,int Align=0);
    void Rect(float X,float Y,float Width,float Height,FLinearColor Tint);
    void Line(float X,float Y,float EndX,float EndY,FLinearColor Tint,float Weight=1.f);
    void Wash(float X,float Y,float Width,float Height,FLinearColor Tint,float Rough=.09f);
    void Band(float X,float Y,float Width,float Height,FLinearColor Tint,int Fade=0);
    void Key(float X,float Y,const FString& Value,bool Active=false,float Width=30.f);
    void Arc(float X,float Y,float Radius,float Amount,FLinearColor Tint,float Thick=2.f);
    void Diamond(float X,float Y,float Size,FLinearColor Tint);
    void Bar(float X,float Y,float Width,float Height,float Value,float Delayed,FLinearColor Colour,bool Flip=false);
    void Roam(ASwordPlayer& P);
    void Duel(ASwordPlayer& P);
    void Help(ASwordPlayer& P);
    void Decision(ASwordPlayer& P);
    void Choices(ASwordPlayer& P,float X,float Y);
    void Sky(ASwordPlayer& P);
};
