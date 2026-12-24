#include "SwordMotion.h"
#include "Animation/AnimSequence.h"
#include "Animation/AnimationPoseData.h"
#include "Animation/AnimInstanceProxy.h"
#include "Animation/AnimNodeBase.h"
#include "Components/SkeletalMeshComponent.h"
#include "BoneContainer.h"

namespace
{
using Index=FCompactPoseBoneIndex;

Index Bone(const FCompactPose& Pose,FName Name)
{
    const FBoneContainer& Bones=Pose.GetBoneContainer();
    return Bones.MakeCompactPoseIndex(FMeshPoseBoneIndex(Bones.GetPoseBoneIndexForBoneName(Name)));
}

FTransform Global(const FCompactPose& Pose,Index Joint)
{
    FTransform Model=Pose[Joint];
    for (Index I=Pose.GetParentBoneIndex(Joint); I.GetInt()!=INDEX_NONE; I=Pose.GetParentBoneIndex(I))
        Model*=Pose[I];
    return Model;
}

void Adjust(FCompactPose& Pose,Index I,const FQuat& WorldDelta)
{
    const FQuat Parent=Global(Pose,Pose.GetParentBoneIndex(I)).GetRotation();
    const FQuat New=Parent.Inverse()*WorldDelta*Parent*Pose[I].GetRotation();
    Pose[I].SetRotation(New.GetNormalized());
}

void Tilt(FCompactPose& Pose,FName Name,float Pitch,float Yaw,float Bank)
{
    if (FMath::Abs(Pitch)+FMath::Abs(Yaw)+FMath::Abs(Bank)<.02f) return;
    // In Shen's imported bind frame forward is -Y and right is +X.
    const FQuat Delta=FQuat(FVector::UpVector,FMath::DegreesToRadians(Yaw))*
                      FQuat(FVector::ForwardVector,FMath::DegreesToRadians(Pitch))*
                      FQuat(FVector::RightVector,FMath::DegreesToRadians(Bank));
    Adjust(Pose,Bone(Pose,Name),Delta);
}

void Read(UAnimSequence* Clip,double Phase,FPoseContext& Pose)
{
    FAnimationPoseData Data(Pose);
    const FAnimExtractContext Extract(FMath::Clamp(Phase,0.,1.)*Clip->GetPlayLength());
    Clip->GetAnimationPose(Data,Extract);
}

void Mix(FPoseContext& Result,UAnimSequence* Clip,double Phase,float Amount)
{
    if (!Clip || Amount<=.0001f) return;
    if (Amount>=.9999f) { Read(Clip,Phase,Result); return; }
    FPoseContext Other(Result);
    Read(Clip,Phase,Other);
    for (auto I:Result.Pose.ForEachBoneIndex())
        Result.Pose[I].BlendWith(Other.Pose[I],Amount);
}

void CarryStride(FPoseContext& Output,const FSwordSample& Frame)
{
    if (!Frame.StrideA || Frame.Legs<.001f) return;
    FPoseContext Lower(Output);
    Read(Frame.StrideA,Frame.StridePhase,Lower);
    Mix(Lower,Frame.StrideB,Frame.StridePhase,Frame.StrideMix);
    auto& Pose=Output.Pose;
    const Index Hip=Bone(Pose,TEXT("Pelvis")),Spine=Bone(Pose,TEXT("Spine"));
    const FQuat Upper=Pose[Hip].GetRotation()*Pose[Spine].GetRotation();
    static const FName Legs[]={TEXT("Pelvis"),TEXT("ThighL"),TEXT("ThighR"),TEXT("ShinL"),TEXT("ShinR"),
        TEXT("FootL"),TEXT("FootR"),TEXT("FlapL"),TEXT("FlapR"),TEXT("HemL"),TEXT("HemR"),TEXT("Train")};
    for (const FName& Name:Legs)
    {
        const Index I=Bone(Pose,Name);
        Pose[I].BlendWith(Lower.Pose[I],Frame.Legs);
    }
    // Restore the authored sword plane above the pelvis. The strike stays
    // aligned with the original contact key even as the legs step through.
    Pose[Spine].SetRotation((Pose[Hip].GetRotation().Inverse()*Upper).GetNormalized());
}

// Pin the outside boot in world coordinates for the load-bearing half of a
// transfer. Analytic leg solve; never stretch a bone or move the capsule.
void PlantLeg(FCompactPose& Pose,bool Right,FVector Target,float Weight)
{
    const Index Thigh=Bone(Pose,Right ? TEXT("ThighR") : TEXT("ThighL"));
    const Index Shin=Bone(Pose,Right ? TEXT("ShinR") : TEXT("ShinL"));
    const Index Foot=Bone(Pose,Right ? TEXT("FootR") : TEXT("FootL"));
    const FVector A=Global(Pose,Thigh).GetLocation();
    const FVector B=Global(Pose,Shin).GetLocation();
    const FTransform Boot=Global(Pose,Foot);
    const FVector C=Boot.GetLocation();
    const double Upper=(A-B).Length(),Lower=(B-C).Length();
    FVector Shift=(Target-C).GetClampedToMaxSize(40.)*Weight;
    Shift.Z=(Target.Z-C.Z)*Weight;
    FVector Offset=C+Shift-A;
    const double Span=Upper+Lower-.0001;
    const double Radius=FMath::Sqrt(FMath::Max(0.,Span*Span-Offset.Z*Offset.Z));
    // If the pin is beyond the leg's reach, release along the surface
    // instead of dragging the sole up into the air.
    const double Horizontal=Offset.Size2D();
    if (Horizontal>Radius && Horizontal>0.)
    {
        Offset.X*=Radius/Horizontal;
        Offset.Y*=Radius/Horizontal;
    }
    const FVector Direction=Offset.GetSafeNormal();
    const double Distance=FMath::Clamp(Offset.Length(),FMath::Abs(Upper-Lower)+.01,Span);
    const double Along=(Upper*Upper-Lower*Lower+Distance*Distance)/(2.*Distance);
    const FVector Original=(C-A).GetSafeNormal();
    FVector Pole=FVector::VectorPlaneProject(B-A,Original);
    const FVector Preferred(Right ? .17 : -.17,-1.,0.);
    if (Pole.Length()<2.) Pole=FMath::Lerp(Preferred,Pole.GetSafeNormal(),Pole.Length()*.5);
    Pole=FVector::VectorPlaneProject(Pole,Direction).GetSafeNormal();
    const FVector Knee=A+Direction*Along+Pole*FMath::Sqrt(FMath::Max(0.,Upper*Upper-Along*Along));
    Adjust(Pose,Thigh,FQuat::FindBetweenNormals((B-A).GetSafeNormal(),(Knee-A).GetSafeNormal()));
    const FVector Tip=Global(Pose,Foot).GetLocation();
    Adjust(Pose,Shin,FQuat::FindBetweenNormals((Tip-Knee).GetSafeNormal(),(A+Direction*Distance-Knee).GetSafeNormal()));
    Pose[Foot].SetRotation((Global(Pose,Shin).GetRotation().Inverse()*Boot.GetRotation()).GetNormalized());
}
}

struct FSwordMotionProxy final : FAnimInstanceProxy
{
    FSwordSample Frame;
    TArray<FTransform> Origin,Previous,Older;
    TArray<FVector> Speed,Spin;
    int32 LastCut=INDEX_NONE,LastPlant=INDEX_NONE;
    float Time=1.f,PriorStep=0.f;
    FVector Feet[2]{},Pin=FVector::ZeroVector;
    bool HaveFeet=false, RightPin=false, MovingCut=false, Replant=false;

    explicit FSwordMotionProxy(UAnimInstance* Instance) : FAnimInstanceProxy(Instance) {}

    virtual void PreUpdate(UAnimInstance* Instance,float Dt) override
    {
        FAnimInstanceProxy::PreUpdate(Instance,Dt);
        Frame=CastChecked<USwordMotion>(Instance)->Sample;
        Frame.MeshToWorld=Instance->GetSkelMeshComponent()->GetComponentTransform();
    }

    void Transition(FCompactPose& Pose)
    {
        const int Count=Pose.GetNumBones();
        if (Frame.Teleport || Previous.Num()!=Count)
        {
            Origin.Reset(); Previous.Reset(); Older.Reset();
            LastCut=INDEX_NONE; HaveFeet=false; LastPlant=INDEX_NONE; MovingCut=false;
        }
        if (LastCut!=Frame.Cut)
        {
            LastCut=Frame.Cut;
            Time=0.f;
            Origin=Previous;
            Speed.SetNumZeroed(Count);
            Spin.SetNumZeroed(Count);
            const bool Valid=Older.Num()==Count && Origin.Num()==Count && PriorStep>.0001f;
            for (int I=0;I<Count;++I)
            {
                if (!Valid)
                {
                    Speed[I]=FVector::ZeroVector;
                    Spin[I]=FVector::ZeroVector;
                    continue;
                }
                const FTransform& A=Older[I];
                const FTransform& B=Origin[I];
                Speed[I]=((B.GetTranslation()-A.GetTranslation())/PriorStep).GetClampedToMaxSize(162.);
                FQuat Delta=B.GetRotation()*A.GetRotation().Inverse();
                Delta.EnforceShortestArcWith(FQuat::Identity);
                Spin[I]=(Delta.GetNormalized().ToRotationVector()/PriorStep).GetClampedToMaxSize(9.);
            }
        }
        Time+=Frame.Advance;
        if (Origin.Num()!=Count || Frame.Fade<=0.f || Time>=Frame.Fade) return;
        // Hermite departure with the measured incoming joint velocity. The
        // velocity term dies out at the new clip, never postponing the hit.
        const float T=Time/Frame.Fade;
        const float Alpha=FMath::SmoothStep(0.f,1.f,T);
        const float Tangent=Time*(1.f-T)*(1.f-T);
        for (auto I:Pose.ForEachBoneIndex())
        {
            const int N=I.GetInt();
            // If we already ran through the strike the lower pose is on the
            // live gait clock. Replaying the departure leg would double-step.
            if (MovingCut && Frame.First==Frame.StrideA)
            {
                const Index Hip=Bone(Pose,TEXT("Pelvis")),Spine=Bone(Pose,TEXT("Spine"));
                auto Parent=I;
                while (Parent.GetInt()!=INDEX_NONE && Parent!=Hip && Parent!=Spine)
                    Parent=Pose.GetParentBoneIndex(Parent);
                if (Parent==Hip) continue;
            }
            auto& Joint=Pose[I];
            Joint.BlendWith(Origin[N],1.f-Alpha);
            Joint.AddToTranslation(Speed[N]*Tangent);
            Joint.SetRotation((FQuat::MakeFromRotationVector(Spin[N]*Tangent)*Joint.GetRotation()).GetNormalized());
        }
    }

    virtual bool Evaluate(FPoseContext& Output) override
    {
        if (!Frame.First) { Output.ResetToRefPose(); return true; }
        auto& Pose=Output.Pose;
        if (!Frame.Teleport && Frame.Advance<.00001f && LastCut==Frame.Cut && Previous.Num()==Pose.GetNumBones())
        {
            for (auto I:Pose.ForEachBoneIndex()) Pose[I]=Previous[I.GetInt()];
            return true;
        }
        Read(Frame.First,Frame.Phase,Output);
        Mix(Output,Frame.Second,Frame.Phase,Frame.Mix);
        Mix(Output,Frame.Link,Frame.LinkPhase,Frame.LinkWeight);
        Tilt(Pose,TEXT("Spine"),Frame.Pitch*.46f,Frame.Lead*.16f,Frame.Bank*.53f);
        Tilt(Pose,TEXT("Chest"),Frame.Pitch*.54f,Frame.Lead*.23f,Frame.Bank*.47f);
        Tilt(Pose,TEXT("Neck"),Frame.Pitch*-.42f,Frame.Lead*.27f,Frame.Bank*-.44f);
        Tilt(Pose,TEXT("Head"),Frame.Pitch*-.41f,Frame.Lead*.34f,Frame.Bank*-.37f);
        Tilt(Pose,TEXT("Tail"),0.f,Frame.Billow,.28f*Frame.Billow);
        Tilt(Pose,TEXT("Queue"),0.f,.78f*Frame.Billow,-.25f*Frame.Billow);
        Tilt(Pose,TEXT("Silk1"),0.f,.72f*Frame.Billow,.22f*Frame.Billow);
        Transition(Pose);
        CarryStride(Output,Frame);
        if (Time>=Frame.Fade || Frame.Legs>.75f)
            MovingCut=Frame.Legs>.75f;
        if (Frame.Anchor>.001f && HaveFeet)
        {
            if (LastPlant!=Frame.Plant)
            {
                LastPlant=Frame.Plant;
                RightPin=Frame.RightFoot;
                if (!Frame.CatchStep && Feet[RightPin].Z>Feet[!RightPin].Z+6.) RightPin=!RightPin;
                const auto LastFoot=Feet[RightPin];
                const float Gap=FVector::Dist2D(LastFoot,Frame.Placement);
                // An already planted leading boot must not slide back to
                // the stopping point. Wait for its partner and then lift it.
                Replant=Frame.CatchStep && Gap>6.f && Gap<39.f &&
                    Frame.MeshToWorld.InverseTransformPosition(LastFoot).Z<14.;
                Pin=Replant ? LastFoot : Frame.CatchStep ? Frame.Placement : LastFoot+Frame.Placement;
            }
            auto Local=Frame.MeshToWorld.InverseTransformPosition(Pin);
            Local.Z=10.72;
            float Strength=Frame.Anchor;
            if (Replant)
            {
                const float T=FMath::SmoothStep(.43f,.96f,Frame.LinkPhase);
                const FVector Home=Frame.MeshToWorld.InverseTransformPosition(Frame.Placement);
                Local.X=FMath::Lerp(Local.X,Home.X,T);
                Local.Y=FMath::Lerp(Local.Y,Home.Y,T);
                Local.Z+=FMath::Sin(PI*T)*5.2f;
                Strength=1.f-FMath::SmoothStep(.80f,.97f,Frame.LinkPhase);
            }
            PlantLeg(Pose,RightPin,Local,Strength);
        }
        if (Frame.CheckGround)
        {
            for(bool Right : {false,true})
            {
                auto Sole=Global(Pose,Bone(Pose,Right ? TEXT("FootR") : TEXT("FootL"))).GetLocation();
                if (Sole.Z<10.52)
                {
                    Sole.Z=10.58;
                    PlantLeg(Pose,Right,Sole,1.f);
                }
            }
        }
        Older=Previous;
        PriorStep=Frame.Advance;
        Previous.SetNum(Pose.GetNumBones());
        for (auto I:Pose.ForEachBoneIndex())
        {
            Pose[I].NormalizeRotation();
            Previous[I.GetInt()]=Pose[I];
        }
        Feet[0]=Frame.MeshToWorld.TransformPosition(Global(Pose,Bone(Pose,TEXT("FootL"))).GetLocation());
        Feet[1]=Frame.MeshToWorld.TransformPosition(Global(Pose,Bone(Pose,TEXT("FootR"))).GetLocation());
        HaveFeet=true;
        return true;
    }
};

FAnimInstanceProxy* USwordMotion::CreateAnimInstanceProxy()
{
    return new FSwordMotionProxy(this);
}

void USwordMotion::DestroyAnimInstanceProxy(FAnimInstanceProxy* Proxy)
{
    delete static_cast<FSwordMotionProxy*>(Proxy);
}
