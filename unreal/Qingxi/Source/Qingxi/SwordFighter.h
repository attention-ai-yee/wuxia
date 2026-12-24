#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "DuelRules.h"
#include "SwordFighter.generated.h"

class UAnimSequence;
class ASwordPlayer;
struct FSwordSample;

// These points come from the final skinned pose, after clip blending.
struct FSwordLeg
{
    FVector Hip, Knee, Ankle;
    double Bend() const
    {
        const FVector U=Knee-Hip,V=Ankle-Knee;
        check(U.Length()>20. && V.Length()>20.);
        return FMath::RadiansToDegrees(FMath::Atan2((U^V).Size(),U|V));
    }
};

UCLASS()
class ASwordFighter final : public ACharacter
{
    GENERATED_BODY()
public:
    ASwordFighter();
    virtual void BeginPlay() override;
    virtual void CalcCamera(float DeltaTime,FMinimalViewInfo& OutResult) override;
    void DressMaster();
    void ResetAt(FVector Place,double Heading);
    void Drive(const Jian::Body& Body,FVector Start,double FrameSeconds,double MoveSeconds,bool Roaming=false);
    void Animate(const Jian::Duel& Round,double Step,double RealDt);
    bool AirStep(Jian::Duel& Round);
    void Lift(Jian::Duel& Round,bool Held,double Dt);
    void Flinch(bool Strong);
    FSwordLeg Leg(bool Right) const;

    bool bMaster=false;
    int32 Leap=0;
    bool bGlide=false;
    bool bStepSound=false;
    FName CurrentClip=NAME_None;
    FName TransferClip=NAME_None;
    float Cycle=0.f, GroundSpeed=0.f;
    double Landing=0.;
private:
    UPROPERTY(Transient) TMap<FName,TObjectPtr<UAnimSequence>> Clips;
    FVector LastPoint=FVector::ZeroVector;
    double Breath=0, LiftTime=0, LaunchSpeed=785, Reaction=0, ReactionScale=0;
    bool bBoost=false;
    int32 Transition=0, LastSerial=-1;
    FName LastGroup=NAME_None;
    float LastAim=0, TurnFrom=0, TurnArc=0, TurnClock=0, TurnDuration=0;
    float AimLead=0, BankAngle=0, TorsoPitch=0, ClothDrag=0, PrevSpeed=0;
    float LinkClock=0, LinkDuration=0, LinkScale=0, GaitSpeed=0;
    FVector StopContact=FVector::ZeroVector;
    int32 PlantSerial=0;
    bool bRightPlant=false,bStartingTurn=false,bTeleport=true,bTravelling=false;
    void FaceCourse(float Heading,float Dt,bool FreeTurn,bool Attacking);
    void StartTransfer(FName Name,float Duration,float Weight,bool Right);
    void TravelPose(FSwordSample& Pose,const Jian::Duel& Round,const Jian::Body& B,
                    FVector Travel,float Moved,float Dt,bool Defending);
    void LoadClips();
    void UseMesh(bool Master);
};
