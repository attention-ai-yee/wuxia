#include "SwordEffects.h"
#include "ProceduralMeshComponent.h"
#include "Materials/MaterialInterface.h"
#include "SwordPlayer.h"
#include "SwordFighter.h"
#include "Components/SkeletalMeshComponent.h"
#include "Camera/PlayerCameraManager.h"

using namespace Jian;

namespace
{
const FLinearColor Silver(.67f,1.f,.91f), Brass(1.f,.565f,.138f), Sky(.05f,.55f,.51f), Wine(.89f,.097f,.046f);
const FLinearColor ChinaInk(.007f,.039f,.053f);
FLinearColor Veil(FLinearColor C,float A) { C.A*=FMath::Clamp(A,0.f,1.f); return C; }
FVector Radial(FVector X,FVector Y,double Angle) { return X*FMath::Cos(Angle)+Y*FMath::Sin(Angle); }
}

ASwordEffects::ASwordEffects()
{
    PrimaryActorTick.bCanEverTick=true;
    PrimaryActorTick.TickGroup=TG_PostUpdateWork;
    Brush=CreateDefaultSubobject<UProceduralMeshComponent>(TEXT("Ink"));
    RootComponent=Brush;
    Brush->SetCastShadow(false);
    Brush->SetCollisionEnabled(ECollisionEnabled::NoCollision);
}
void ASwordEffects::BeginPlay()
{
    Super::BeginPlay();
    Brush->SetMaterial(0,LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Qingxi/Duel/M_Trace.M_Trace")));
}

void ASwordEffects::Reset()
{
    PlayerTrail.Reset(); RivalTrail.Reset();
    Sparks.Reset(); Waves.Reset();
    PreviousCut[0]=PreviousCut[1]=-1;
    Brush->ClearAllMeshSections(); bVisible=false;
}

void ASwordEffects::Quad(FVector A,FVector B,FVector C,FVector D,FLinearColor Front,FLinearColor Back)
{
    const int Base=Vertices.Num();
    Vertices.Add(A); Vertices.Add(B); Vertices.Add(C); Vertices.Add(D);
    const FColor Start=Front.ToFColor(false),End=Back.ToFColor(false);
    Colours.Add(Start); Colours.Add(Start); Colours.Add(End); Colours.Add(End);
    Indices.Add(Base); Indices.Add(Base+1); Indices.Add(Base+2);
    Indices.Add(Base); Indices.Add(Base+2); Indices.Add(Base+3);
}

void ASwordEffects::Arc(FVector Center,FVector X,FVector Y,float Radius,float Start,float Angle,float Width,FLinearColor C)
{
    const int N=FMath::Clamp(FMath::CeilToInt(13.f*Angle),7,88);
    FVector A=Radial(X,Y,Start);
    for (int I=1;I<=N;++I)
    {
        const float T=I/float(N);
        const FVector B=Radial(X,Y,Start+Angle*T);
        const float W=Width*(.43f+.57f*FMath::Sin(T*PI));
        Quad(Center+A*(Radius-W),Center+A*Radius,Center+B*Radius,Center+B*(Radius-W),C,C);
        A=B;
    }
}

void ASwordEffects::Streak(FVector Tail,FVector Tip,float Width,FLinearColor C)
{
    const FVector Side=FVector::CrossProduct(Tip-Tail,Eye-Tail).GetSafeNormal()*Width;
    Quad(Tail-Side*.21,Tail+Side*.21,Tip+Side,Tip-Side,Veil(C,.04f),C);
}

void ASwordEffects::Ribbon(bool Enemy,float Dt)
{
    auto* Fighter=Enemy ? Player->Rival.Get() : Player->Hero.Get();
    const auto& D=Player->Round;
    const Body& B=Enemy ? static_cast<const Body&>(D.Foe) : D.Hero;
    auto& Marks=Enemy ? RivalTrail : PlayerTrail;
    const auto* Skin=Fighter->GetMesh();
    const FVector Hilt=Skin->GetSocketLocation(TEXT("Grip"));
    const FVector Sword=Skin->GetSocketLocation(TEXT("BladeTip"))-Hilt;
    const bool Final=B.Act==Action::Ultimate || B.Act==Action::Finisher;
    const bool Heavy=Final || B.Act==Action::Heavy || B.Act==Action::Light3;
    const bool Parry=B.Act==Action::Parry;
    const double Time=B.Phase();
    const float Length=Final ? .235f : Heavy ? .193f : .148f;
    const FLinearColor Edge=Enemy ? Brass : Final || Parry ? FLinearColor(1.f,.829f,.356f) : Silver;
    const FLinearColor Colour=Enemy ? Wine : Final ? Brass : Sky;
    const bool Visible=(B.Swing() && !B.Charging && Time>B.Contact()-.195 && Time<B.Contact()+.255) ||
                       (Parry && Time<.82);
    if (Visible && PreviousCut[Enemy]!=B.Serial)
    {
        Marks.Reset();
        PreviousCut[Enemy]=B.Serial;
    }
    // Keep the tip history in world space through lunges and turns. Wind-up
    // and impact freeze must not introduce zero-width kinks in the stroke.
    const float Aging=D.Freeze>0 ? Dt*.18f : Dt;
    for(auto& M : Marks) M.Age+=Aging;
    Marks.RemoveAll([Length](const auto& M){ return M.Age>Length; });
    if (Visible && Sword.SizeSquared()>2500. && (Marks.IsEmpty() || FVector::DistSquared(Marks.Last().Tip,Hilt+Sword)>1.))
        Marks.Add({Hilt,Hilt+Sword,0.f});

    if (B.Charging && B.Charge>.01)
    {
        const FVector Mid=Hilt+Sword*.63;
        const FVector Along=Sword.GetSafeNormal();
        FVector X,Y;
        Along.FindBestAxisVectors(X,Y);
        const float Power=B.Charge;
        for(int J=0;J<11;++J)
        {
            const double T=FMath::Frac(Clock*2.25+J*.381);
            const FVector Ray=Radial(X,Y,Clock*6.+J*2.4);
            const FVector End=Mid+Along*(J-5)*8.;
            Streak(End+Ray*(1.-T)*77.,End+Ray*(1.-T)*45.,.45f+Power,Veil(Brass,T));
        }
        Streak(Hilt,Hilt+Sword,2.f+Power*3.f,Veil(Brass,.45f+Power*.45f));
    }

    if (Marks.Num()<2) return;
    auto Previous=Marks[0];
    for (int I=1;I<Marks.Num();++I)
    {
        const auto& A=Marks[I-1]; const auto& B1=Marks[I];
        const auto& Old=Marks[FMath::Max(0,I-2)];
        const auto& Next=Marks[FMath::Min(Marks.Num()-1,I+1)];
        const int Steps=FMath::Clamp(FMath::CeilToInt(float(FVector::Dist(A.Tip,B1.Tip)/11.)),1,9);
        for(int J=1;J<=Steps;++J)
        {
            const double K=double(J)/Steps;
            const FVector Joint=FMath::Lerp(A.Hilt,B1.Hilt,K);
            const FVector Curve=FMath::CubicInterp(A.Tip,(B1.Tip-Old.Tip)*.5,B1.Tip,(Next.Tip-A.Tip)*.5,K);
            const FVector End=Joint+(Curve-Joint).GetSafeNormal()*FMath::Lerp((A.Tip-A.Hilt).Length(),(B1.Tip-B1.Hilt).Length(),K);
            const float Age=FMath::Lerp(A.Age,B1.Age,K);
            const float V=FMath::Clamp(1.f-Age/Length,0.f,1.f);
            const float U=FMath::Clamp(1.f-Previous.Age/Length,0.f,1.f);
            const auto Stripe=[&](double Start,double Finish,FLinearColor C)
            {
                const double Outside=Final ? 1.42 : Heavy ? 1.24 : 1.09;
                const auto Point=[&](FVector From,FVector To,double T,float Weight)
                {
                    return From+(To-From)*(Outside*(.785+(T-.785)*(.14+.86*FMath::Sqrt(Weight))));
                };
                Quad(Point(Previous.Hilt,Previous.Tip,Start,U),Point(Previous.Hilt,Previous.Tip,Finish,U),
                     Point(Joint,End,Finish,V),Point(Joint,End,Start,V),Veil(C,U),Veil(C,V));
            };
            Stripe(.22,1.014,Veil(ChinaInk,.36f));
            Stripe(.36,.938,Veil(Colour,.27f));
            Stripe(.69,.934,Veil(Colour,.36f));
            Stripe(.917,.966,Veil(Edge,.94f));
            Stripe(.982,.992,Veil(Edge,.83f));
            Stripe(.44,.453,Veil(Edge,.67f));
            Stripe(.327,.341,Veil(Brass,.63f));
            Stripe(.721,.73,Veil(Edge,.44f));
            if (Final) Stripe(1.065,1.079,Veil(Edge,.87f));
            Previous={Joint,End,Age};
        }
    }
}

void ASwordEffects::Flash(const Notice& N)
{
    if (!Player || !Player->Hero || !Player->Rival) return;
    using E=Event;
    const auto& D=Player->Round;
    const FVector A=Player->Hero->GetActorLocation(), B=Player->Rival->GetActorLocation();
    const FVector Front=(B-A).GetSafeNormal2D(), Side=FVector::UpVector^Front;
    const bool Guard=N.What==E::Counter || N.What==E::Braced || N.What==E::Clash;
    const bool Large=N.What==E::Counter || N.Move==Action::Finisher || N.Move==Action::Heavy || N.Move==Action::Ultimate;
    const bool Hit=N.What==E::Landed || N.What==E::Wounded || Guard;
    const FVector P=Guard ? FMath::Lerp(A,B,.51)+FVector(0,0,37) :
        (N.Rival ? A+Front*27. : B-Front*29.)+FVector(0,0,18.);
    const FVector Up=FVector::UpVector;
    if (Hit)
    {
        const FLinearColor Tone=Guard || Large ? Brass : N.Rival ? Wine : Silver;
        const int Count=Guard ? 38 : Large ? 32 : 21;
        for (int I=0;I<Count;++I)
        {
            const bool Coal=!Guard && I%4==0;
            const FVector Direction=(Random.VRand()+Up*.14+(N.Rival ? -Front : Front)*.18).GetSafeNormal();
            const float Speed=float(Random.FRandRange(128.f,Large ? 768.f : 487.f));
            const auto C=Coal ? ChinaInk : (I%3==0 ? FLinearColor(1,.92f,.7f) : Tone);
            Sparks.Add({P,Direction*Speed,C,float(Random.FRandRange(.12f,.43f)),Coal ? 1.8f : float(Random.FRandRange(.47f,1.37f)),
                        Coal ? 9.f : float(Random.FRandRange(13.f,Guard ? 62.f : 38.f)),-725.f});
        }
        if (Guard || Large)
        {
            Waves.Add({P,Side,(Up+Front*.26).GetSafeNormal(),Tone,.29f,Guard ? 77.f : 89.f});
            Waves.Add({P,Side,Up,Silver,.18f,49.f});
        }
    }
    if (N.What==E::Dash || N.What==E::Evade || N.What==E::Break || N.What==E::Heal ||
        N.What==E::Special || N.What==E::Charged || N.What==E::Finish || N.What==E::Enrage)
    {
        const bool Special=N.What==E::Special;
        const bool Heal=N.What==E::Heal;
        const bool Dash=N.What==E::Dash || N.What==E::Evade;
        const FVector Center=(N.Rival || N.What==E::Finish ? B : A)-Up*85.;
        const FLinearColor Tone=Heal || Dash ? Sky : N.What==E::Enrage ? Wine : Brass;
        Waves.Add({Center,Front,Side,Tone,Special ? .61f : .39f,Special ? 392.f : Dash ? 124.f : 157.f});
        for(int I=0;I<(Special ? 45 : 18);++I)
        {
            const FVector Axis=Radial(Front,Side,Random.FRand()*UE_TWO_PI);
            FVector Velocity=Axis*float(Random.FRandRange(76.f,Special ? 388.f : 231.f))+Up*float(Random.FRandRange(102.f,Special ? 424.f : 188.f));
            if (Dash) Velocity-=FVector(D.Hero.DashDir.X,D.Hero.DashDir.Y,0.)*365.;
            Sparks.Add({Center+Axis*18.,Velocity,I%3!=0 ? Tone : Silver,.405f,1.4f,20.f,Heal ? 93.f : -458.f});
        }
    }
    if (N.What==E::Swing && N.Move==Action::Ultimate)
    {
        for (int I=0;I<5;++I)
        {
            const float Y=I*.31f;
            Waves.Add({A+Up*(I-2)*14.,Radial(Front,Side,I*1.9f),Radial(Front,Side,I*1.9f+PI*.5f)*FMath::Cos(Y-.62f)+Up*FMath::Sin(Y-.62f),
                       I==3 ? Silver : Brass,.39f+I*.035f,409.f+I*64.f});
        }
    }
}

void ASwordEffects::SparksAndWaves(float Dt)
{
    for(auto& S:Sparks)
    {
        S.Time+=Dt;
        if (S.Time>=S.Life) continue;
        S.Speed.Z+=S.Gravity*Dt;
        S.Speed*=FMath::Exp(-1.73*Dt);
        S.Point+=S.Speed*Dt;
        const float F=1.f-S.Time/S.Life;
        Streak(S.Point-S.Speed.GetSafeNormal()*S.Length*F,S.Point,S.Width*FMath::Sqrt(F),Veil(S.Colour,1.8f*F));
    }
    Sparks.RemoveAll([](const auto& S){ return S.Time>=S.Life; });
    for(auto& W:Waves)
    {
        W.Time+=Dt;
        if (W.Time>=W.Life) continue;
        const float V=W.Time/W.Life;
        const float Size=W.Size*(.09f+.91f*(2.f*V-V*V));
        for (int I=0;I<3;++I)
        {
            const float Start=.4f+I*UE_TWO_PI/3+V*1.087f;
            Arc(W.At,W.AxisX,W.AxisY,Size,Start,1.85f,5.f*(1.-V)+.6f,Veil(W.Colour,.76f*(1.f-V)));
            Arc(W.At,W.AxisX,W.AxisY,Size*1.064f,Start+.12f,1.16f,1.1f,Veil(W.Colour,.63f*(1.f-V)));
        }
    }
    Waves.RemoveAll([](const auto& W){ return W.Time>=W.Life; });
}

void ASwordEffects::SwordArray()
{
    const auto& Round=Player->Round;
    const auto& Me=Round.Hero;
    if (Me.Act!=Action::Ultimate || Me.Phase()>.71) return;
    // Each blade is built in the plane of its own curved flight path. They
    // meet on the attack's damage beat and do not apply any additional hits.
    const FVector Up=FVector::UpVector;
    const FVector Forward(Me.Face.X,Me.Face.Y,0.),Side=Up^Forward;
    const FVector Center=Player->Hero->GetActorLocation();
    const FVector Aim=Round.Active() ? Player->Rival->GetActorLocation() : Center+Forward*304.;
    const float T=Me.Phase();
    for (int I=-4;I<=4;++I)
    {
        const double Angle=I*.351;
        const FVector RadialAxis=Up*FMath::Cos(Angle)+Side*FMath::Sin(Angle);
        const FVector Perp=Side*FMath::Cos(Angle)-Up*FMath::Sin(Angle);
        const float Lag=.018f*FMath::Abs(I);
        const float Fade=FMath::SmoothStep(.01f,.13f,T-Lag)*(1.f-FMath::SmoothStep(.42f,.58f,T-Lag));
        if (Fade<.001f) continue;
        const float Progress=FMath::SmoothStep(.218f,.447f,T-Lag*.42f);
        const FVector Tail=Center-Forward*(61.-FMath::Abs(I)*9.)+RadialAxis*(173.+22.*FMath::Cos(T*12.+I))+
            Up*21.;
        const FVector End=Aim+Perp*I*4.+Up*(23.+12.*FMath::Cos(I*2.4));
        const FVector Axis=(End-Tail).GetSafeNormal();
        const FVector Width=(Perp-Axis*FVector::DotProduct(Axis,Perp)).GetSafeNormal();
        const FVector Tip=FMath::Lerp(Tail+Axis*67.,End+Axis*54.,Progress);
        const FVector Base=Tip-Axis*96.;
        const auto Pale=Veil(Silver,.94f*Fade);
        const auto Gold=Veil(Brass,.9f*Fade);
        const FVector Edge=Tip-Axis*18.;
        Quad(Base-Width*3.3,Base,Tip,Edge-Width*2.75,Gold,Pale);
        Quad(Base,Base+Width*3.3,Edge+Width*2.75,Tip,Veil(Sky,.81f*Fade),Gold);
        Quad(Base-Width*11.,Base+Width*11.,Base+Width*9.+Axis*4.,Base-Width*9.+Axis*4.,Pale,Gold);
        Streak(Base-Axis*26.,Base,2.35f,Gold);
        Streak(Base-Axis*(24.+Progress*139.),Tip,5.8f,Veil(Sky,.37f*Fade));
        Streak(Base-Axis*(38.+Progress*105.),Tip,1.1f,Pale);
    }
}

void ASwordEffects::Telegraph()
{
    const auto& D=Player->Round;
    const auto& R=D.Foe;
    if (!D.Active() || R.ImpactIn()>1.9) return;
    const FVector Center=Player->Rival->GetActorLocation()-FVector(0,0,86.);
    const FVector X(R.Face.X,R.Face.Y,0.);
    const FVector Y=FVector::UpVector^X;
    const float Reach=R.Reach*100.f;
    const float Cone=R.Cone();
    const float Progress=1.f-FMath::Clamp(float(R.ImpactIn()/(R.WindTime+R.Delay())),0.f,1.f);
    const bool Alert=R.ImpactIn()<=D.Style.Window() && R.Covers(D.Hero.Pos) && D.InPlane();
    const FLinearColor Tint=Alert ? FLinearColor(1.f,.74f,.214f) : R.Power ? Wine : FLinearColor(.931f,.306f,.082f);
    const int N=R.Nova ? 88 : 47;
    FVector Left=Radial(X,Y,-Cone);
    for(int I=1;I<=N;++I)
    {
        const FVector Right=Radial(X,Y,(2.f*I/N-1.f)*Cone);
        Quad(Center+Left*47,Center+Right*47,Center+Right*Reach,Center+Left*Reach,
             Veil(Tint,.018f),Veil(Tint,Alert ? .161f : .084f));
        Quad(Center+Left*(Reach-26.),Center+Right*(Reach-26.),Center+Right*Reach,Center+Left*Reach,
             Veil(Tint,0.f),Veil(Tint,.33f));
        Left=Right;
    }
    Arc(Center,X,Y,Reach,-Cone,Cone*2.f,2.4f,Veil(Tint,.85f));
    Arc(Center,X,Y,Reach-8.f,-Cone,Cone*2.f*Progress,4.5f,Veil(Tint,.9f));
    if (Alert)
    {
        const auto* Mesh=Player->Rival->GetMesh();
        const FVector Point=Mesh->GetSocketLocation(TEXT("BladeTip"));
        Streak(Mesh->GetSocketLocation(TEXT("Grip")),Point,4.61f,Tint);
        const FVector Edge=(Point-Eye).GetSafeNormal();
        FVector Side,Up; Edge.FindBestAxisVectors(Side,Up);
        for (int I=0;I<6;++I)
            Streak(Point+Radial(Side,Up,I*PI/3.)*(I%3==0 ? 36. : 22.),Point,1.8f,Silver);
    }
}

void ASwordEffects::Tick(float Dt)
{
    Super::Tick(Dt);
    if (!Player || !Player->Hero || !Player->Rival) return;
#if !UE_BUILD_SHIPPING
    Player->TraceMotion();
#endif
    Clock+=Dt;
    Eye=Player->PlayerCameraManager->GetCameraLocation();
    Vertices.Reset(); Colours.Reset(); Indices.Reset();
    Telegraph();
    SwordArray();
    Ribbon(false,Dt); Ribbon(true,Dt);
    SparksAndWaves(Player->Round.Freeze>0. ? Dt*.56f : Dt);
    if (!Vertices.IsEmpty())
    {
        Brush->CreateMeshSection(0,Vertices,Indices,{},{},Colours,{},false);
        bVisible=true;
    }
    else if (bVisible)
    {
        Brush->ClearAllMeshSections();
        bVisible=false;
    }
}
