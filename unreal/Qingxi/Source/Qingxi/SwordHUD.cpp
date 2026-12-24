#include "SwordHUD.h"
#include "SwordPlayer.h"
#include "SwordFighter.h"
#include "Engine/Canvas.h"
#include "Engine/Font.h"
#include "CanvasItem.h"
#include "Fonts/CompositeFont.h"
#include "Fonts/SlateFontInfo.h"
#include "Misc/Paths.h"

namespace Paint
{
static const FLinearColor Paper(.985f,.916f,.752f), Ivory(.993f,.982f,.918f), Gold(1.f,.704f,.305f),
    Jade(.294f,.873f,.756f), Pale(.765f,.822f,.779f), Ink(.006f,.016f,.02f,.83f),
    Red(.64f,.074f,.04f), Rust(.44f,.052f,.031f), Black(.002f,.006f,.009f), LightRed(1.f,.382f,.241f);
static const TCHAR* Inners[]={TEXT("长春诀"),TEXT("凌虚经"),TEXT("赤阳功")};
static const TCHAR* Schools[]={TEXT("流云剑法"),TEXT("听雨剑法"),TEXT("断岳剑法")};
static const TCHAR* Levels[]={TEXT("喂招"),TEXT("切磋"),TEXT("问剑")};
static FLinearColor Alpha(FLinearColor C,float T) { C.A*=FMath::Clamp(T,0.f,1.f); return C; }
}
using namespace Paint;

void ASwordHUD::TextAt(float X,float Y,const FString& Value,float Size,FLinearColor Tint,bool Brush,int Align)
{
    if (Value.IsEmpty() || Tint.A<=.01f) return;
    const FSlateFontInfo Font(Brush ? InkFont.Get() : PlainFont.Get(),FMath::Max(8.f,Size*Scale*.75f),TEXT("Regular"));
    FCanvasTextItem Item(FVector2D(FMath::RoundToFloat(X*Scale),FMath::RoundToFloat(Y*Scale)),FText::FromString(Value),Font,Tint);
    Item.bCentreX=(Align==0); Item.bCentreY=true;
    Item.EnableShadow(Alpha(Black,Tint.A*.96f),FVector2D(.92,1.53)*Scale);
    Canvas->DrawItem(Item);
}

void ASwordHUD::Rect(float X,float Y,float Width,float Height,FLinearColor Tint)
{
    if (Width>0.f && Height>0.f) DrawRect(Tint,X*Scale,Y*Scale,Width*Scale,Height*Scale);
}

void ASwordHUD::Line(float X,float Y,float EndX,float EndY,FLinearColor Tint,float Weight)
{
    DrawLine(X*Scale,Y*Scale,EndX*Scale,EndY*Scale,Tint,FMath::Max(.92f,Weight*Scale));
}

void ASwordHUD::Wash(float X,float Y,float Width,float Height,FLinearColor Tint,float Rough)
{
    // A small group of split bristles, stable in screen space even during camera shake.
    const int N=FMath::Clamp(FMath::RoundToInt(Height*.77f),6,93);
    FRandomStream Grain(721);
    const float Step=Height/N;
    for (int I=0;I<N;++I)
    {
        const float V=(I+.5f)/N;
        const float Feather=FMath::Square(2.f*V-1.f);
        const float Left=Width*Rough*(Grain.FRand()*.53f+Feather*.62f-.25f*V);
        const float Right=Width*Rough*(Grain.FRand()*.78f+Feather*.79f-.17f);
        float Opacity=1.f-Grain.FRand()*.072f;
        if (I<=1 || I>=N-2) Opacity*=.45f;
        Rect(X+Left,Y+Step*I,Width-Left-Right,Step+.19f,Alpha(Tint,Opacity));
        if (I%4==1) Rect(X+Width-Right-2.f,Y+Step*I,Width*Rough*Grain.FRand(),Step*.68f,Alpha(Tint,.68f));
    }
}

void ASwordHUD::Band(float X,float Y,float Width,float Height,FLinearColor Tint,int Fade)
{
    constexpr int N=40;
    for (int I=0;I<N;++I)
    {
        const float T=(I+.5f)/N;
        const float U=Fade==0 ? FMath::Abs(T*2.f-1.f) : Fade>0 ? T : 1.f-T;
        Rect(X+Width*I/N,Y,Width/N+.1f,Height,Alpha(Tint,1.f-FMath::SmoothStep(.49f,1.f,U)));
    }
}

void ASwordHUD::Key(float X,float Y,const FString& Value,bool Active,float Width)
{
    const auto Border=Active ? Gold : Alpha(Paper,.69f);
    const auto Base=Active ? Rust : Alpha(Black,.68f);
    const float L=X-Width*.5f,T=Y-12.f;
    Rect(L,T,Width,24.f,Base);
    Rect(L,T,Width,1.1f,Border); Rect(L,T+23.f,Width,1.1f,Border);
    Rect(L,T+1,1.f,22.f,Border); Rect(L+Width-1.f,T+1,1.f,22.f,Border);
    TextAt(X,Y-.8f,Value,16.f,Active ? Gold : Ivory);
}

void ASwordHUD::Diamond(float X,float Y,float Size,FLinearColor C)
{
    Line(X-Size,Y,X,Y-Size,C,1.6f); Line(X,Y-Size,X+Size,Y,C,1.6f);
    Line(X+Size,Y,X,Y+Size,C,1.6f); Line(X,Y+Size,X-Size,Y,C,1.6f);
    Rect(X-Size*.26f,Y-Size*.26f,Size*.52f,Size*.52f,C);
}

void ASwordHUD::Arc(float X,float Y,float Radius,float Amount,FLinearColor C,float Thick)
{
    const int N=FMath::Clamp(FMath::CeilToInt(Amount*58.f),1,58);
    for (int I=0;I<N;++I)
    {
        const float A=2*PI*I*Amount/N,B=2*PI*(I+1)*Amount/N;
        Line(X+Radius*FMath::Sin(A),Y-Radius*FMath::Cos(A),X+Radius*FMath::Sin(B),Y-Radius*FMath::Cos(B),C,Thick);
    }
}

void ASwordHUD::Bar(float X,float Y,float Width,float Height,float Value,float Delayed,FLinearColor Colour,bool Flip)
{
    const auto Fill=[&](float Ratio,FLinearColor C)
    {
        const float WidthNow=Width*FMath::Clamp(Ratio,0.f,1.f);
        const float Start=Flip ? X+Width-WidthNow : X;
        Rect(Start,Y,WidthNow,Height,C);
        if (WidthNow>1.f) Rect(Start,Y,WidthNow,Height*.26f,Alpha(Ivory,.18f));
    };
    Rect(X-1.8f,Y-1.7f,Width+3.6f,Height+3.4f,Alpha(Paper,.42f));
    Rect(X,Y,Width,Height,Alpha(Black,.95f));
    Fill(Delayed,Alpha(Gold,.84f));
    Fill(Value,Colour);
    for(int I=1;I<4;++I) Rect(X+Width*I/4.f,Y,1.45f,Height,Alpha(Black,.5f));
    Diamond(Flip ? X+Width+7.f : X-7.f,Y+Height*.5f,Height*.29f+2.7f,Paper);
}

void ASwordHUD::Choices(ASwordPlayer& P,float X,float Y)
{
    Key(X-179,Y,TEXT("1")); TextAt(X-128,Y-1,Inners[P.Style.Inner],18.f,Paper);
    Key(X-38,Y,TEXT("2")); TextAt(X+24,Y-1,Schools[P.Style.Sword],18.f,Paper);
    Key(X+126,Y,TEXT("3")); TextAt(X+172,Y-1,Levels[P.Level-1],18.f,Gold);
}

void ASwordHUD::Roam(ASwordPlayer& P)
{
    const float D=P.Round.Distance();
    const float A=FMath::Clamp(1.f-float(P.Clock-4.)*.65f,.0f,1.f);
    if (A>0)
    {
        Wash(-30,38,326,65,Alpha(Ink,.84f*A));
        TextAt(109,67,P.bNight ? TEXT("月下渡口") : TEXT("青溪长街"),34,Alpha(Paper,A),true);
        Rect(196,53,24,29,Alpha(Red,A)); TextAt(208,66,TEXT("游"),20,Alpha(Ivory,A),true);
    }
    if (D<8.5 && !P.bHelp && P.Hero->GroundSpeed<.6 && !P.Hero->Leap && P.Round.Hero.Act==Jian::Action::Free)
    {
        const FVector Location=P.Rival->GetActorLocation()+FVector(0,0,173.);
        FVector2D Point;
        if (P.ProjectWorldLocationToScreen(Location,Point))
        {
            const FVector2D V=Point/Scale;
            if (V.X>60 && V.X<W-60 && V.Y>65 && V.Y<H-185)
            {
                Wash(V.X-69,V.Y-18,138,37,Alpha(Ink,.79f));
                TextAt(V.X,V.Y-1,TEXT("谢孤鸿"),24,Paper,true);
                Diamond(V.X,V.Y+27,5,Gold);
            }
        }
        Wash(W*.5f-306,H-135,612,105,Alpha(Ink,.95f),.108f);
        Key(W*.5f-97,H-105,TEXT("T"),true,34);
        TextAt(W*.5f+26,H-106,TEXT("邀谢孤鸿试剑"),27,Paper,true);
        Choices(P,W*.5f,H-60);
    }
    else if (!P.bHelp && !P.Hero->Leap && P.Round.Hero.Act==Jian::Action::Free)
    {
        Band(-4,H-81,255,41,Alpha(Ink,.69f),1);
        Key(48,H-61,TEXT("T")); TextAt(126,H-62,TEXT("邀战试剑"),18,Paper);
    }
}

void ASwordHUD::Duel(ASwordPlayer& P)
{
    const auto& D=P.Round;
    const auto& Enemy=D.Foe;
    const auto& Me=D.Hero;
    constexpr float Margin=55.f;
    const float Width=FMath::Min(396.f,W*.315f),Left=Margin,Right=W-Margin-Width;
    const float Life=Me.HP/float(Me.MaxHP),Other=Enemy.HP/float(Enemy.MaxHP);
    const auto Follow=[this](float& Old,float Next)
    {
        Old=Next>Old ? Next : FMath::FInterpConstantTo(Old,Next,GetWorld()->GetDeltaSeconds(),.40f);
    };
    Follow(OldLife,Life); Follow(OldEnemy,Other);
    if (P.HurtEdge>0.)
    {
        for(int I=0;I<30;++I)
        {
            auto Tint=Alpha(Rust,.74f*P.HurtEdge*(1.f-I/30.f));
            Rect(6.f*I,0.f,6.2f,H,Tint);
            Rect(W-6.f*I-6.f,0.f,6.2f,H,Tint);
        }
    }
    Wash(-90,20,Width+209,118,Alpha(Ink,.91f),.117f);
    Wash(Right-91,20,Width+213,118,Alpha(Ink,.91f),.11f);
    TextAt(Left+38,47,TEXT("沈行舟"),29.f,Paper,true);
    TextAt(Left+Width-52,48,FString::Printf(TEXT("%d / %d"),Me.HP,Me.MaxHP),17.f,Ivory);
    Bar(Left,69,Width,10,Life,OldLife,FLinearColor(.719f,.10f,.064f));
    Bar(Left,88,Width,4,D.Qi/100.,0.f,Jade);
    TextAt(Left+41,113,FString::Printf(TEXT("真气  %d"),int32(D.Qi)),16,Jade);
    TextAt(Left+Width-91,113,FString::Printf(TEXT("%s   ·   %s"),Inners[D.Style.Inner],Schools[D.Style.Sword]),15,Paper);
    TextAt(W-Margin-38,47,TEXT("谢孤鸿"),29.f,Paper,true);
    TextAt(W-Margin-126,47,Enemy.Enraged ? TEXT("狂澜") : Levels[Enemy.Level-1],17.f,Enemy.Enraged ? LightRed : Gold);
    TextAt(Right+54,48,FString::Printf(TEXT("%d / %d"),Enemy.HP,Enemy.MaxHP),17.f,Ivory);
    Bar(Right,69,Width,10,Other,OldEnemy,FLinearColor(.638f,.078f,.038f),true);
    Bar(Right,88,Width,4,Enemy.Posture/100.f,0.f,Gold,true);
    TextAt(W-Margin-41,113,FString::Printf(TEXT("架势  %d"),Enemy.Posture),16,Gold);
    const bool Broken=Enemy.Act==Jian::Action::Broken;
    if (Broken)
    {
        TextAt(Right+54,113,Enemy.Executed ? TEXT("破绽已尽") : TEXT("架势击溃"),17.f,LightRed);
        Rect(Right+111,112,115.f*(1.f-Enemy.Phase()),3.1f,Gold);
    }
    else if (Enemy.Guard) TextAt(Right+94,113,TEXT("架剑中    E 重击破防"),16.f,Gold);
    else if (Enemy.ImpactIn()<2.)
        TextAt(Right+52,113,Enemy.Nova ? TEXT("回风斩") : Enemy.Riposte ? TEXT("截云") :
            Enemy.Power ? TEXT("重斩") : Enemy.Chain ? TEXT("连斩") : TEXT("起势"),17.f,Paper);
    if (D.Streak>=2)
    {
        const float HitSize=1.f+float(P.Impact)*.61f;
        TextAt(Left+22,H*.33f,FString::FromInt(D.Streak),48*HitSize,Gold,true);
        TextAt(Left+84,H*.33f+6,TEXT("连击"),24,Paper,true);
    }
    if (P.CastLife>0.)
        TextAt(W*.787f,H*.357f-float(.72-P.CastLife)*23.f,P.BrushTitle,45,
               Alpha(P.CastTint,P.CastLife*4.f),true);
    if (P.Banner>0. && !P.bHelp && !D.Result())
    {
        TextAt(W*.5f,70.f,TEXT("青溪试剑"),36,Alpha(Paper,P.Banner*2.9),true);
        Band(W*.5f-195,99.f,390.f,34.f,Alpha(Ink,P.Banner*3.5));
        TextAt(W*.5f,115.f,TEXT("金圈亮起时点右键弹反"),17.f,Alpha(Gold,P.Banner*3.5));
    }

    if (P.bHelp || D.Result()) return;
    const float C=W*.5f, Base=H-57.f;
    Wash(C-463,Base-34,926,70,Alpha(Ink,.928f),.087f);
    const bool Ready=D.Focus==100;
    const auto Action=[&](float X,const TCHAR* Button,const FString& Label,bool Lit,float Span=30.f)
    {
        Key(C+X,Base,Button,Lit,Span);
        TextAt(C+X+Span*.5f+11.f,Base-1,Label,18,Lit ? Gold : Ivory,false,1);
    };
    Action(-363,TEXT("左键"),D.CanChase() ? TEXT("追击") : TEXT("轻剑"),Me.Light() || D.CanChase(),54);
    Action(-225,TEXT("右键"),TEXT("格挡"),Me.Act==Jian::Action::Guard || Me.Act==Jian::Action::Parry,54);
    Action(-94,TEXT("E"),D.CanFinish() ? TEXT("终结") : TEXT("重剑"),Me.Act==Jian::Action::Heavy || D.CanFinish());
    Action(14,TEXT("C"),TEXT("闪避"),Me.Act==Jian::Action::Dodge);
    Action(121,TEXT("F"),Ready ? TEXT("万剑归宗") : FString::Printf(TEXT("剑意 %d"),D.Focus),Ready);
    Action(277,TEXT("R"),FString::Printf(TEXT("回春 ×%d"),D.Tonics),false);
    Rect(C+103,Base+20.f,123,3.f,Alpha(Paper,.26f)); Rect(C+103,Base+20.f,1.23f*D.Focus,3.f,Gold);
    if (D.DodgeLock>0) Rect(C,Base+20.f,79.f*(1.f-D.DodgeLock/.53),2.f,Jade);

    const bool Cue=Enemy.ImpactIn()<=D.Style.Window() && Enemy.Covers(Me.Pos) && D.InPlane();
    if (D.CanFinish() || D.CanChase() || Me.Charging)
    {
        const int Choice=Me.Charging ? 0 : D.CanFinish() ? 1 : 2;
        const TCHAR* Labels[]={TEXT("蓄力破势"),TEXT("E    一剑定川"),TEXT("左键    掠影追风")};
        const double Amount=Me.Charging ? Me.Charge : D.CanFinish() ? 1.-Enemy.Phase() : D.Opening/.96;
        Wash(C-151,Base-114,302,63,Alpha(Ink,.88f));
        TextAt(C,Base-92,Labels[Choice],23.f,Choice==2 ? Jade : Gold);
        Rect(C-87,Base-68,174,3,Alpha(Paper,.23f));
        Rect(C-87,Base-68,174*Amount,3,Choice==2 ? Jade : Gold);
    }
    if (Enemy.ImpactIn()<2. && D.Active())
    {
        FVector2D Point;
        if (P.ProjectWorldLocationToScreen(P.Rival->GetActorLocation()+FVector(0,0,162.),Point))
        {
            Point/=Scale;
            const float Radius=Cue ? 29.f : 21.f;
            const float Remaining=FMath::Clamp(Enemy.ImpactIn()/(Enemy.WindTime+Enemy.Delay()),0.,1.);
            const auto Caution=Cue ? Gold : Enemy.Power ? LightRed : Paper;
            Arc(Point.X,Point.Y,Radius,1.f,Black,4.f);
            Arc(Point.X,Point.Y,Radius,1.f-Remaining,Caution,Cue ? 4.f : 2.8f);
            if (Cue)
            {
                Wash(Point.X-43,Point.Y-16,86,32,Alpha(Black,.78f));
                TextAt(Point.X,Point.Y-1,TEXT("弹"),28,Gold,true);
            }
            else Diamond(Point.X,Point.Y,7,Caution);
        }
    }
    Key(34,H-47,TEXT("X")); TextAt(89,H-48,TEXT("收剑"),17,Paper);
}

void ASwordHUD::Sky(ASwordPlayer& P)
{
    for (const auto& Item : P.Floats)
    {
        FVector2D Point;
        if (!P.ProjectWorldLocationToScreen(Item.Point,Point)) continue;
        Point/=Scale;
        const float T=Item.Age/Item.Duration;
        const float K=FMath::Sqrt(T);
        const float Offset=Item.Tint==LightRed ? -1.f : 1.f;
        TextAt(Point.X+Offset*(48+K*48),Point.Y-9-88*K,Item.Word,
               (Item.Large ? 38.f : 29.f)*(1.f+.36f*FMath::Max(0.f,1.f-4.6f*T)),
               Alpha(Item.Tint,(1.f-T)*2.7f),false);
    }
}

void ASwordHUD::Decision(ASwordPlayer& P)
{
    const auto& S=P.Round.Score;
    const bool Won=P.Round.State==Jian::Mode::Won;
    const float C=W*.5f;
    const float Y=H*.71f;
    Wash(C-471,Y-94,942,242,Alpha(Ink,1.f),.099f);
    TextAt(C,Y-52,Won ? TEXT("承让") : TEXT("技逊一筹"),49.f,Won ? Gold : Paper,true);
    const FString Score=FString::Printf(TEXT("%.1f 秒     ·     %d 连击     ·     弹反 %d     ·     踏影 %d     ·     追击 %d     ·     终结 %d"),
        S.Time,S.Best,S.Parries,S.Dodges,S.Pursuits,S.Finishers);
    TextAt(C,Y-1,Score,19.f,Paper);
    Rect(C-294,Y+26,588,1.f,Alpha(Gold,.48f));
    Key(C-148,Y+59,TEXT("T"),true,34); TextAt(C-71,Y+58,TEXT("再来一局"),21.f,Gold);
    Key(C+54,Y+59,TEXT("X")); TextAt(C+128,Y+58,TEXT("收剑离开"),21.f,Paper);
    Choices(P,C,Y+107);
}

void ASwordHUD::Help(ASwordPlayer& P)
{
    const float C=W*.5f,Y=H*.5f;
    Wash(C-457,Y-261,914,522,Ink,.094f);
    TextAt(C,Y-212,TEXT("试剑要诀"),39,Gold,true);
    const TCHAR* Rows[][2]={
        {TEXT("左键"),TEXT("命中后接三连。弹反或踏影后，立即按左键追击。")},
        {TEXT("右键"),TEXT("金圈亮起时点按弹反。长按防守，每次格挡耗 22 真气。")},
        {TEXT("E"),TEXT("轻点重剑，长按蓄力破势。对手架势归零，再按 E 终结。")},
        {TEXT("C"),TEXT("配合方向闪避。击中前一瞬闪开可触发踏影。")},
        {TEXT("F  /  R"),TEXT("剑意满百可出万剑归宗。回春散每瓶最多恢复 60 气血。")},
        {TEXT("WASD"),TEXT("移动，Shift 疾跑，Z 切换缓步。空格二段长按借力上房。")},
        {TEXT("Q"),TEXT("切磋中切换视角锁定，游历时镜头回正。滚轮调整远近。")},
        {TEXT("T  /  X"),TEXT("开始或再战，收剑退出。战前用 1、2、3 调整功法、剑法和难度。")},
        {TEXT("B  /  V"),TEXT("夜游渡口或回到白天。H 隐藏界面，P 暂停。")}
    };
    for(int I=0;I<9;++I)
    {
        const float Row=Y-154+I*40;
        TextAt(C-302,Row,Rows[I][0],18,Gold);
        TextAt(C-234,Row,Rows[I][1],17,Paper,false,1);
    }
    TextAt(C,Y+218,P.Round.Active() ? TEXT("Tab   合上要诀     ·     切磋仍在进行") : TEXT("Tab   合上要诀"),17,Jade);
}

void ASwordHUD::DrawHUD()
{
    Super::DrawHUD();
    auto* P=Cast<ASwordPlayer>(GetOwningPlayerController());
    if (!P || !Canvas || !P->Hero || !P->Rival) return;
#if !UE_BUILD_SHIPPING
    static const bool Inspect=FParse::Param(FCommandLine::Get(),TEXT("JianLegs"));
#else
    constexpr bool Inspect=false;
#endif
    if (P->bHideUI && !Inspect) return;
    if (!InkFont)
    {
        const auto Load=[this](const TCHAR* File)
        {
            UFont* Asset=NewObject<UFont>(this);
            Asset->FontCacheType=EFontCacheType::Runtime;
            Asset->GetMutableInternalCompositeFont()=FCompositeFont(FName(TEXT("Regular")),FPaths::ProjectContentDir()/TEXT("Type")/File,
                EFontHinting::Default,EFontLoadingPolicy::LazyLoad);
            return Asset;
        };
        InkFont=Load(TEXT("brush.ttf"));
        PlainFont=Load(TEXT("noto.ttf"));
    }
    Scale=FMath::Max(.1f,FMath::Min(Canvas->SizeX/1440.f,Canvas->SizeY/810.f));
    W=Canvas->SizeX/Scale; H=Canvas->SizeY/Scale;
#if !UE_BUILD_SHIPPING
    if (Inspect)
    {
        // Screen-space overlay for recorded pose checks only. Don't infer
        // bend from the projected line: measure the two 3D segments.
        for (ASwordFighter* Person : {P->Rival.Get(),P->Hero.Get()})
        {
            FVector2D Spot;
            if (!P->ProjectWorldLocationToScreen(Person->GetActorLocation(),Spot) ||
                Spot.X<0 || Spot.X>Canvas->SizeX || Spot.Y<0 || Spot.Y>Canvas->SizeY) continue;
            const float X=Person==P->Hero ? 178.f : W-178.f;
            Wash(X-184.f,25.f,368.f,101.f,Ink);
            TextAt(X,54.f,Person==P->Hero ? TEXT("沈行舟") : TEXT("谢孤鸿"),32.f,Paper,true);
            for (bool Right : {false,true})
            {
                const auto Leg=Person->Leg(Right);
                const auto Tint=Right ? Gold : Jade;
                TextAt(X+(Right ? 68.f : -68.f),96.f,
                       FString::Printf(TEXT("%s  %.1f°"),Right ? TEXT("右膝") : TEXT("左膝"),Leg.Bend()),19.f,Tint);
                FVector2D Points[3];
                if (!P->ProjectWorldLocationToScreen(Leg.Hip,Points[0]) ||
                    !P->ProjectWorldLocationToScreen(Leg.Knee,Points[1]) ||
                    !P->ProjectWorldLocationToScreen(Leg.Ankle,Points[2])) continue;
                for (auto& Point:Points) Point/=Scale;
                const float Pixel=Person==P->Hero ? 1.f : .75f;
                for (int32 I=0;I<2;++I)
                {
                    const auto& A=Points[I]; const auto& B=Points[I+1];
                    Line(A.X,A.Y,B.X,B.Y,Black,5.f*Pixel);
                    Line(A.X,A.Y,B.X,B.Y,Tint,2.65f*Pixel);
                }
                for (int32 I=0;I<3;++I)
                {
                    const float Radius=(I==1 ? 6.f : 4.f)*Pixel;
                    const auto& V=Points[I];
                    Arc(V.X,V.Y,Radius*.5f,1.f,Black,Radius);
                    Arc(V.X,V.Y,Radius,1.f,Tint,2.f*Pixel);
                }
            }
        }
        Wash(W*.5f-202,H-79,404,50,Ink);
        TextAt(W*.5f,H-55,TEXT("髋  ·  膝  ·  踝      伸直时为 0°"),19.f,Ivory);
        return;
    }
#endif
    if (P->Round.State==Jian::Mode::Roam)
    {
        OldLife=OldEnemy=1.f;
        Roam(*P);
    }
    else Duel(*P);
    if (!P->Round.Result()) Sky(*P);
    if (P->bHelp) Help(*P);
    else
    {
        if (P->Round.Result()) Decision(*P);
        Band(W-194,H-68,201,40,Alpha(Ink,.56f),-1);
        Key(W-110,H-48,TEXT("Tab"),false,49); TextAt(W-52,H-49,TEXT("招式"),17,Paper);
        if (P->HintLife>0)
        {
            const float Y=P->Round.State==Jian::Mode::Roam ? H-170 : H-202;
            Wash(W*.5f-220,Y-21,440,43,Alpha(Ink,P->HintLife*3.));
            TextAt(W*.5f,Y-1,P->Hint,19,Alpha(Paper,P->HintLife*3.));
        }
    }
}
