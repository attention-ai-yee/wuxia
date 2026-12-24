#include "SwordPlayer.h"
#if !UE_BUILD_SHIPPING
#include "SwordFighter.h"
#include "Components/SkeletalMeshComponent.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "InputKeyEventArgs.h"
#include "UnrealClient.h"
#include "AudioMixerBlueprintLibrary.h"

// Exercise the actual input stack in a development game process. No damage,
// timer, position, random seed, or artificial combat states are injected here.
// Timecodes assume -deterministic -fps=30.
void ASwordPlayer::TestPad()
{
    TSet<FKey> Wanted;
    const auto Hold=[this,&Wanted](FKey Key,int First,int End)
    {
        if (FilmTick>=First && FilmTick<End) Wanted.Add(Key);
    };
    if (Scenario==TEXT("Swap"))
    {
        // A fresh player controller is created for each map. Exercise the
        // same debug key bindings as the playable development build.
        static int32 Crossings=0;
        if (FilmTick==32 && Crossings<4)
        {
            Wanted.Add(bNight ? EKeys::V : EKeys::B);
            ++Crossings;
        }
    }
    else if (Scenario==TEXT("Flow"))
    {
        Hold(EKeys::H,17,19);
        // Start, transfer weight onto the outside foot, then brake.
        Hold(EKeys::D,30,65); Hold(EKeys::LeftAlt,30,66);
        // Jog in the opposite direction, turn 90 degrees and accelerate.
        Hold(EKeys::A,87,122); Hold(EKeys::W,122,180);
        Hold(EKeys::LeftShift,145,210); Hold(EKeys::S,180,210);
        // Run into a single cut, run out, then plant for a heavy cut.
        Hold(EKeys::D,234,277); Hold(EKeys::J,251,253);
        Hold(EKeys::A,291,327); Hold(EKeys::E,306,309);
        Hold(EKeys::W,349,401); Hold(EKeys::LeftShift,349,402);
        Hold(EKeys::J,365,368); Hold(EKeys::J,377,379);
    }
    else if (Scenario==TEXT("Footwork"))
    {
        Hold(EKeys::H,10,12);
        Hold(EKeys::W,32,58); Hold(EKeys::S,58,93);
        Hold(EKeys::LeftAlt,32,94); Hold(EKeys::D,116,130);
        Hold(EKeys::A,130,160); Hold(EKeys::LeftShift,116,160);
        Hold(EKeys::D,174,186); Hold(EKeys::A,190,192);
        Hold(EKeys::W,196,199); Hold(EKeys::S,201,204);
        Hold(EKeys::D,209,216); Hold(EKeys::J,216,218);
        Hold(EKeys::T,263,265); Hold(EKeys::A,272,291); Hold(EKeys::J,281,298);
        Hold(EKeys::X,326,328);
    }
    else if (Scenario==TEXT("Stance"))
    {
        // Inspect both profiles. An actual side step turns the hero 90 degrees.
        Hold(EKeys::H,13,15);
        Hold(EKeys::D,21,31);
        Hold(EKeys::J,102,105);
        Hold(EKeys::K,157,164);
        Hold(EKeys::T,217,219);
        Hold(EKeys::X,239,241);
    }
    else if (Scenario==TEXT("Walk"))
    {
        Hold(EKeys::W,30,246); Hold(EKeys::LeftAlt,30,114);
        Hold(EKeys::LeftShift,170,226); Hold(EKeys::D,246,267);
        Hold(EKeys::S,276,326);
    }
    else if (Scenario==TEXT("Side"))
    {
        Hold(EKeys::H,15,17);
        Hold(EKeys::D,37,87); Hold(EKeys::LeftAlt,36,88);
        Hold(EKeys::A,96,147); Hold(EKeys::D,156,188); Hold(EKeys::LeftShift,156,188);
    }
    else if (Scenario==TEXT("Roof") || Scenario==TEXT("Hop") || Scenario==TEXT("Inn"))
    {
        Hold(EKeys::W,30,82);
        Hold(EKeys::SpaceBar,90,93);
        Hold(EKeys::SpaceBar,101,Scenario==TEXT("Hop") ? 103 : 118);
        if (Scenario!=TEXT("Hop"))
        {
            Hold(EKeys::LeftShift,107,144);
            Hold(Scenario==TEXT("Inn") ? EKeys::A : EKeys::D,110,141);
        }
    }
    else
    {
        if (Scenario==TEXT("Master")) Hold(EKeys::Three,24,26);
        if (Scenario==TEXT("Loadout")) { Hold(EKeys::One,22,24); Hold(EKeys::Two,26,28); }
        Hold(EKeys::T,41,43);
        if (Scenario==TEXT("Light"))
        {
            Hold(EKeys::LeftMouseButton,62,105); Hold(EKeys::E,106,131);
            Hold(EKeys::LeftMouseButton,146,209); Hold(EKeys::R,217,219);
            Hold(EKeys::A,220,254); Hold(EKeys::C,225,227); Hold(EKeys::F,263,264);
        }
        if (Scenario==TEXT("Practice") || Scenario==TEXT("Master") || Scenario==TEXT("Loadout"))
        {
            if (Round.Active() && Round.Hero.Act!=Jian::Action::Guard)
            {
                if (Round.CanFinish()) Wanted.Add(EKeys::E);
                else if (Round.CanChase()) Wanted.Add(EKeys::LeftMouseButton);
                else if (Round.Foe.ImpactIn()<.12 && Round.Foe.ImpactIn()>0)
                {
                    if (Round.Score.Dodges==0 && Round.Score.Parries>=1) Wanted.Add(EKeys::C);
                    else Wanted.Add(EKeys::RightMouseButton);
                }
                else if (Round.Focus>=100 && !Round.Hero.Swing()) Wanted.Add(EKeys::F);
            }
            if (Scenario==TEXT("Practice")) { Hold(EKeys::T,427,429); Hold(EKeys::X,472,474); }
        }
        if (Scenario==TEXT("Guard")) { Hold(EKeys::RightMouseButton,60,175); Hold(EKeys::R,190,192); }
        if (Scenario==TEXT("Help")) { Hold(EKeys::Tab,20,22); Hold(EKeys::Tab,32,34); Hold(EKeys::Tab,67,69); }
        if (Scenario==TEXT("Keys")) { Hold(EKeys::One,64,118); Hold(EKeys::Three,119,141);
            Hold(EKeys::K,162,190); Hold(EKeys::L,195,198); Hold(EKeys::J,230,249); Hold(EKeys::X,275,277); }
        if (Scenario==TEXT("Charge")) { Hold(EKeys::W,46,59); Hold(EKeys::E,50,83); Hold(EKeys::E,90,92); }
    }
    const auto Send=[this](FKey Key,bool Down)
    {
        InputKey(FInputKeyEventArgs(nullptr,FInputDeviceId::CreateFromInternalId(0),Key,
            Down ? IE_Pressed : IE_Released,Down ? 1.f : 0.f,false,FPlatformTime::Cycles64()));
    };
    for (FKey K : Pad) if (!Wanted.Contains(K)) Send(K,false);
    for (FKey K : Wanted) if (!Pad.Contains(K)) Send(K,true);
    Pad=MoveTemp(Wanted);
}

void ASwordPlayer::TraceMotion() const
{
    if (Scenario.IsEmpty() || !FilmTick) return;
    const auto* Mesh=Hero->GetMesh();
    // Post-update transforms, matched to the same rendered frame.
    FString Sample=FString::Printf(TEXT("%d %s %.5f %.5f"),FilmTick-1,*Hero->CurrentClip.ToString(),
                                  Hero->GetActorRotation().Yaw,Hero->Cycle);
    const auto Add=[&](const FVector& V) { Sample+=FString::Printf(TEXT(" %.3f %.3f %.3f"),V.X,V.Y,V.Z); };
    Add(Hero->GetActorLocation());
    for (FName Bone : {FName(TEXT("Pelvis")),FName(TEXT("Chest")),FName(TEXT("Head")),
          FName(TEXT("UpperL")),FName(TEXT("UpperR")),FName(TEXT("FootL")),FName(TEXT("FootR")),
          FName(TEXT("Grip")),FName(TEXT("BladeTip")),FName(TEXT("Silk5"))})
        Add(Mesh->GetSocketLocation(Bone));
    UE_LOG(LogTemp,Display,TEXT("[Sword] MOTION %s"),*Sample);
}

void ASwordPlayer::TraceFrame()
{
    // Capture only Unreal's own master submix, synchronized to simulation steps.
    int32 AudioEnd=0;
    if (!Capture.IsEmpty() && FParse::Value(FCommandLine::Get(),TEXT("JianMix="),AudioEnd) && AudioEnd>11)
    {
        if (FilmTick==10)
            UAudioMixerBlueprintLibrary::StartRecordingOutput(this,AudioEnd/30.f);
        if (FilmTick==AudioEnd)
            UAudioMixerBlueprintLibrary::StopRecordingOutputToAnyPath(this,EAudioRecordingExportType::WavFile,TEXT("GameMix"),Capture);
    }
    const auto* Mesh=Hero->GetMesh();
    // The skeletal pose has been evaluated by the end of the previous tick.
    // Compare hip-to-knee with knee-to-ankle on each side, not the spine tilt.
    if (FilmTick>1)
    {
        UE_LOG(LogTemp,Display,TEXT("[Sword] KNEE %d %.4f %.4f %.4f %.4f"),FilmTick-1,
               Hero->Leg(false).Bend(),Hero->Leg(true).Bend(),Rival->Leg(false).Bend(),Rival->Leg(true).Bend());
    }
    const FVector A=Hero->GetActorLocation(),B=Rival->GetActorLocation(),L=Mesh->GetSocketLocation(TEXT("FootL")),
                  R=Mesh->GetSocketLocation(TEXT("FootR")),Tip=Mesh->GetSocketLocation(TEXT("BladeTip"));
    UE_LOG(LogTemp,Display,TEXT("[Sword] FRAME %d %d %s %s %d %d %d %.1f %d %.3f %.3f %.3f %.2f %.2f %.2f %.2f %.2f %.2f %.2f %.2f %.2f %.2f %.2f %.2f %.2f %.2f %.2f %.3f"),
        FilmTick,int(Round.State),*Hero->CurrentClip.ToString(),*Rival->CurrentClip.ToString(),
        Round.Hero.HP,Round.Foe.HP,Round.Foe.Posture,Round.Qi,Round.Focus,Round.Hero.Phase(),Round.Foe.ImpactIn(),Round.Distance(),
        A.X,A.Y,A.Z,B.X,B.Y,B.Z,L.X,L.Y,L.Z,R.X,R.Y,R.Z,Tip.X,Tip.Y,Tip.Z,Hero->Cycle);
    if (!Capture.IsEmpty() && FilmTick>=10)
    {
        const bool All=FParse::Param(FCommandLine::Get(),TEXT("JianEveryFrame"));
        if (All || FilmTick%9==0)
        {
            const FString FramePath=FPaths::Combine(Capture,FString::Printf(TEXT("Frame_%04d.png"),FilmTick));
            FScreenshotRequest::RequestScreenshot(FramePath,false,false);
        }
    }
    ++FilmTick;
}
#endif
