#include "SwordPlayer.h"
#include "SwordFighter.h"
#include "SwordEffects.h"
#include "Camera/CameraTypes.h"
#include "Components/AudioComponent.h"
#include "Components/CapsuleComponent.h"
#include "Components/SkeletalMeshComponent.h"
#include "Engine/World.h"
#include "EngineUtils.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "Kismet/GameplayStatics.h"
#include "Sound/AmbientSound.h"
#include "Sound/SoundBase.h"

using namespace Jian;

namespace
{
V2 XY(FVector V) { return {V.X*.01,V.Y*.01}; }
V2 Heading(double Angle) { return {FMath::Cos(FMath::DegreesToRadians(Angle)),FMath::Sin(FMath::DegreesToRadians(Angle))}; }
double YawOf(const FVector& V) { return FMath::RadiansToDegrees(FMath::Atan2(V.Y,V.X)); }
void UpdateBody(Body& B,const ASwordFighter& Actor)
{
    const FVector At=Actor.GetActorLocation();
    B.Pos=XY(At); B.Z=At.Z*.01; B.Air=Actor.GetCharacterMovement()->IsFalling();
}
}

void ASwordPlayer::Prepare()
{
    Hero=Cast<ASwordFighter>(GetPawn());
    if (!Hero || !Hero->HasActorBegunPlay()) return;
    bNight=GetWorld()->GetMapName().Contains(TEXT("SparNight"));
    StartAt=GetPawn()->GetActorLocation();
    StartAt.Z=98.;
    WaitAt=StartAt+FVector(168.,-401.3,0.);
    InitialDirection=YawOf(WaitAt-StartAt);
    // Select the master before BeginPlay. Registering Shen's mesh first and
    // replacing it on the same frame leaves two different sets of morphs
    // in flight while the async render resources are being initialized.
    const FTransform Arrival(FRotator(0.,InitialDirection+180.,0.),WaitAt);
    Rival=GetWorld()->SpawnActorDeferred<ASwordFighter>(ASwordFighter::StaticClass(),Arrival,nullptr,nullptr,
        ESpawnActorCollisionHandlingMethod::AdjustIfPossibleButAlwaysSpawn);
    check(Rival);
    Rival->DressMaster();
    Rival->FinishSpawning(Arrival);
    Rival->GetCharacterMovement()->AddTickPrerequisiteActor(this);
    Hero->GetCharacterMovement()->AddTickPrerequisiteActor(this);
    Effects=GetWorld()->SpawnActor<ASwordEffects>();
    Effects->Player=this;
    Round.Reset(false,XY(StartAt),XY(WaitAt),Style,Level);
    Round.Hero.Face=Heading(-90.);
    bShowMouseCursor=false;
    SetInputMode(FInputModeGameOnly().SetConsumeCaptureMouseDown(false));
    LoadAudio();
    bReady=true;
    UE_LOG(LogTemp,Display,TEXT("[Sword] READY Map=%s Player=%s Rival=%s"),*GetWorld()->GetMapName(),
           *Hero->GetActorLocation().ToString(),*Rival->GetActorLocation().ToString());
#if !UE_BUILD_SHIPPING
    FParse::Value(FCommandLine::Get(),TEXT("JianTest="),Scenario);
    FParse::Value(FCommandLine::Get(),TEXT("JianFrames="),Capture);
    if (!Scenario.IsEmpty())
        UE_LOG(LogTemp,Display,TEXT("[Sword] SKIN_CACHE hero=%d rival=%d"),
               int32(Hero->GetMesh()->IsSkinCacheAllowed(0)),int32(Rival->GetMesh()->IsSkinCacheAllowed(0)));
#endif
}

void ASwordPlayer::BeginDuel()
{
    if (Round.Active() || Round.State==Mode::Closing) return;
    if (Round.State==Mode::Roam)
    {
        ReturnAt=Hero->GetActorLocation();
        RestoreYaw=Yaw; RestorePitch=Pitch;
    }
    // Leave clearance for a full 4.96 m dodge before reaching the bridge.
    const FVector Shore=bNight ? FVector(-82.,553.,0.) : FVector(-61.,0.,0.);
    Hero->ResetAt(StartAt+Shore,InitialDirection);
    Rival->ResetAt(WaitAt+Shore,InitialDirection+180.);
    Round.Reset(true,XY(StartAt+Shore),XY(WaitAt+Shore),Style,Level);
    Effects->Reset();
    TrainingAge=ObstaclePitch=0; HintLife=CastLife=HurtEdge=Impact=0;
    Floats.Reset(); bHelp=false; bFreeCamera=false; OrbitHold=0.;
    Yaw=InitialDirection-32.; Pitch=-11.9; Arm=553.; bCameraCut=true;
    Banner=1.3;
    PlayCue(TEXT("draw"),.64f);
    Music(true);
    UE_LOG(LogTemp,Display,TEXT("[Sword] START level=%d inner=%d sword=%d"),Level,Style.Inner,Style.Sword);
}

void ASwordPlayer::EndDuel(bool Away)
{
    if (Round.State==Mode::Roam) return;
    const FVector Home=Away ? Hero->GetActorLocation() : ReturnAt;
    if (!Away) { Yaw=RestoreYaw; Pitch=RestorePitch; }
    Hero->ResetAt(Home,Yaw);
    Rival->ResetAt(WaitAt,InitialDirection+180.);
    Round.Reset(false,XY(Home),XY(WaitAt),Style,Level);
    Round.Hero.Face=Heading(Yaw);
    Effects->Reset(); Floats.Reset();
    bFreeCamera=false; OrbitHold=0.; Banner=CastLife=Impact=HurtEdge=0;
    Arm=475.; ObstaclePitch=0.; bCameraCut=true;
    Music(false);
    Note(TEXT("收剑   ·   切磋已结束"));
    UE_LOG(LogTemp,Display,TEXT("[Sword] ROAM returned at %s"),*Home.ToString());
}

void ASwordPlayer::ConfigureArts()
{
    if (WasInputKeyJustPressed(EKeys::One))
    {
        Style.Inner=(Style.Inner+1)%3;
        const TCHAR* Names[]={TEXT("长春诀   ·   命中回气血"),TEXT("凌虚经   ·   回气快，闪避仅需 15 真气"),TEXT("赤阳功   ·   剑伤提高，弹反多积剑意")};
        Note(Names[Style.Inner],2.1);
    }
    else if (WasInputKeyJustPressed(EKeys::Two))
    {
        Style.Sword=(Style.Sword+1)%3;
        const TCHAR* Names[]={TEXT("流云剑法   ·   三连剑更快"),TEXT("听雨剑法   ·   弹反时机更宽"),TEXT("断岳剑法   ·   重剑更易破势")};
        Note(Names[Style.Sword],2.1);
    }
    else if (WasInputKeyJustPressed(EKeys::Three))
    {
        Level=Level%3+1;
        const TCHAR* Names[]={TEXT("喂招   ·   先练格挡与弹反"),TEXT("切磋   ·   留意连斩与架剑"),TEXT("问剑   ·   截云、回风斩与半血狂澜")};
        Note(Names[Level-1],2.1);
    }
    else return;
    if (Round.State==Mode::Roam) Round.Style=Style;
    PlayCue(TEXT("ui"),.43f);
}

void ASwordPlayer::ReadCommands()
{
    if (WasInputKeyJustPressed(EKeys::Tab)) bHelp=!bHelp;
    if (WasInputKeyJustPressed(EKeys::H)) bHideUI=!bHideUI;
    if (WasInputKeyJustPressed(EKeys::Z))
    {
        bWalking=!bWalking;
        Note(bWalking ? TEXT("缓步") : TEXT("常行"));
    }
    if (WasInputKeyJustPressed(EKeys::X) && Round.State!=Mode::Roam)
    {
        EndDuel();
        return;
    }
    if (Round.State==Mode::Roam || Round.Result())
    {
        ConfigureArts();
        if (WasInputKeyJustPressed(EKeys::T))
        {
            BeginDuel();
            return;
        }
    }
    if (Round.Result() || Round.State==Mode::Closing) return;
    if (WasInputKeyJustPressed(EKeys::Q))
    {
        if (Round.Active())
        {
            bFreeCamera=!bFreeCamera;
            Note(bFreeCamera ? TEXT("自由视角") : TEXT("锁定谢孤鸿"));
            OrbitHold=0.;
        }
        else { Yaw=Hero->GetActorRotation().Yaw; Pitch=-5.; Zoom=0; }
    }
    if (WasInputKeyJustPressed(EKeys::MouseScrollUp)) Zoom=FMath::Max(-130.,Zoom-36.);
    if (WasInputKeyJustPressed(EKeys::MouseScrollDown)) Zoom=FMath::Min(230.,Zoom+36.);
    if (WasInputKeyJustPressed(EKeys::SpaceBar))
    {
        if (Hero->AirStep(Round)) PlayCue(Hero->Leap==2 ? TEXT("air_step") : TEXT("jump"),.44f);
        else if (Round.Qi<12) Note(TEXT("真气不足"));
    }
    if (WasInputKeyJustPressed(EKeys::LeftMouseButton) || WasInputKeyJustPressed(EKeys::J) ||
        (Round.Active() && WasInputKeyJustPressed(EKeys::One))) Round.Press(Key::Light);
    if (WasInputKeyJustPressed(EKeys::E) || WasInputKeyJustPressed(EKeys::L) ||
        (Round.Active() && WasInputKeyJustPressed(EKeys::Three))) Round.Press(Key::Heavy);
    if (WasInputKeyJustPressed(EKeys::F)) Round.Press(Key::Ultimate);
    if (WasInputKeyJustPressed(EKeys::RightMouseButton) || WasInputKeyJustPressed(EKeys::K) ||
        (Round.Active() && WasInputKeyJustPressed(EKeys::Two))) Round.Press(Key::Defend);
    if (WasInputKeyJustPressed(EKeys::C) || WasInputKeyJustPressed(EKeys::LeftControl)) Round.Press(Key::Dash);
    if (WasInputKeyJustPressed(EKeys::R)) Round.Tonic();
}

void ASwordPlayer::Simulate(double Dt)
{
    const auto Held=[this](FKey K){ return IsInputKeyDown(K); };
    const FVector P=Hero->GetActorLocation(), R=Rival->GetActorLocation();
    UpdateBody(Round.Hero,*Hero); UpdateBody(Round.Foe,*Rival);
    const V2 Front=Round.Active() && !bFreeCamera ? XY(R-P).Unit() : Heading(Yaw);
    Inputs Keys;
    Keys.Light=Held(EKeys::LeftMouseButton) || Held(EKeys::J) || (Round.Active() && Held(EKeys::One));
    Keys.Defend=Held(EKeys::RightMouseButton) || Held(EKeys::K) || (Round.Active() && Held(EKeys::Two));
    Keys.Heavy=Held(EKeys::E) || Held(EKeys::L) || (Round.Active() && Held(EKeys::Three));
    Keys.Direction=(Front*(Held(EKeys::W)-Held(EKeys::S))+Front.Right()*(Held(EKeys::D)-Held(EKeys::A))).Unit();
    Keys.Sprint=Held(EKeys::LeftShift);
    Keys.Walk=!Keys.Sprint && (bWalking || Held(EKeys::LeftAlt));
    if (Round.Active())
    {
        FCollisionQueryParams Query(SCENE_QUERY_STAT(SwordSight),false,Hero);
        Query.AddIgnoredActor(Rival);
        // The hilt and upper torso need a direct line for ordinary cuts.
        // A descending sword may clear a waist-high stone lantern, but not
        // a wall, the eaves above its caster, or a roof over its target.
        const auto Open=[&](FVector From,FVector To)
        {
            return !GetWorld()->LineTraceTestByChannel(From,To,ECC_Visibility,Query);
        };
        Round.Sight=Open(P,R);
        Round.Overhead=false;
        Round.Detour={};
        if (!Round.Sight)
        {
            const FVector Peak=(R+P)*.5+FVector(0.,0.,194.);
            Round.Overhead=Open(P+FVector(0.,0.,35.),Peak) && Open(Peak,R+FVector(0.,0.,35.));
            const FVector Toward=(P-R).GetSafeNormal2D();
            const FVector Along=FVector::UpVector^Toward;
            double Best=-1.e6;
            for (double Sign : {-1.,1.})
            {
                const FVector Side=Along*Sign;
                const FVector Via=R+Side*114.+Toward*22.;
                if (!Open(R,Via)) continue;
                const double Score=(Open(Via,P) ? 1.e4 : 0.)-FMath::Abs(Via.X);
                if (Score>Best) { Best=Score; Round.Detour=XY(Via-R).Unit(); }
            }
        }
        TrainingAge+=Dt;
        if (FVector::Dist2D(P,StartAt)>2300. || (!Round.Hero.Air && P.Z>StartAt.Z+250.))
        {
            EndDuel(true); return;
        }
    }
    double Motion=0;
    for (double Left=FMath::Min(Dt,.125);Left>1.e-7;)
    {
        const double Part=FMath::Min(Left,1./120.);
        Motion+=FMath::Max(0.,Part-Round.Freeze);
        Round.Step(Part,Keys);
        Left-=Part;
    }
    if (Round.State==Mode::Roam) Round.Qi=100.;
    const int32 LastLeap=Hero->Leap;
    Hero->Lift(Round,Held(EKeys::SpaceBar),Motion);
    if (LastLeap && !Hero->Leap) PlayCue(TEXT("land"),.375f);
    Hero->Drive(Round.Hero,P,Dt,Motion,Round.State==Mode::Roam);
    Rival->Drive(Round.Foe,R,Dt,Motion);
    Hero->Animate(Round,Motion,Dt);
    Rival->Animate(Round,Motion,Dt);
    if (Hero->bStepSound)
    {
        const FName Walk[]={TEXT("step"),TEXT("step_b"),TEXT("step_c")};
        const FName Tile[]={TEXT("tile"),TEXT("tile_b"),TEXT("tile_c")};
        PlayCue(P.Z>StartAt.Z+220. ? Tile[Steps%3] : Walk[Steps%3],Round.Active() ? .144f : .24f,1.f+(Steps%3-1)*.036f);
        ++Steps;
    }
    HandleNotices();
    Round.Events.clear();
}

void ASwordPlayer::PlayerTick(float DeltaSeconds)
{
#if !UE_BUILD_SHIPPING
    if (bReady && !Scenario.IsEmpty()) TestPad();
#endif
    Super::PlayerTick(DeltaSeconds);
    if (!bReady) Prepare();
    if (!bReady || DeltaSeconds<=0.f || UGameplayStatics::IsGamePaused(this)) return;
    TickUI(DeltaSeconds);
    float Dx=0,Dy=0;
    GetInputMouseDelta(Dx,Dy);
    if (FMath::Abs(Dx)+FMath::Abs(Dy)>.004f && !Round.Result())
    {
        Yaw+=FMath::Clamp(Dx*1.65f,-21.f,21.f);
        Pitch=FMath::Clamp(Pitch-FMath::Clamp(Dy*1.34f,-12.f,12.f),-64.,17.);
        if (Round.Active()) OrbitHold=.71;
    }
    ReadCommands();
    Simulate(DeltaSeconds);
#if !UE_BUILD_SHIPPING
    if (!Scenario.IsEmpty()) TraceFrame();
#endif
}

void ASwordPlayer::FrameCamera(float Dt,FMinimalViewInfo& Out)
{
    if (!bReady || !Hero || !Rival)
    {
        Out.Location=GetPawn() ? GetPawn()->GetActorLocation()+FVector(0,475,100) : FVector::ZeroVector;
        Out.Rotation=FRotator(-7,-90,0);
        Out.FOV=72.f;
        return;
    }
    const FVector A=Hero->GetActorLocation(),B=Rival->GetActorLocation();
    const FVector Offset=B-A;
    const bool Fight=Round.State!=Mode::Roam;
    const bool Lock=Fight && !bFreeCamera;
    const double Gap=Offset.Size2D();
    if (Lock && OrbitHold<=0.)
    {
        const double Goal=YawOf(Offset)-FMath::GetMappedRangeValueClamped(FVector2D(160.,700.),FVector2D(45.,26.),Gap);
        Yaw+=FMath::Clamp(FMath::FindDeltaAngleDegrees(Yaw,Goal)*(1.-FMath::Exp(-5.1*Dt)),-152.*Dt,152.*Dt);
        Pitch=FMath::FInterpTo(Pitch,-11.9-FMath::Min(8.,FMath::Abs(Offset.Z)*.025),Dt,3.75);
    }
    const double BaseDist=Lock ? FMath::Clamp(429.+.265*Gap,459.,795.) : 459.;
    const FVector Target=A+(Lock ? (B-A)*.39 : FVector::ZeroVector)+FVector(0,0,Lock ? 15. : 21.);
    if (bCameraCut)
    {
        FocusPoint=Target; Arm=BaseDist+Zoom; bCameraCut=false;
    }
    const FVector Lag=FMath::VInterpTo(FocusPoint,Target,Dt,Lock ? 11.3 : 18.5)-Target;
    FocusPoint=Target+Lag.GetClampedToMaxSize(Lock ? 118. : 59.);
    Arm=FMath::FInterpTo(Arm,BaseDist+Zoom,Dt,4.2);
    FRotator View(Pitch,Yaw,0);
    const FVector Side=View.RotateVector(FVector::RightVector);
    const double Wave=KickTime>0. ? Kick/KickTime : 0.;
    const double Shock=Wave*Wave*KickScale;
    FCollisionQueryParams Ray(SCENE_QUERY_STAT(CombatCamera),false,Hero);
    Ray.AddIgnoredActor(Rival);
    auto Sweep=[&](const FRotator& Angle,FVector& End)
    {
        FHitResult Hit;
        End=FocusPoint-Angle.Vector()*(Arm-9.*Shock)+Side*(Lock ? 1. : 27.);
        // A midpoint can lie inside a pillar when the fighters are on
        // opposite sides. Always start the sweep inside the hero's capsule.
        const FVector Pivot=Lock ? A+FVector(0.,0.,51.) : FocusPoint;
        if (!GetWorld()->SweepSingleByChannel(Hit,Pivot,End,FQuat::Identity,ECC_Camera,
                                               FCollisionShape::MakeSphere(12.f),Ray)) return 1.f;
        End=Hit.Location+Hit.Normal*1.8;
        return Hit.Time;
    };
    float Clearance=Sweep(View,Out.Location);
    // Rising over low obstacles keeps both actors in frame. Keep the input
    // pitch intact and lower the camera gently when the obstruction passes.
    if (Lock)
    {
        double Lift=0.;
        if (Clearance<.78f)
        {
            for(double Angle=12.; Angle<=54. && Pitch-Angle>=-72.; Angle+=10.)
            {
                FVector Candidate;
                const float Free=Sweep(FRotator(Pitch-Angle,Yaw,0),Candidate);
                if (Free>Clearance+.04f) { Clearance=Free; Lift=Angle; }
                if (Clearance>.9f) break;
            }
        }
        ObstaclePitch=FMath::FInterpTo(ObstaclePitch,Lift,Dt,Lift>ObstaclePitch ? 14. : 3.5);
        if (ObstaclePitch>.04)
        {
            View.Pitch-=ObstaclePitch;
            if (Sweep(View,Out.Location)<.4f && Lift>ObstaclePitch)
            {
                ObstaclePitch=Lift;
                View.Pitch=Pitch-ObstaclePitch;
                Sweep(View,Out.Location);
            }
        }
    }
    Out.Rotation=View+FRotator(Shock*.43*FMath::Cos(Kick*133.),Shock*.29*FMath::Sin(Kick*124.),-.15*Shock);
    Out.FOV=(Lock ? 70.5f : 72.f)-Shock*.54;
    Out.bConstrainAspectRatio=false;
}

void ASwordPlayer::LoadAudio()
{
    const auto Add=[this](const TCHAR* Folder,const TCHAR* List)
    {
        TArray<FString> Names;
        FString(List).ParseIntoArrayWS(Names);
        for (const FString& Name:Names)
        {
            const FString Path=FString::Printf(TEXT("/Game/Qingxi/%s%s.%s"),Folder,*Name,
                *(FString(Folder).RightChop(FString(Folder).Find(TEXT("/"))+1)+Name));
            USoundBase* Wave=LoadObject<USoundBase>(nullptr,*Path);
            if (Wave) Sounds.Add(FName(*Name),Wave);
            else UE_LOG(LogTemp,Warning,TEXT("[Sword] Missing sound %s"),*Path);
        }
    };
    Add(TEXT("Sound/QX_"),TEXT("air_step jump land dash cloth step step_b step_c draw slash backcut circlecut heavycut ultimate deflect"));
    Add(TEXT("Duel/JY_"),TEXT("brace cue incoming strike strike_b weight wound final gather pursuit evade heal good reversal chime tile tile_b tile_c ui encounter"));
    for (TActorIterator<AAmbientSound> It(GetWorld());It;++It)
    {
        UAudioComponent* Audio=It->GetAudioComponent();
        if (!Audio || !Audio->GetSound()) continue;
        const FName Key=Audio->GetSound()->GetFName();
        if (Key==TEXT("QX_Valley") || Key==TEXT("QX_Moon")) ScenicMusic.Add(Audio);
    }
}

void ASwordPlayer::Music(bool Start)
{
    for (UAudioComponent* Scenic : ScenicMusic)
        if (IsValid(Scenic)) Scenic->AdjustVolume(.56f,Start ? .052f : 1.f);
    if (Start)
    {
        if (!BattleMusic && Sounds.Contains(TEXT("encounter")))
            BattleMusic=UGameplayStatics::CreateSound2D(this,Sounds[TEXT("encounter")],.56f,1.f,0.f,nullptr,false,false);
        if (BattleMusic && !BattleMusic->IsPlaying()) BattleMusic->FadeIn(.58f,.56f);
        else if (BattleMusic) BattleMusic->AdjustVolume(.3f,.56f);
    }
    else if (BattleMusic) BattleMusic->FadeOut(.57f,.0f);
}

void ASwordPlayer::PlayCue(FName Sound,float Loudness,float PitchRate)
{
    if (auto* Wave=Sounds.Find(Sound)) UGameplayStatics::PlaySound2D(this,*Wave,Loudness,PitchRate);
}

void ASwordPlayer::KickView(double Scale,double Time)
{
    KickScale=Scale; KickTime=Kick=Time;
}

void ASwordPlayer::Note(const FString& Message,double Seconds) { Hint=Message; HintLife=Seconds; }
void ASwordPlayer::Calligraphy(const FString& Name,const FLinearColor& Colour,double Seconds)
{
    BrushTitle=Name; CastTint=Colour; CastLife=Seconds;
}

void ASwordPlayer::TickUI(double Dt)
{
    Clock+=Dt;
    const auto Dec=[Dt](double& V){ V=FMath::Max(0.,V-Dt); };
    Dec(HintLife); Dec(CastLife); Dec(Impact); Dec(HurtEdge); Dec(Kick); Dec(OrbitHold); Dec(Banner);
    for (auto& Float : Floats) Float.Age+=Dt;
    Floats.RemoveAll([](const FSwordText& V){ return V.Age>=V.Duration; });
}

void ASwordPlayer::HandleNotices()
{
    static const FLinearColor Gold(1.f,.67f,.245f), Ice(.43f,1.f,.886f), Red(1.f,.30f,.192f);
    for (const Notice& N : Round.Events)
    {
        Effects->Flash(N);
        using E=Event;
        using A=Action;
        const bool Heavy=N.Move==A::Heavy || N.Move==A::Finisher || N.Move==A::Light3 || N.Move==A::Ultimate;
        const auto Status=[this](ASwordFighter* Actor,FString Word,FLinearColor Colour,bool Big)
        {
            Floats.Add({Word,Actor->GetActorLocation()+FVector(0.,0.,Big ? 109. : 87.),Colour,0.,Big ? .84 : .63,Big});
        };
        if (N.Amount>0)
        {
            const bool Heal=N.What==E::Heal;
            Status(Heal || N.Rival ? Hero : Rival,FString::Printf(TEXT("%s%d"),Heal ? TEXT("+") : TEXT("−"),N.Amount),
                   Heal ? Ice : N.Rival ? Red : Heavy ? Gold : FLinearColor::White,Heavy || N.What==E::Counter);
        }
        switch (N.What)
        {
        case E::Swing:
            PlayCue(N.Move==A::Light2 ? TEXT("backcut") : N.Move==A::Light3 ? TEXT("circlecut") :
                    Heavy ? TEXT("heavycut") : TEXT("slash"),N.Rival ? .38f : .51f,N.Rival ? .88f : 1.f);
            break;
        case E::Landed:
            PlayCue(Heavy ? TEXT("weight") : Round.Streak%2 ? TEXT("strike") : TEXT("strike_b"),Heavy ? .81f : .61f);
            Rival->Flinch(Heavy); KickView(Heavy ? 1.14 : .61); Impact=Heavy ? .28 : .16;
            break;
        case E::Clash: PlayCue(TEXT("brace"),.68f); Calligraphy(TEXT("架剑"),Gold,.47); KickView(.49); break;
        case E::Braced: PlayCue(TEXT("brace"),.57f); Hero->Flinch(false); KickView(.58); break;
        case E::Counter:
            PlayCue(TEXT("deflect"),.88f); PlayCue(TEXT("chime"),.39f,1.1f); KickView(1.26,.24);
            Calligraphy(TEXT("听风"),Gold); Impact=.26; Rival->Flinch(true); break;
        case E::Wounded:
            PlayCue(TEXT("wound"),.65f); KickView(1.1); Hero->Flinch(true); HurtEdge=.39; break;
        case E::Break: PlayCue(TEXT("final"),.46f,1.28f); Calligraphy(TEXT("破势"),Gold,.77); break;
        case E::Dash: PlayCue(TEXT("dash"),.49f); break;
        case E::Evade: PlayCue(TEXT("evade"),.61f); Calligraphy(TEXT("踏影"),Ice); break;
        case E::Chase: PlayCue(TEXT("pursuit"),.52f); Calligraphy(TEXT("掠影追风"),Ice); break;
        case E::Finish: PlayCue(TEXT("final"),.83f); Calligraphy(TEXT("一剑定川"),Gold); KickView(1.61,.24); break;
        case E::Windup: PlayCue(TEXT("incoming"),.42f,Round.Foe.Power ? .85f : 1.05f); break;
        case E::Cue: PlayCue(TEXT("cue"),.72f); break;
        case E::Riposte: PlayCue(TEXT("reversal"),.64f); break;
        case E::Enrage: Calligraphy(TEXT("狂澜"),Red,1.06); PlayCue(TEXT("reversal"),.68f,.85f); break;
        case E::Charge: PlayCue(TEXT("gather"),.53f); break;
        case E::Charged: PlayCue(TEXT("chime"),.48f,1.19f); break;
        case E::Special: PlayCue(TEXT("ultimate"),.74f); Calligraphy(TEXT("万剑归宗"),Gold,.95); break;
        case E::Heal: PlayCue(TEXT("heal"),.52f); break;
        case E::NoQi: Note(TEXT("真气不足")); break;
        case E::NoFocus: Note(TEXT("剑意未满")); break;
        case E::Dry: Note(TEXT("回春散已用完")); break;
        case E::Full: Note(TEXT("气血充足")); break;
        case E::Win:
        case E::Loss:
            PlayCue(N.What==E::Win ? TEXT("good") : TEXT("cloth"),.64f);
            Music(false); CastLife=HintLife=0.;
            UE_LOG(LogTemp,Display,TEXT("[Sword] %s HP=%d:%d time=%.2f best=%d parry=%d evade=%d pursuit=%d finish=%d"),
                N.What==E::Win ? TEXT("VICTORY") : TEXT("DEFEAT"),Round.Hero.HP,Round.Foe.HP,Round.Score.Time,
                Round.Score.Best,Round.Score.Parries,Round.Score.Dodges,Round.Score.Pursuits,Round.Score.Finishers);
            break;
        default: break;
        }
#if !UE_BUILD_SHIPPING
        if (!Scenario.IsEmpty()) UE_LOG(LogTemp,Display,TEXT("[Sword] EVENT %d what=%d amount=%d HP=%d:%d"),
            FilmTick,int(N.What),N.Amount,Round.Hero.HP,Round.Foe.HP);
#endif
    }
}
