#pragma once
#include "CoreMinimal.h"
#include "Animation/AnimInstance.h"
#include "SwordMotion.generated.h"

class UAnimSequence;

// The fighter holds all the clips in a reflected table for the lifetime of the mesh.
// Only this small, immutable snapshot crosses to the animation worker.
struct FSwordSample
{
    UAnimSequence* First=nullptr;
    UAnimSequence* Second=nullptr;
    UAnimSequence* Link=nullptr;
    UAnimSequence* StrideA=nullptr;
    UAnimSequence* StrideB=nullptr;
    double Phase=0;
    float Mix=0, Fade=.12f, Advance=0;
    float LinkPhase=0, LinkWeight=0;
    float StridePhase=0, StrideMix=0, Legs=0;
    float Lead=0, Bank=0, Pitch=0, Billow=0;
    float Anchor=0;
    FVector Placement=FVector::ZeroVector;
    bool CatchStep=false;
    int32 Plant=0;
    bool RightFoot=false, Teleport=false, CheckGround=false;
    FTransform MeshToWorld=FTransform::Identity;
    int32 Cut=0;
};

UCLASS(Transient)
class USwordMotion : public UAnimInstance
{
    GENERATED_BODY()
public:
    FSwordSample Sample;
protected:
    virtual FAnimInstanceProxy* CreateAnimInstanceProxy() override;
    virtual void DestroyAnimInstanceProxy(FAnimInstanceProxy* Proxy) override;
};
