#include "SwordFighter.h"
#include "SwordMotion.h"
#include "Animation/AnimSequence.h"
#include "GameFramework/CharacterMovementComponent.h"

using namespace Jian;

namespace
{
float Follow(float Value,float Goal,float Dt,float Seconds)
{
    return FMath::Lerp(Value,Goal,1.f-FMath::Exp(-Dt/Seconds));
}

float Bell(float T,float Peak,float Release)
{
    return FMath::SmoothStep(0.f,Peak,T)*(1.f-FMath::SmoothStep(Release,1.f,T));
}
}

void ASwordFighter::FaceCourse(float Heading,float Dt,bool FreeTurn,bool Attacking)
{
    bStartingTurn=false;
    if (Dt<=0.f) return;
    const float Start=LastAim;
    float Error=FMath::FindDeltaAngleDegrees(LastAim,Heading);
    const float Remaining=FMath::FindDeltaAngleDegrees(TurnFrom+TurnArc,Heading);
    const bool InTurn=TurnClock<TurnDuration;
    if (FreeTurn && FMath::Abs(Error)>43.f && (!InTurn || FMath::Abs(Remaining)>42.f))
    {
        // With opposite key presses either side is equally short. Prefer
        // the turn which keeps the boot already carrying the weight planted.
        if (FMath::Abs(Error)>178.5f)
            Error=FMath::CopySign(180.f,FMath::Abs(BankAngle)>1.f ? BankAngle : Cycle<.5f ? -1.f : 1.f);
        TurnFrom=LastAim;
        TurnArc=Error;
        TurnClock=0.f;
        TurnDuration=.118f+.00133f*FMath::Abs(Error)+.003f*FMath::Min(PrevSpeed,7.f);
        bStartingTurn=true;
    }
    if (FreeTurn && TurnClock<TurnDuration)
    {
        TurnClock=FMath::Min(TurnDuration,TurnClock+Dt);
        const float T=TurnClock/TurnDuration;
        const float Offset=FMath::Clamp(FMath::FindDeltaAngleDegrees(TurnFrom+TurnArc,Heading),-42.f,42.f);
        const float Phase=.22f*T+.78f*FMath::SmoothStep(0.f,1.f,T);
        LastAim=FRotator::NormalizeAxis(TurnFrom+(TurnArc+Offset)*Phase);
    }
    else
    {
        TurnClock=TurnDuration;
        const float Rate=Attacking ? 1490.f : FreeTurn ? 690.f : 860.f;
        const float Delta=Error*(1.f-FMath::Exp(-Dt*(Attacking ? 36.f : FreeTurn ? 24.f : 31.f)));
        LastAim=FRotator::NormalizeAxis(LastAim+FMath::Clamp(Delta,-Rate*Dt,Rate*Dt));
        if (FMath::Abs(Error)<.16f) LastAim=Heading;
    }

    const float Change=FMath::FindDeltaAngleDegrees(Start,LastAim)/Dt;
    const float Gap=FMath::FindDeltaAngleDegrees(LastAim,Heading);
    // Sign continuity at 180 degrees matters: the neck leads, the trailing
    // fabric responds to angular velocity rather than the requested heading.
    const float Look=FreeTurn ? FMath::Clamp(Gap*.25f,-20.f,20.f) : 0.f;
    AimLead=Follow(AimLead,Look,Dt,.054f);
    BankAngle=Follow(BankAngle,FreeTurn ? FMath::Clamp(Change*.011f,-7.f,7.f) : 0.f,Dt,.068f);
    ClothDrag=Follow(ClothDrag,FMath::Clamp(-Change*.024f,-16.f,16.f),Dt,.11f);
}

void ASwordFighter::StartTransfer(FName Name,float Duration,float Weight,bool Right)
{
    TransferClip=Name;
    LinkClock=0.f;
    LinkDuration=Duration;
    LinkScale=Weight;
    bRightPlant=Right;
    ++PlantSerial;
}

void ASwordFighter::TravelPose(FSwordSample& Pose,const Duel& D,const Body& B,
                                FVector Travel,float Moved,float Dt,bool Defending)
{
    const bool Grounded=!Leap && !B.Air && !D.Result() && Landing<=.05;
    const bool Fighting=D.State!=Mode::Roam;
    const bool Unlocked=!Fighting && !bMaster && !Defending;
    const bool Free=B.Act==Action::Free || B.Act==Action::Guard;
    const bool Cutting=B.Light() || B.Act==Action::Heavy;
    Pose.CheckGround=Grounded && (Free || Cutting);
    const float Speed=B.Velocity.Length();
    const float Goal=B.RampGoal.Length();
    const float PreviousSpeed=PrevSpeed;
    const bool Moving=Grounded && (GroundSpeed>.14f || (Speed>.055f && Moved>.00001f));
    const bool WantsMove=Grounded && Free && Unlocked && Goal>.2f;
    const bool First=WantsMove && !bTravelling;
    const bool Releasing=!WantsMove && bTravelling && Free && Grounded && Unlocked;
    const bool AcrossTurn=TurnClock<TurnDuration && WantsMove;
    // Frequency follows distance. During a pivot preserve the gait family
    // while velocity passes through zero instead of cycling run-walk-run.
    const float BlendTarget=AcrossTurn && B.RampFrom.Length()>.4 ?
        FMath::Lerp(float(B.RampFrom.Length()),Goal,TurnClock/TurnDuration) : GroundSpeed;
    GaitSpeed=Follow(GaitSpeed,BlendTarget,Dt,.045f);
    if (FMath::Abs(GaitSpeed-BlendTarget)<.014f) GaitSpeed=BlendTarget;
    const float InputSpeed=FMath::Max(PreviousSpeed,GroundSpeed);
    const float ForwardGain=Dt>.0001f ? (Speed-PreviousSpeed)/Dt : 0.f;
    PrevSpeed=Speed;
    bTravelling=WantsMove || (Grounded && Cutting && Speed>.3f && Unlocked);

    if (First && PreviousSpeed<.25f)
    {
        const bool RightStep=FMath::Abs(AimLead)>.3f ? AimLead>0.f : Cycle<.5f;
        const float Duty=Goal<2.f ? .542f : Goal<5.f ? .292f : .174f;
        Cycle=(RightStep ? .5f : .0f)+Duty*.47f;
        StartTransfer(RightStep ? TEXT("DepartR") : TEXT("DepartL"),
                      Goal<2.f ? .255f : .226f,Goal<2.f ? .68f : .89f,!RightStep);
    }
    if (bStartingTurn && WantsMove)
    {
        const bool Right=TurnArc>0.f;
        StartTransfer(Right ? TEXT("PivotR") : TEXT("PivotL"),TurnDuration+.038f,
                      FMath::Clamp(.42f+FMath::Abs(TurnArc)/292.f,.54f,.96f),!Right);
    }
    if (Releasing && InputSpeed>.25f)
    {
        const FVector Across=Leg(true).Ankle-Leg(false).Ankle;
        const bool Right=FVector::DotProduct(Across,GetActorForwardVector())>0.;
        StartTransfer(Right ? TEXT("GatherR") : TEXT("GatherL"),
                      .199f+.013f*FMath::Min(InputSpeed,7.f),
                      FMath::Clamp(InputSpeed*.22f+.23f,.42f,1.f),Right);
        // Integral of the ground braking curve, minus half a simulation
        // increment. The receiving foot arrives ahead of the moving hips.
        const double Distance=InputSpeed*FMath::Max(.0,.4375*B.RampDuration-.004)*100.;
        StopContact=GetActorLocation()+Travel.GetSafeNormal2D()*Distance+
                    GetActorRightVector()*(Right ? 12. : -12.);
    }

    if (!Grounded || (!Free && !Cutting) || Fighting || Defending || bMaster)
        TransferClip=NAME_None;
    if (TransferClip!=NAME_None && Dt>0.f) LinkClock+=Dt;
    if (LinkClock>=LinkDuration) TransferClip=NAME_None;
    if (TransferClip!=NAME_None)
    {
        const float T=LinkClock/LinkDuration;
        const bool Gather=TransferClip==TEXT("GatherL") || TransferClip==TEXT("GatherR");
        const bool Pivot=TransferClip==TEXT("PivotL") || TransferClip==TEXT("PivotR");
        Pose.Link=Clips.FindChecked(TransferClip);
        Pose.LinkPhase=T;
        Pose.LinkWeight=LinkScale*Bell(T,Gather ? .36f : .30f,Gather ? .68f : Pivot ? .61f : .49f);
        if (Cutting) Pose.LinkWeight*=1.f-FMath::SmoothStep(0.f,.22f,float(B.Phase()));
        Pose.Plant=PlantSerial;
        Pose.RightFoot=bRightPlant;
        const bool FastTurn=Pivot && B.RampFrom.Length()>4.f;
        const float Delay=FastTurn ? .13f : 0.f;
        Pose.Anchor=Gather ? FMath::SmoothStep(.0f,.32f,T)*(1.f-FMath::SmoothStep(.64f,.95f,T)) :
            FMath::SmoothStep(Delay,Delay+.117f,T)*(1.f-FMath::SmoothStep(.39f+Delay,.74f+Delay,T));
        Pose.CatchStep=Gather;
        if (Gather) Pose.Placement=StopContact;
        if (FastTurn) Pose.Placement=FVector(B.RampFrom.X,B.RampFrom.Y,0.)*3.55;
        if (Cutting) Pose.Anchor=0.f;
    }
    const float FadeBody=Free && Grounded ? 1.f : 0.f;
    const float Push=FMath::Clamp(.111f*ForwardGain,-3.6f,3.7f);
    TorsoPitch=Follow(TorsoPitch,FadeBody*Push,Dt,.059f);
    Pose.Lead=AimLead*FadeBody;
    Pose.Bank=BankAngle*FMath::Clamp(Speed/4.1f,0.f,1.f)*FadeBody;
    Pose.Pitch=TorsoPitch*FadeBody;
    Pose.Billow=ClothDrag*(Grounded ? 1.f : 0.f);
    if (!(Moving && (Free || Cutting))) return;

    float Stride;
    FName Primary,Secondary;
    if (Fighting || Defending)
    {
        const FVector Local=GetActorTransform().InverseTransformVectorNoScale(Travel).GetSafeNormal2D();
        const float Forward=FMath::Abs(Local.X),Side=FMath::Abs(Local.Y);
        const FName Fore=Defending ? (Local.X<0 ? TEXT("BraceB") : TEXT("BraceF")) :
                                     (Local.X<0 ? TEXT("CircleB") : TEXT("CircleF"));
        const FName Cross=Defending ? (Local.Y<0 ? TEXT("BraceL") : TEXT("BraceR")) :
                                      (Local.Y<0 ? TEXT("CircleL") : TEXT("CircleR"));
        Primary=Forward>=Side ? Fore : Cross; Secondary=Forward>=Side ? Cross : Fore;
        Pose.StrideMix=FMath::Min(Forward,Side)/FMath::Max(.01f,Forward+Side);
        Stride=(Defending ? 1.81867f : 2.616f)/FMath::Max(1.f,Forward+Side);
    }
    else if (GaitSpeed<=3.42f)
    {
        Primary=TEXT("Travel"); Secondary=TEXT("Trot");
        Pose.StrideMix=FMath::SmoothStep(1.66f,3.42f,GaitSpeed);
        Stride=FMath::Lerp(1.32f,2.28f,Pose.StrideMix);
    }
    else
    {
        Primary=TEXT("Trot"); Secondary=TEXT("Sprint");
        Pose.StrideMix=FMath::SmoothStep(3.42f,6.84f,GaitSpeed);
        Stride=FMath::Lerp(2.28f,3.648f,Pose.StrideMix);
    }
    const float Delta=FMath::Min(Moved,.5f)/(Stride*(bMaster ? 1.035f : 1.f));
    const float Next=Cycle+Delta;
    bStepSound=Dt>0.f && FMath::FloorToInt(Cycle*2.f)!=FMath::FloorToInt(Next*2.f);
    Cycle=FMath::Frac(Next);
    Pose.StridePhase=Cycle;
    Pose.StrideA=Clips.FindChecked(Primary);
    Pose.StrideB=Clips.FindChecked(Secondary);
    if (Free) CurrentClip=Pose.StrideMix>.5f ? Secondary : Primary;
    else
    {
        // Preserve the supporting step under the torso. At contact the
        // blade owns the upper body; by the exit the legs can run through.
        const float T=B.Phase();
        const float SpeedWeight=FMath::SmoothStep(.21f,1.55f,FMath::Max(Speed,GroundSpeed));
        const float Exit=FMath::SmoothStep(.49f,.91f,T);
        const float Entry=1.f-FMath::SmoothStep(.045f,.38f,T);
        const float Support=FMath::Max(Entry,Exit);
        Pose.Legs=SpeedWeight*FMath::Lerp(Fighting ? .14f : .64f,1.f,Support);
        if (B.Act==Action::Heavy) Pose.Legs*=FMath::Max(1.f-FMath::SmoothStep(.02f,.25f,T),Exit);
        if (Fighting && B.EntryVelocity.Length()<.1 && T<.5f) Pose.Legs=0.f;
        if (Pose.Legs<.32f) bStepSound=false;
    }
}

