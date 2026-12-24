#include "SwordFighter.h"
#include "SwordMotion.h"
#include "SwordPlayer.h"
#include "Animation/AnimSequence.h"
#include "Components/CapsuleComponent.h"
#include "Components/SkeletalMeshComponent.h"
#include "Engine/SkeletalMesh.h"
#include "Engine/SkinnedAssetCommon.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "Camera/CameraTypes.h"

using namespace Jian;

ASwordFighter::ASwordFighter()
{
    bUseControllerRotationYaw=false;
    bUseControllerRotationPitch=false;
    bUseControllerRotationRoll=false;
    GetCapsuleComponent()->InitCapsuleSize(31.f,90.f);
    GetMesh()->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    GetMesh()->SkinCacheUsage.Add(ESkinCacheUsage::Enabled);
    GetMesh()->SetRelativeLocationAndRotation(FVector(0,0,-91),FRotator(0,90,0));
    GetMesh()->VisibilityBasedAnimTickOption=EVisibilityBasedAnimTickOption::AlwaysTickPoseAndRefreshBones;
    auto* M=GetCharacterMovement();
    M->bRunPhysicsWithNoController=true;
    M->bOrientRotationToMovement=false;
    M->bUseControllerDesiredRotation=false;
    M->MaxWalkSpeed=3400.f;
    M->MaxStepHeight=42.f;
    M->SetWalkableFloorAngle(57.f);
    M->GravityScale=2.142857f;
    M->GroundFriction=0.f;
    M->BrakingDecelerationWalking=0.f;
    M->BrakingDecelerationFalling=0.f;
    M->AirControl=0.f;
    M->bAllowPhysicsRotationDuringAnimRootMotion=false;
    M->bEnablePhysicsInteraction=false;
    M->bCanWalkOffLedges=true;
    M->bIgnoreBaseRotation=true;
    GetCapsuleComponent()->SetCollisionResponseToChannel(ECC_Camera,ECR_Ignore);
    GetCapsuleComponent()->SetCanEverAffectNavigation(false);
}

void ASwordFighter::BeginPlay()
{
    Super::BeginPlay();
    LoadClips();
    UseMesh(bMaster);
    LastPoint=GetActorLocation();
    LastAim=GetActorRotation().Yaw;
}

void ASwordFighter::LoadClips()
{
    const auto Add=[this](const TCHAR* Folder,const TCHAR* List)
    {
        TArray<FString> Names;
        FString(List).ParseIntoArrayWS(Names);
        for (const FString& Name : Names)
        {
            const FString Path=FString::Printf(TEXT("/Game/Qingxi/%s/A_%s.A_%s"),Folder,*Name,*Name);
            UAnimSequence* Anim=LoadObject<UAnimSequence>(nullptr,*Path);
            checkf(Anim,TEXT("Missing authored sequence %s"),*Path);
            Clips.Add(FName(*Name),Anim);
        }
    };
    Add(TEXT("Actions/Standing"),TEXT("Idle Ready"));
    Add(TEXT("Actions/Jianghu"),TEXT("Jump DoubleJump Glide Land Light1 Light2 Light3 Heavy Wind WindHeavy WindSpin Guard Parry Dodge DodgeLeft DodgeRight DodgeForward Ultimate Hurt Broken Pursuit Finisher"));
    Add(TEXT("Duel/Jianghu"),TEXT("Travel Trot Sprint CircleF CircleB CircleL CircleR BraceF BraceB BraceL BraceR"));
    Add(TEXT("Duel/Jianghu"),TEXT("DepartL DepartR GatherL GatherR PivotL PivotR"));
}

void ASwordFighter::UseMesh(bool Master)
{
    const TCHAR* Path=Master ? TEXT("/Game/Qingxi/Duel/Jianghu/SK_XieGuhong.SK_XieGuhong") :
        TEXT("/Game/Qingxi/Hero/Jianghu/SK_ShenXingzhou.SK_ShenXingzhou");
    auto* Model=LoadObject<USkeletalMesh>(nullptr,Path);
    check(Model);
    GetMesh()->SetSkeletalMeshAsset(Model);
    GetMesh()->SetRelativeScale3D(FVector(Master ? 1.035 : 1.));
    GetMesh()->SetAnimInstanceClass(USwordMotion::StaticClass());
    if (auto* Anim=Cast<USwordMotion>(GetMesh()->GetAnimInstance()))
        Anim->Sample.First=Clips.FindChecked(Master ? TEXT("Ready") : TEXT("Idle"));
}

void ASwordFighter::DressMaster()
{
    check(!HasActorBegunPlay());
    bMaster=true;
    GetCharacterMovement()->bCanWalkOffLedges=false;
}

void ASwordFighter::CalcCamera(float DeltaTime,FMinimalViewInfo& OutResult)
{
    if (auto* PC=Cast<ASwordPlayer>(Controller))
    {
        PC->FrameCamera(DeltaTime,OutResult);
        return;
    }
    Super::CalcCamera(DeltaTime,OutResult);
}

void ASwordFighter::ResetAt(FVector Place,double Heading)
{
    UCharacterMovementComponent* M=GetCharacterMovement();
    M->StopMovementImmediately();
    M->SetMovementMode(MOVE_Walking);
    M->GravityScale=2.142857f;
    SetActorLocationAndRotation(Place,FRotator(0,Heading,0),false,nullptr,ETeleportType::TeleportPhysics);
    LastPoint=Place;
    Leap=0; bGlide=bBoost=false; LastAim=Heading; Landing=0.; Reaction=0;
    LastSerial=-1; Cycle=0; GroundSpeed=0.f;
    LastGroup=TransferClip=NAME_None;
    TurnClock=TurnDuration=TurnArc=AimLead=BankAngle=TorsoPitch=ClothDrag=PrevSpeed=0.f;
    bTeleport=true; bTravelling=false; bStartingTurn=false;
    LinkClock=LinkDuration=GaitSpeed=0.f;
    ++PlantSerial;
}

void ASwordFighter::Drive(const Body& B,FVector Start,double FrameSeconds,double MoveSeconds,bool Roaming)
{
    auto* M=GetCharacterMovement();
    const FVector End(B.Pos.X*100.,B.Pos.Y*100.,Start.Z);
    const FVector Travel=(End-Start)/FMath::Max(FrameSeconds,1.e-5);
    M->Velocity.X=Travel.X;
    M->Velocity.Y=Travel.Y;
    const double Aim=FMath::RadiansToDegrees(FMath::Atan2(B.Face.Y,B.Face.X));
    FaceCourse(Aim,MoveSeconds,Roaming && B.Act==Action::Free && !B.Air,B.Swing() || B.Act==Action::Guard);
    SetActorRotation(FRotator(0,LastAim,0));
}

bool ASwordFighter::AirStep(Duel& Round)
{
    auto* M=GetCharacterMovement();
    if (Round.Hero.Act==Action::Hurt || Round.Hero.Act==Action::Bow || Leap>=2) return false;
    if (M->IsFalling() && Leap==0) Leap=1;
    if (Leap>0 && Round.Qi<12.) return false;
    ++Leap; bBoost=Leap==2; LiftTime=0.; bGlide=false;
    if (bBoost) Round.Qi-=12.;
    const double V=FMath::Max(M->Velocity.Z,0.);
    LaunchSpeed=FMath::Sqrt(V*V+(bBoost ? 672.*672. : 785.*785.));
    M->SetMovementMode(MOVE_Falling);
    M->Velocity.Z=LaunchSpeed;
    Landing=0;
    return true;
}

void ASwordFighter::Lift(Duel& Round,bool Held,double Dt)
{
    auto* M=GetCharacterMovement();
    Landing=FMath::Max(0.,Landing-Dt);
    if (M->IsMovingOnGround())
    {
        if (Leap) Landing=.19;
        Leap=0;
    }
    else if (M->IsFalling() && Leap==0) Leap=1;
    if (!Held || M->Velocity.Z<=0. || Leap!=2) bBoost=false;
    if (bBoost)
    {
        const double Old=FMath::SmoothStep(.07,.5,LiftTime);
        LiftTime=FMath::Min(.5,LiftTime+Dt);
        const double Gain=FMath::SmoothStep(.07,.5,LiftTime)-Old;
        const double Next=FMath::Sqrt(M->Velocity.Z*M->Velocity.Z+Gain*(1835.*1835.-672.*672.));
        LaunchSpeed+=Next-M->Velocity.Z;
        M->Velocity.Z=Next;
        if (LiftTime>=.5) bBoost=false;
    }
    bGlide=Held && Leap==2 && M->Velocity.Z< -210. && Round.Qi>1.;
    M->GravityScale=bGlide ? .25f : 2.142857f;
    if (bGlide)
    {
        Round.Qi=FMath::Max(0.,Round.Qi-28.*Dt);
        M->Velocity.Z=FMath::Max(-310.,M->Velocity.Z);
    }
}

void ASwordFighter::Flinch(bool Strong)
{
    Reaction=.205;
    ReactionScale=Strong ? 1. : .56;
}

FSwordLeg ASwordFighter::Leg(bool Right) const
{
    const auto* MeshComponent=GetMesh();
    return {MeshComponent->GetSocketLocation(Right ? TEXT("ThighR") : TEXT("ThighL")),
            MeshComponent->GetSocketLocation(Right ? TEXT("ShinR") : TEXT("ShinL")),
            MeshComponent->GetSocketLocation(Right ? TEXT("FootR") : TEXT("FootL"))};
}

void ASwordFighter::Animate(const Duel& D,double Step,double RealDt)
{
    auto* Anim=Cast<USwordMotion>(GetMesh()->GetAnimInstance());
    if (!Anim) return;
    const Body& B=bMaster ? static_cast<const Body&>(D.Foe) : D.Hero;
    const FVector Travel=GetActorLocation()-LastPoint;
    LastPoint=GetActorLocation();
    const float Moved=Travel.Size2D()*.01f;
    const float Fast=FMath::Min(Moved/FMath::Max(.001,RealDt),10.);
    // Stop the stride clock as soon as the actor is planted. Smoothing
    // the last few cm/s kept a single bent pass pose visible at rest.
    GroundSpeed=(D.Result() || (Moved<.00035f && Step>0.)) ? 0.f :
        FMath::FInterpTo(GroundSpeed,Fast,Step,27.f);
    Breath+=Step; Reaction=FMath::Max(0.,Reaction-Step);
    bStepSound=false;
    FSwordSample S;
    S.Advance=Step;
    FName Group=NAME_None;
    S.Teleport=bTeleport;
    bTeleport=false;
    auto Use=[&](FName Name,double Where,float Fade)
    {
        CurrentClip=Name; Group=Name; S.Phase=Where; S.Fade=Fade;
    };
    const bool Fighting=D.State!=Mode::Roam;
    const bool Ready=bMaster || Fighting;
    const bool Defending=B.Act==Action::Guard || (bMaster && D.Foe.Guard);
    TravelPose(S,D,B,Travel,Moved,Step,Defending);
    using A=Action;
    switch (B.Act)
    {
    case A::Free:
    case A::Guard:
        if (Leap>0)
        {
            const double Vz=GetCharacterMovement()->Velocity.Z;
            if (bGlide) Use(TEXT("Glide"),FMath::Frac(Breath*.81),.155f);
            else
            {
                const double Phase=FMath::Clamp(.5-.5*Vz/FMath::Max(700.,LaunchSpeed),.0,.966);
                Use(Leap==2 ? TEXT("DoubleJump") : TEXT("Jump"),Phase,.075f);
            }
        }
        else if (Landing>.05 && !Defending && GroundSpeed<1.1f)
            Use(TEXT("Land"),(.19-Landing)/.19,.077f);
        else if (S.StrideA)
        {
            S.First=S.StrideA;
            S.Second=S.StrideB;
            S.Mix=S.StrideMix;
            S.Phase=S.StridePhase;
            S.Fade=Fighting || Defending ? .104f : .126f;
            Group=Defending ? TEXT("GuardSteps") : Fighting ? TEXT("Circle") : TEXT("Locomotion");
        }
        else if (Defending) Use(TEXT("Guard"),FMath::Frac(Breath*.57),.075f);
        else Use(bMaster ? TEXT("Ready") : TEXT("Idle"),FMath::Frac(Breath*(bMaster ? .247 : .289)),D.Result() ? .32f : .145f);
        break;
    case A::Dodge:
        {
            const double Side=B.DashDir.Dot(B.Face.Right());
            Use(FMath::Abs(Side)>.64 ? (Side>0 ? TEXT("DodgeRight") : TEXT("DodgeLeft")) :
                B.DashDir.Dot(B.Face)>.0 ? TEXT("DodgeForward") : TEXT("Dodge"),B.Phase(),.051f);
        }
        break;
    case A::Wind:
        Use(D.Foe.Nova ? TEXT("WindSpin") : D.Foe.Power ? TEXT("WindHeavy") : TEXT("Wind"),B.Phase(),.099f);
        break;
    case A::Hurt: Use(TEXT("Hurt"),B.Phase(),.054f); break;
    case A::Parry: Use(TEXT("Parry"),B.Phase(),.042f); break;
    case A::Broken: Use(TEXT("Broken"),B.Phase(),.087f); break;
    case A::Bow: Use(TEXT("Broken"),FMath::Min(.53,B.Phase()),.135f); break;
    default:
        {
            static const FName Cuts[]={TEXT("Light1"),TEXT("Light2"),TEXT("Light3"),TEXT("Heavy"),
                                      TEXT("Pursuit"),TEXT("Finisher"),TEXT("Ultimate")};
            Use(Cuts[int(B.Act)-int(A::Light1)],B.Phase(),bMaster ? .046f : B.Act==Action::Heavy ? .115f : .080f);
        }
        break;
    }
    if (Group!=LastGroup || B.Serial!=LastSerial)
    {
        LastGroup=Group;
        LastSerial=B.Serial;
        ++Transition;
    }
    S.Cut=Transition;
    if (!S.First) S.First=Clips.FindChecked(CurrentClip);
    Anim->Sample=S;
    // A slight chest recoil preserves committed swings and does not alter their hit timing.
    const float FlinchWeight=FMath::Sin(PI*Reaction/.205)*ReactionScale;
    const double RestAngle=FMath::Frac(Breath*.267+(bMaster ? .42 : .0));
    const float Blink=FMath::Max(0.,1.-FMath::Abs(RestAngle-.96)*48.);
    GetMesh()->SetMorphTarget(TEXT("Blink"),FMath::Max(Blink,.59f*FlinchWeight));
    GetMesh()->SetMorphTarget(TEXT("Resolve"),Ready ? .46f : .12f);
    GetMesh()->SetMorphTarget(TEXT("Wince"),FlinchWeight*.8f);
    GetMesh()->SetRelativeRotation(FRotator(-4.3*FlinchWeight,90.+4.2*FlinchWeight,0.));
}
