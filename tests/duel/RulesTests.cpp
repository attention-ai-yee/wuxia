// Exact inputs and range boundaries, using the production C++ source.
#include "DuelRules.h"
#include <cassert>
#include <cstdio>
using namespace Jian;
using A=Action;
using K=Key;
constexpr double Dt=1./120.;
static Duel make(double Range=1.7,int Level=2,Arts Style={})
{
    Duel D;
    D.Reset(true,{0,0},{Range,0},Style,Level);
    D.Foe.Cooldown=100;
    return D;
}

static void run(Duel& D,double Seconds,Inputs I={})
{
    for (int N=0; N<int(std::round(Seconds/Dt)); ++N) D.Step(Dt,I);
}

static void incoming(Duel& D,double Delay=.08)
{
    D.Foe.Set(A::Light1,.62);
    D.Foe.Elapsed=D.Foe.Duration*.405-Delay;
}

static void reach()
{
    for (int Case=0;Case<5;++Case)
    {
        Duel D=make();
        if (Case==1) D.Foe.Pos.X=6;
        if (Case==2) D.Foe.Z=2.31;
        if (Case==3) D.Sight=false;
        if (Case==4) D.Foe.Guard=true;
        D.Press(K::Light);
        run(D,.24);
        assert(D.Confirmed==(Case==0));
        assert(D.Clashed==(Case==4));
        assert(D.Foe.HP==(Case==0 ? 294 : 310));
        D.Press(K::Light); run(D,.17);
        assert(D.Hero.Act==(Case==0 ? A::Light2 : A::Light1));
    }
    Duel D=make(1.8,1);
    Inputs I; I.Light=true; run(D,1.01,I);
    assert(D.Score.Damage==64 && D.Score.Best==3 && D.Focus==52);
    for (int Case=0; Case<3; ++Case)
    {
        D=make(3.7);
        D.Sight=false;
        D.Overhead=Case!=0;
        D.Foe.Z=Case==2 ? 2.35 : 0.;
        D.Focus=100;
        D.Press(K::Ultimate); run(D,.55);
        assert(D.Score.Damage==(Case==1 ? 112 : 0));
    }
    std::puts("OK  reach, vertical limit, cover, blocked combo, three light cuts");
}

static void arts()
{
    for (int Inner=0; Inner<3; ++Inner)
    for (int Sword=0; Sword<3; ++Sword)
    {
        Arts S{Inner,Sword};
        Duel D=make(1.7,2,S);
        assert(D.Hero.HP==(Inner==0 ? 150 : 120));
        D.Press(K::Heavy); run(D,.52);
        assert(D.Foe.Posture==(Sword==2 ? 15 : 40));
        assert(D.Score.Damage==int(std::round((Inner==2 ? 1.15 : 1.)*(Sword==2 ? 53.2 : 38.))));
    }
    Duel D=make();
    D.Press(K::Heavy); Inputs I; I.Heavy=true; run(D,.55,I);
    assert(D.Hero.Charging && D.Hero.Charge>.8 && !D.Hero.Struck);
    run(D,.45,I);
    assert(D.Foe.Act==A::Broken && D.Score.ChargedHits==1 && D.Score.Damage==59);
    D.Qi=0;
    D.Press(K::Heavy); run(D,.84);
    assert(D.Score.Finishers==1 && D.Score.Damage==152 && !D.CanFinish());
    D.Focus=100; D.Press(K::Ultimate); run(D,.72);
    assert(D.Focus==0 && D.Foe.HP==0);
    run(D,.85); assert(D.State==Mode::Won);
    D.Reset(true,{0,0},{4.35,0},Arts{},2);
    assert(!D.Score.Best && !D.Opening && D.Hero.HP==150 && D.Foe.HP==310 && D.Qi==100);
    std::puts("OK  all nine builds, charge, break, free finisher, ultimate, rematch");
}

static void defence()
{
    Duel D=make();
    incoming(D); D.Press(K::Defend); run(D,.095);
    assert(D.Score.Parries==1 && D.Freeze>0 && D.Hero.HP==150 && D.Focus==35);
    D.Press(K::Light); run(D,.47);
    assert(D.Score.Pursuits==1 && D.Foe.Act==A::Broken && D.Focus==49);
    D=make();
    Inputs I; I.Defend=true;
    run(D,.315,I); incoming(D); run(D,.11,I);
    assert(!D.Score.Parries && D.Hero.HP==146 && D.Qi==78);
    D.Tonic(); assert(D.Hero.HP==150 && D.Tonics==2);
    D=make(1.7,2,{2,1});
    run(D,.22,I); incoming(D); run(D,.1,I);
    assert(D.Score.Parries==1 && D.Focus==47 && D.Score.Damage==32);
    D=make();
    incoming(D); D.Press(K::Dash); run(D,.15);
    assert(D.Score.Dodges==1 && D.Focus==22 && D.Qi==76);
    D.Press(K::Light); run(D,.57);
    assert(D.Score.Pursuits==1 && D.Score.Damage>0);
    D=make(); D.Foe.Cooldown=100; D.Press(K::Dash); run(D,.35);
    assert(std::abs(D.Hero.Pos.X+4.96)<.045);
    std::puts("OK  tap parry, frozen input, held block, tonic, perfect dodge, pursuit");
}

static void spar()
{
    for (int Level=1;Level<=3;Level++)
    {
        Duel D=make(4.35,Level); D.Foe.Cooldown=.44;
        run(D,55.);
        assert(D.State==Mode::Lost && D.Hero.HP==0);
        assert(D.Hero.Act==A::Free && D.Foe.Act==A::Free && !D.Foe.Guard);
        D=make(4.35,Level,{1,1}); D.Foe.Cooldown=.44;
        for(int Count=0;Count<120*100 && !D.Result();++Count)
        {
            if (D.CanFinish()) D.Press(K::Heavy);
            else if (D.CanChase()) D.Press(K::Light);
            else if (D.Foe.ImpactIn()<.13 && D.Hero.Act!=A::Guard) D.Press(K::Defend);
            else if (D.Focus>=100 && !D.Hero.Swing()) D.Press(K::Ultimate);
            D.Step(Dt,{});
        }
        std::printf("AI %d   %.1fs   hp %d:%d   parry %d   chase %d   finish %d\n",
            Level,D.Score.Time,D.Hero.HP,D.Foe.HP,D.Score.Parries,D.Score.Pursuits,D.Score.Finishers);
        assert(D.State==Mode::Won && D.Score.Parries>0 && D.Score.Pursuits>0);
        assert(D.Hero.Act==A::Free && D.Foe.Act==A::Free && !D.Foe.Guard);
    }
}

static void transfers()
{
    for (int Gait=0; Gait<3; ++Gait)
    {
        Duel D;
        D.Reset(false,{0.,0.},{0.,-4.35},{});
        Inputs Go; Go.Walk=Gait==0; Go.Sprint=Gait==2;
        Go.Direction={0.,-1.};
        const double Cruise=Go.Walk ? 1.65 : Go.Sprint ? 6.84 : 3.42;
        D.Step(Dt,Go);
        assert(D.Hero.Pos.Y<0. && D.Hero.Velocity.Length()<Cruise*.1);
        run(D,.43,Go);
        assert(std::abs(D.Hero.Velocity.Length()-Cruise)<.001);
        const double Start=D.Now;
        D.Press(K::Light);
        double Contact=-1.;
        for (int I=0; I<54; ++I)
        {
            D.Step(Dt,Go);
            assert(D.Hero.Velocity.Length()>Cruise*.39);
            if (D.Hero.Struck && Contact<0.) Contact=D.Now-Start;
        }
        assert(std::abs(Contact-.412/D.Style.Speed()*.405)<2.1*Dt);
        assert(D.Hero.Act==A::Free && std::abs(D.Hero.Velocity.Length()-Cruise)<.001);
        Go.Direction={0.,1.};
        double Slowest=Cruise;
        for (int I=0;I<62;I++)
        {
            const V2 Last=D.Hero.Velocity;
            D.Step(Dt,Go);
            Slowest=std::min(Slowest,D.Hero.Velocity.Length());
            assert((D.Hero.Velocity-Last).Length()<.46);
        }
        assert(Slowest<.24 && std::abs(D.Hero.Velocity.Y-Cruise)<.001);
        const V2 Stop=D.Hero.Pos;
        run(D,.29);
        assert(D.Hero.Velocity.Length()<.001 && (D.Hero.Pos-Stop).Length()<.60);
        const V2 End=D.Hero.Pos;
        run(D,.75);
        assert((D.Hero.Pos-End).Length()<.0001);
        run(D,.40,Go);
        D.Press(K::Heavy);
        Go.Heavy=true;
        D.Step(Dt,Go);
        assert(D.Hero.Velocity.Length()>.9*Cruise);
        run(D,.30,Go);
        assert(D.Hero.Charging && D.Hero.Velocity.Length()<.01);
    }
    std::puts("OK  ground ramp, planted reverse, cut carry, strike time, brake, charge");
}

int main()
{
    reach(); arts(); defence(); spar(); transfers();
    std::puts("DUEL TESTS PASSED");
}
