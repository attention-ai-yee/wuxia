#include "DuelRules.h"

namespace Jian
{
using A=Action;
using K=Key;
using E=Event;
static double Ease(double T) { return T*T*(3.-2.*T); }
static int Round(double V) { return int(std::round(V)); }

void Body::Set(A Move,double Time)
{
    EntryVelocity=(Act==A::Free || Act==A::Guard || Light()) ? Velocity : V2{};
    Act=Move; Duration=Time; Elapsed=0; Struck=false;
    Charging=false; Charge=0;
    ++Serial;
}

void Body::GroundStride(double Dt)
{
    const double Speed=Velocity.Length(), Goal=Desired.Length();
    const bool Stop=Goal<.001;
    const double Alignment=Speed>.05 && !Stop ? Velocity.Dot(Desired)/(Speed*Goal) : 1.;
    // Keep a small initial response, then push off and roll out of the
    // acceleration. Reversals pass through a loaded support leg at low speed.
    if (std::abs(Goal-RampGoal.Length())>.02 ||
        (!Stop && RampGoal.Unit().Dot(Desired.Unit())<.89) || RampDuration<=0.)
    {
        RampTime=0.;
        RampFrom=Velocity;
        if (Stop) RampDuration=std::clamp(.094+.017*Speed,.102,.190);
        else if (Alignment<-.57) RampDuration=.202+.024*std::min(6.84,Speed);
        else if (Alignment<.72) RampDuration=.136+.014*std::min(6.84,Speed);
        else RampDuration=std::clamp(.107+.021*std::abs(Goal-Speed),.118,.25);
        if (!Stop && Speed<.25) RampDuration+=.114*FirstTurn;
    }
    FirstTurn=0.;
    RampGoal=Desired;
    RampTime=std::min(RampDuration,RampTime+Dt);
    const double T=RampTime/RampDuration;
    const double Mix=Stop ? 1.-(1.-T)*(1.-T)*(1.+1.25*T) : .24*T+.76*Ease(T);
    Velocity=RampFrom*(1.-Mix)+RampGoal*Mix;
    if (T>=1.) Velocity=RampGoal;
}

void Body::Advance(double Dt,bool Roaming)
{
    const bool Walk=(Act==A::Free || Act==A::Guard) && !Air;
    if (Roaming && Walk) GroundStride(Dt);
    else if (Walk)
    {
        RampDuration=0.;
        const bool Brake=Desired.Length()<Velocity.Length() || Velocity.Dot(Desired)<0;
        Velocity=Velocity.Towards(Desired, (Brake ? 52. : 32.)*Dt);
    }
    else { Velocity=Desired; RampDuration=0.; }
    Pos=Pos+(Velocity+Impulse)*Dt;
    Impulse=Impulse.Towards({},42.*Dt);
    Desired={};
}

double Opponent::ImpactIn() const
{
    if (Act==A::Wind) return std::max(0.,Duration-Elapsed)+Delay();
    return Swing() && !Struck ? std::max(0.,Duration*Contact()-Elapsed) : 1000.;
}

bool Opponent::Covers(V2 Point) const
{
    const V2 D=Point-Pos;
    return D.Length()<=Reach && (D.Length()<.001 || Nova || Face.Dot(D.Unit())>=std::cos(Cone()));
}

void Duel::Reset(bool Fight,V2 Begin,V2 Other,Arts School,int Level)
{
    *this=Duel{};
    Style=School;
    State=Fight ? Mode::Active : Mode::Roam;
    Hero.MaxHP=Hero.HP=Style.Health();
    Foe.Level=std::clamp(Level,1,3);
    Foe.MaxHP=Foe.HP=Foe.Master() ? 970 : Foe.Level==2 ? 310 : 132;
    Hero.Pos=Begin; Foe.Pos=Other;
    Hero.Turn(Other-Begin); Foe.Turn(Begin-Other);
}

void Duel::Emit(E Item,bool Enemy,int Damage)
{
    const Body& B=Enemy ? static_cast<const Body&>(Foe) : Hero;
    Events.push_back({Item,Enemy,Damage,B.Act,B.Charge});
}

void Duel::Press(K Command)
{
    if ((!Active() && State!=Mode::Roam) || Command==K::Count) return;
    if (Command==K::Defend || Command==K::Dash)
    {
        Erase(K::Light); Erase(K::Heavy);
        if (Command==K::Dash) Erase(K::Defend);
    }
    const double Life=(Command==K::Light && Opening>0) ? .37 :
        (Command==K::Heavy || Command==K::Ultimate) ? .245 : .214;
    Queue[int(Command)]=Now+Life;
}

void Duel::Tonic()
{
    if (!Active() || Hero.HP<=0) return;
    if (Hero.HP>=Hero.MaxHP) { Emit(E::Full); return; }
    if (Tonics<1) { Emit(E::Dry); return; }
    const int Amount=std::min(Hero.MaxHP-Hero.HP,60);
    --Tonics; Hero.HP+=Amount;
    Emit(E::Heal,false,Amount);
}

bool Duel::CanChase() const
{
    return Active() && Opening>0 && Foe.HP>0 && InPlane() && Distance()<=7.25;
}

bool Duel::CanFinish() const
{
    return Active() && Foe.HP>0 && Foe.Act==A::Broken && !Foe.Executed && InPlane() && Distance()<5.2;
}

void Duel::Reward(bool Evade)
{
    if (Foe.HP<=0) return;
    ByDodge=Evade; Opening=.96;
}

void Duel::Hurt(double Damage,int Impact,double Push,bool Big,bool Counter)
{
    const int Amount=Round(Damage*(Foe.Act==A::Broken ? 1.45 : 1.));
    Score.Damage+=std::min(Foe.HP,Amount);
    Foe.HP=std::max(0,Foe.HP-Amount);
    StreakTime=2.2;
    Score.Best=std::max(Score.Best,++Streak);
    const bool Maxed=Hero.Act==A::Heavy && Hero.Charge>=.999;
    if (Maxed) ++Score.ChargedHits;
    Emit(Counter ? E::Counter : E::Landed,false,Amount);
    Stop(Maxed ? .093 : Big ? .067 : Hero.Act==A::Light2 ? .039 : .033);
    Foe.Impulse=(Foe.Pos-Hero.Pos).Unit()*std::sqrt(Push*84.);
    if (Foe.HP==0)
    {
        Foe.Set(A::Bow,.78); State=Mode::Closing; EndTime=.46;
        Stop(.083); Queue.fill(0);
        return;
    }
    if (Foe.Act==A::Broken) return;
    Foe.Posture=std::max(0,Foe.Posture-Impact);
    if (Foe.Posture==0)
    {
        Foe.Reversal=Foe.Nova=Foe.Guard=Foe.Executed=false;
        Foe.Stack=0;
        Foe.Set(A::Broken,Foe.Master() ? 1.38 : 1.81);
        Emit(E::Break,true);
    }
    else if ((Big && !Foe.Master() && !Foe.Swing()) || (Foe.Act==A::Free && Foe.Level==1))
    {
        Foe.Set(A::Hurt,.24);
        Foe.Cooldown=std::max(Foe.Cooldown,.32);
    }
}

void Duel::Strike()
{
    const A Move=Hero.Act;
    const bool Special=Move==A::Ultimate, Finish=Move==A::Finisher, Heavy=Move==A::Heavy || Finish;
    const bool Chase=Move==A::Pursuit, Last=Move==A::Light3;
    const double Reach=Special ? 8.2 : Chase ? 3.45 : Heavy ? 3.93 : Last ? 3.72 : 3.23;
    const double Cone=Heavy ? 1.59 : Last ? 2.08 : 1.31;
    const V2 Aim=(Foe.Pos-Hero.Pos).Unit();
    Confirmed=Clashed=false;
    Emit(E::Swing);
    const bool Clear=InPlane() || (Special && Overhead && std::abs(Hero.Z-Foe.Z)<=2.3);
    if (Active() && Foe.HP>0 && Clear && Distance()<=Reach && (Special || Hero.Face.Dot(Aim)>=std::cos(Cone)))
    {
        if (Foe.Guard && Hero.Light() && -Foe.Face.Dot(Aim)>std::cos(1.8))
        {
            Clashed=true;
            if (Foe.Master())
            {
                Foe.Posture=std::min(100,Foe.Posture+11);
                Foe.Reversal=true;
                Foe.Cooldown=std::min(Foe.Cooldown,.147);
            }
            else Foe.Posture=std::max(1,Foe.Posture-3);
            Hero.Impulse=Hero.Face*(-3.4);
            Emit(E::Clash,true); Stop(.043);
        }
        else
        {
            if (Heavy || Special || Chase)
            {
                Foe.Reversal=Foe.Guard=false;
                Foe.Stack=0;
            }
            const double Power=Ease(Hero.Charge);
            const double Raw=Special ? 112. : Finish ? 64.*Style.Heavy()+Style.Extra() :
                Chase ? 36.+Style.Counter()*.4 : Heavy ? (38.*Style.Heavy()+Style.Extra())*(1.+.56*Power) :
                Last ? 29. : Move==A::Light2 ? 19. : 16.;
            const int Impact=Special ? 120 : Finish ? 0 : Chase ? 39 : Heavy ? Style.Break()+Round(40.*Power) : Last ? 28 : 13;
            const double Push=Special ? 1.52 : Finish ? 1.25 : Chase ? .39 : Heavy ? 1.13+.54*Power : Last ? .88 : .22;
            Hurt(Raw*Style.Attack(),Impact,Push,Special || Heavy || Last || Chase);
            if (Finish) { Stop(.102); Emit(E::Finish); }
            if (Foe.Level>1 && Foe.HP>0 && Hero.Light() && 
                (Foe.Act==A::Free || (Foe.Act==A::Wind && !Foe.Committed)) && ++Foe.Stack>=2)
            {
                Foe.Guard=true;
                Emit(E::Cover,true);
            }
            Confirmed=true;
        }
    }
    if (Hero.Light())
    {
        Next=Confirmed ? (int(Move)-int(A::Light1)+1)%3 : 0;
        ComboTime=Confirmed ? .87 : 0.;
    }
    if (Confirmed && !Special)
    {
        Gain(Heavy ? 18 : Last && Style.Sword==0 ? 24 : 14);
        Hero.HP=std::min(Style.Health(),Hero.HP+Style.Heal());
    }
}

void Duel::Receive()
{
    Emit(E::Swing,true);
    if (!InPlane() || Hero.Act==A::Ultimate || Hero.Act==A::Finisher || Hero.Act==A::Bow || Grace>0) return;
    if (Hero.Act==A::Dodge)
    {
        if (Hero.Elapsed<=.161 && Foe.Covers(Origin))
        {
            ++Score.Dodges; Gain(22); Reward(true);
            Emit(E::Evade); Stop(.061);
        }
        return;
    }
    if (!Foe.Covers(Hero.Pos)) return;
    const bool Guard=Hero.Act==A::Guard && Hero.Face.Dot((Foe.Pos-Hero.Pos).Unit())>std::cos(1.94);
    if (Guard && Hero.Elapsed<=Style.Window())
    {
        if (Foe.Nova && Distance()>4.8) { Emit(E::Braced,true); return; }
        ++Score.Parries; Foe.Reversal=Foe.Guard=false; Foe.Stack=0;
        Gain(35+Style.Bonus()); Qi=std::min(100.,Qi+24.);
        Hurt(Style.Counter()*Style.Attack(),70,1.,true,true);
        Hero.Set(A::Parry,.21);
        Reward(false); Grace=.192; Stop(.105);
        return;
    }
    int Damage=(Foe.Master() ? 23 : Foe.Level==2 ? 19 : 13)+(Foe.Power ? 9 : 0);
    const bool Braced=Guard && Qi>=22;
    if (Braced)
    {
        Damage=int(std::ceil(Damage*.17)); Qi-=22;
    }
    else
    {
        Hero.Set(A::Hurt,.305); Next=0; GuardLock=.29; Streak=0; Stop(.064);
    }
    Hero.HP=std::max(0,Hero.HP-Damage);
    Hero.Impulse=Foe.Face*(Braced ? 4.2 : 7.9);
    Emit(Braced ? E::Braced : E::Wounded,true,Damage);
    if (!Hero.HP)
    {
        Hero.Set(A::Bow,1.4); EndTime=1.42; State=Mode::Closing;
        Queue.fill(0);
    }
}

void Duel::Play(double Dt,const Inputs& Input)
{
    Hero.Elapsed+=Dt;
    if (Hero.Charging)
    {
        if (!Input.Heavy) Hero.Charging=false;
        else if (Hero.Elapsed>=.16)
        {
            if (Hero.Charge==0.) Emit(E::Charge);
            Hero.Charge=std::min(1.,Hero.Charge+Dt/.45);
            Hero.Elapsed=.16+.026*Hero.Charge;
            if (Hero.Charge>=.9999)
            {
                Hero.Charge=1.; Hero.Charging=false;
                Emit(E::Charged);
            }
        }
    }

    GuardLock=std::max(0.,GuardLock-Dt);
    DodgeLock=std::max(0.,DodgeLock-Dt);
    if (Hero.Elapsed>=Hero.Duration && Hero.Act!=A::Free && Hero.Act!=A::Guard) Hero.Set();
    if (Hero.Act==A::Guard)
    {
        Erase(K::Defend);
        if (!Input.Defend && Hero.Elapsed>=Style.Window())
        {
            Hero.Set(); GuardLock=.145;
        }
    }

    const bool Guard=Input.Defend || Buffered(K::Defend) || Hero.Act==A::Guard;
    const bool Light=Input.Light || Buffered(K::Light);
    const bool Heavy=Buffered(K::Heavy);
    if (ComboTime<=0) Next=0;
    if (Hero.Act!=A::Guard && Hero.Act!=A::Heavy && Hero.Act!=A::Dodge)
        Qi=std::min(100.,Qi+Style.Regen()*Dt);

    bool Free=Hero.Act==A::Free || Hero.Act==A::Guard;
    if (Hero.Swing() && Hero.Struck && Hero.Act!=A::Ultimate && Hero.Act!=A::Finisher)
    {
        const double DefendAt=Hero.Light() ? .47 : .68;
        const double LinkAt=!Confirmed ? .91 : (Hero.Light() && Hero.Act!=A::Light3) ? .70 : .79;
        Free=(Guard && Hero.Phase()>=DefendAt) || ((Light || Heavy || Buffered(K::Ultimate)) && Hero.Phase()>=LinkAt);
        if (Heavy && (Confirmed || Clashed) && (CanFinish() || Hero.Light()) && Hero.Phase()>.54) Free=true;
    }
    if (Hero.Act==A::Parry && CanChase() && Hero.Phase()>.55) Free=Light || Heavy;
    if (Hero.Act==A::Dodge && CanChase() && Hero.Phase()>.67) Free=Light;

    const V2 Direction=Input.Direction;
    const V2 Target=Foe.Pos-Hero.Pos;
    const double TravelSpeed=Input.Walk ? 1.65 : Input.Sprint ? 6.84 : Active() ? 4.36 : 3.42;
    if (Buffered(K::Dash) && Qi>=Style.Cost() && DodgeLock<=0 && Hero.Act!=A::Hurt &&
        Hero.Act!=A::Ultimate && Hero.Act!=A::Finisher && Hero.Act!=A::Dodge)
    {
        Erase(K::Dash); Qi-=Style.Cost(); DodgeLock=.53; Origin=Hero.Pos;
        Hero.DashDir=Direction.Length()>.1 ? Direction.Unit() : Hero.Face*(-1.);
        Hero.Set(A::Dodge,.315); Emit(E::Dash);
    }
    else if (Free)
    {
        if (Active()) Hero.Turn(Target);
        else if (Direction.Length()>.01 && (Light || Heavy || Buffered(K::Ultimate))) Hero.Turn(Direction);
        if (Buffered(K::Ultimate) && (Focus==100 || !Active()))
        {
            Erase(K::Ultimate); Focus=0; Hero.Set(A::Ultimate,.88); Emit(E::Special);
        }
        else if (Heavy && CanFinish())
        {
            Erase(K::Heavy); Erase(K::Light); Opening=0; Next=0;
            ++Score.Finishers; Foe.Executed=true;
            Foe.Duration=std::max(Foe.Duration,Foe.Elapsed+.53);
            Grace=.44; Hero.Set(A::Finisher,.684);
        }
        else if (Heavy && Qi>=30)
        {
            Erase(K::Heavy); Qi-=30;
            Hero.Set(A::Heavy,.76); Hero.Charging=Input.Heavy; Next=0;
        }
        else if (Guard && GuardLock<=0 && !(CanChase() && Buffered(K::Light)))
        {
            Erase(K::Defend);
            if (Hero.Act!=A::Guard) Hero.Set(A::Guard,1000.);
        }
        else if (Light && CanChase())
        {
            Erase(K::Light); Hero.Turn(Target); Opening=0; Next=0;
            ++Score.Pursuits; Hero.Set(A::Pursuit,.444); Emit(E::Chase);
        }
        else if (Light)
        {
            Erase(K::Light);
            constexpr double Durations[]={.412,.443,.588};
            Hero.Set(A(int(A::Light1)+Next),Durations[Next]/Style.Speed());
        }
        else if (Direction.Length()>.001)
        {
            if (!Active())
            {
                Hero.FirstTurn=.5*(1.-Hero.Face.Dot(Direction));
                Hero.Turn(Direction);
            }
            Hero.Desired=Direction*(TravelSpeed*(Hero.Air ? 1.17 : 1.));
        }
    }

    if (Hero.Act==A::Dodge)
    {
        const double T=Hero.Phase();
        Hero.Desired=Hero.DashDir*((4.96/Hero.Duration)*(.1+.9*12*T*(1.-T)*(1.-T)));
    }
    if (Hero.Act==A::Guard) Hero.Desired=Direction*2.48;
    if (!Hero.Swing()) return;

    const double DistanceToStop=Target.Length()-1.54;
    if (!Active() && !Hero.Air && (Hero.Light() || Hero.Act==A::Heavy))
    {
        // Carry the planted step through a travelling cut. Use the actual
        // pressed direction on recovery so releasing or reversing still works.
        const bool HeavyCut=Hero.Act==A::Heavy;
        const double EaseOut=Ease(std::clamp(Hero.Elapsed/(HeavyCut ? .16 : .162),0.,1.));
        const double Keep=HeavyCut || Guard || Direction.Length()<.1 ? 0. : .42;
        const double Resume=Ease(std::clamp((Hero.Phase()-(HeavyCut ? .74 : .49))/(HeavyCut ? .22 : .47),0.,1.));
        const V2 Carry=Hero.EntryVelocity*(1.-(1.-Keep)*EaseOut);
        const V2 Through=Carry*(1.-Resume)+Direction*(TravelSpeed*Resume);
        // A release or reversal during follow-through must still dissipate
        // existing motion. Do not teleport to the new input velocity.
        Hero.Desired=Hero.Phase()>.47 || (!HeavyCut && Keep==0.) ?
                     Hero.Velocity.Towards(Through,42.*Dt) : Through;
        if (Resume>.06 && Direction.Length()>.1) Hero.Turn(Direction);
    }
    else if (Active() && (Hero.Act==A::Pursuit || Hero.Act==A::Finisher) && !Hero.Struck)
    {
        Hero.Turn(Target);
        Hero.Desired=Hero.Face*std::clamp(DistanceToStop*12.75,0.,Hero.Act==A::Pursuit ? 30. : 14.);
    }
    else if (Active() && Hero.Charging && Hero.Charge>0) Hero.Turn(Target);
    else if (Active() && Hero.Phase()<.39 && DistanceToStop>.02 && InPlane())
    {
        if (Hero.Phase()<.245) Hero.Turn(Target);
        const double Speed=Hero.Act==A::Heavy ? 6.43 : Hero.Act==A::Light3 ? 6.89 : 5.78;
        Hero.Desired=Hero.Face*std::min(Speed,DistanceToStop/Dt);
    }
    else if (Hero.Light() && Hero.Struck && Hero.Phase()>.56 && !Guard) Hero.Desired=Direction*2.64;
    if (Active() && !Hero.Air && (Hero.Light() || Hero.Act==A::Heavy) && Hero.EntryVelocity.Length()>.15)
    {
        // Keep some tangential motion from a sidestep. Ease the extension
        // into a lunge without stepping through the opponent at close range.
        const V2 Toward=Target.Unit();
        const V2 Across=Hero.EntryVelocity-Toward*Hero.EntryVelocity.Dot(Toward);
        const double Start=Ease(std::clamp(Hero.Elapsed/.108,0.,1.));
        const double Along=std::min(std::max(0.,DistanceToStop)/Dt,Hero.EntryVelocity.Dot(Toward));
        Hero.Desired=Hero.Desired*(.45+.55*Start)+(Across+Toward*(.55*Along))*(1.-Start);
    }
    if (!Hero.Struck && Hero.Phase()>=Hero.Contact())
    {
        Hero.Struck=true;
        Strike();
    }
}

void Duel::BeginMove()
{
    auto& R=Foe;
    const bool Boss=R.Master();
    ++R.Pattern;
    R.Riposte=R.Reversal; R.Reversal=false;
    R.Nova=Boss && R.Pattern%3==0 && !R.Riposte;
    R.Power=R.Nova || (R.Pattern%3==(Boss ? 2 : 0) && !R.Riposte);
    R.Chain=(R.Level==2 && R.Pattern%3==2) || (R.Enraged && R.Pattern%3==1);
    R.Reach=R.Nova ? 6.58 : Boss ? 3.97 : R.Power ? 3.63 : 2.89;
    R.Technique=R.Nova ? A::Light3 : R.Power ? A::Heavy : A::Light1;
    R.SweepTime=R.Nova ? .64 : R.Power ? .801 : R.Chain ? .515 : .625;
    R.WindTime=R.Nova ? 1.03 : R.Power ? .895 : R.Chain ? .425 : Boss ? .664 : .732;
    if (R.Enraged) R.WindTime-=.072;
    if (R.Riposte)
    {
        R.WindTime=R.Enraged ? .386 : .461; R.SweepTime=.526;
        R.Guard=false; R.Stack=0;
        Emit(E::Riposte,true);
    }
    R.Cue=R.Committed=false;
    R.Set(A::Wind,R.WindTime);
    Emit(E::Windup,true);
}

void Duel::Think(double Dt)
{
    auto& R=Foe;
    R.Elapsed+=Dt;
    R.Cooldown=std::max(0.,R.Cooldown-Dt);
    const V2 Aim=Hero.Pos-R.Pos;
    const double D=Aim.Length();
    if (R.Elapsed>=R.Duration && R.Act!=A::Free)
    {
        if (R.Act==A::Wind)
        {
            const double Over=R.Elapsed-R.Duration;
            R.Set(R.Technique,R.SweepTime);
            R.Elapsed=R.Duration*R.StartPhase()+Over;
        }
        else
        {
            if (R.Act==A::Broken)
            {
                R.Posture=100; R.Cooldown=.21; R.Guard=R.Level>1; R.Executed=false;
            }
            else if (R.Swing())
            {
                const bool Quick=R.Reversal || (R.Level==2 && R.Pattern%3==1) || (R.Enraged && R.Pattern%3==0);
                R.Cooldown=Quick ? .12 : R.Master() ? (R.Enraged ? .29 : .51) : .84;
                R.Nova=R.Riposte=R.Power=R.Guard=false; R.Stack=0;
            }
            R.Set();
        }
    }

    if (!R.Cue && R.ImpactIn()<=Style.Window())
    {
        R.Cue=true;
        if (R.Covers(Hero.Pos) && InPlane()) Emit(E::Cue,true);
    }
    if (R.Act==A::Wind)
    {
        if (R.Phase()<.55)
        {
            R.Turn(Aim);
            if (!R.Nova && D>1.66) R.Desired=R.Face*std::min(R.Master() ? 4.53 : 3.67,(D-1.66)/Dt);
        }
        else if (!R.Committed)
        {
            R.Committed=true; R.Guard=false; R.Stack=0;
        }
        return;
    }
    if (R.Swing())
    {
        if (!R.Struck && R.Phase()>=R.Contact()) { R.Struck=true; Receive(); }
        return;
    }
    if (R.Act!=A::Free) return;
    if (R.Master() && !R.Enraged && R.HP<=R.MaxHP*.5) { R.Enraged=true; Emit(E::Enrage,true); }
    R.Turn(Aim);
    const double DistanceToWind=R.Master() ? 4.62 : 3.29;
    if (!Sight && Detour.Length()>.1)
    {
        R.Desired=Detour*(R.Master() ? 3.65 : 2.86);
        return;
    }
    // Stand and read the opponent when neither side has committed to a cut.
    // The AI will still step into a player's opening attack or yield space.
    if (R.Pattern==0 && R.Cooldown>0 && !Hero.Swing() && D>=1.48) return;
    if (D<DistanceToWind && R.Cooldown<=0 && InPlane()) BeginMove();
    else if (D>DistanceToWind-.63) R.Desired=R.Face*(R.Master() ? 4.27 : R.Level==1 ? 2.48 : 3.05);
    else if (D<1.48) R.Desired=R.Face*(-1.82);
    else if (R.Enraged && R.Cooldown>.16) R.Desired=R.Face.Right()*(-.98);
}

void Duel::Step(double Dt,const Inputs& Input)
{
    if (Dt<=0 || Result()) return;
    if (Freeze>0)
    {
        const double Used=std::min(Dt,Freeze);
        Freeze-=Used; Dt-=Used;
        if (Dt<1e-7) return;
    }
    if (State==Mode::Closing)
    {
        EndTime-=Dt;
        Hero.Elapsed+=Dt; Foe.Elapsed+=Dt;
        Hero.Advance(Dt); Foe.Advance(Dt);
        if (EndTime<=0)
        {
            State=Hero.HP>0 ? Mode::Won : Mode::Lost;
            // This is a friendly bout. After the brief concession both
            // swordsmen return to standing, even if the winning hit parried.
            Hero.Set(); Foe.Set();
            Hero.Impulse=Foe.Impulse=Hero.Velocity=Foe.Velocity={};
            Hero.Desired=Foe.Desired={};
            Foe.Guard=false;
            Hero.Turn(Foe.Pos-Hero.Pos);
            Foe.Turn(Hero.Pos-Foe.Pos);
            Emit(State==Mode::Won ? E::Win : E::Loss);
        }
        return;
    }

    Now+=Dt;
    if (Active()) Score.Time+=Dt;
    ComboTime-=Dt; Opening=std::max(0.,Opening-Dt); Grace=std::max(0.,Grace-Dt);
    StreakTime-=Dt;
    if (StreakTime<=0) Streak=0;
    for (int I=0; I<int(K::Count); ++I)
    {
        if (Queue[I]<=0 || Buffered(K(I))) continue;
        Erase(K(I));
        if (K(I)==K::Ultimate && Focus<100) Emit(E::NoFocus);
        if ((K(I)==K::Heavy && !CanFinish() && Qi<30) || (K(I)==K::Dash && Qi<Style.Cost())) Emit(E::NoQi);
    }
    Play(Dt,Input);
    if (Active()) Think(Dt);
    if (Active() && std::abs(Hero.Z-Foe.Z)<1.67 && Distance()<1.03)
    {
        const V2 Push=(Foe.Pos-Hero.Pos).Unit()*((1.03-Distance())*.49/Dt);
        Hero.Desired=Hero.Desired-Push;
        Foe.Desired=Foe.Desired+Push;
    }
    Hero.Advance(Dt,State==Mode::Roam);
    if (State!=Mode::Roam) Foe.Advance(Dt);
}
} // namespace Jian
