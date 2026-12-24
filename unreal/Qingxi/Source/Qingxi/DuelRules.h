#pragma once

// Deterministic core shared by the PC game and the native timing tests.
// Positions are in metres. The engine supplies actual swept locations every frame.
// No world timers or animation notifies participate in hit detection.
#include <algorithm>
#include <array>
#include <cmath>
#include <vector>

namespace Jian
{
struct V2
{
    double X=0, Y=0;
    V2 operator+(V2 B) const { return {X+B.X,Y+B.Y}; }
    V2 operator-(V2 B) const { return {X-B.X,Y-B.Y}; }
    V2 operator*(double S) const { return {X*S,Y*S}; }
    V2 Right() const { return {-Y,X}; }
    double Dot(V2 B) const { return X*B.X+Y*B.Y; }
    double Length() const { return std::sqrt(Dot(*this)); }
    V2 Unit() const { const double D=Length(); return D>1e-6 ? *this*(1./D) : V2{}; }
    V2 Towards(V2 Other,double MaxStep) const
    {
        const V2 D=Other-*this;
        return D.Length()<=MaxStep ? Other : *this+D.Unit()*MaxStep;
    }
};

enum class Action { Free, Guard, Dodge, Parry, Hurt, Broken, Bow, Wind, Light1, Light2, Light3, Heavy, Pursuit, Finisher, Ultimate };
enum class Key { Light, Defend, Dash, Heavy, Ultimate, Count };
enum class Mode { Roam, Active, Closing, Won, Lost };
enum class Event
{
    Swing, Landed, Clash, Counter, Braced, Wounded, Break, Dash, Evade, Chase, Finish, 
    Windup, Cue, Riposte, Enrage, Charge, Charged, Special, Heal, NoQi, NoFocus,
    Win, Loss, Cover, Dry, Full
};

struct Notice
{
    Event What;
    bool Rival;
    int Amount;
    Action Move;
    double Power;
};

struct Arts
{
    int Inner=0, Sword=0; // Changchun, Lingxu, Chiyang / Liuyun, Tingyu, Duanyue
    int InnerRank=0, SwordRank=0;
    bool Moon=false;
    int Health() const { return Inner==0 ? 150+12*InnerRank : 120; }
    int Regen() const { return Inner==1 ? 32+4*InnerRank : 19; }
    double Attack() const { return (Inner==2 ? 1.15+.05*InnerRank : 1.)*(1.+.06*SwordRank); }
    int Cost() const { return Inner==1 ? 15 : 24; }
    int Heal() const { return Inner==0 ? 2 : 0; }
    int Bonus() const { return (Inner==2 ? 12 : 0)+(Moon ? 10 : 0); }
    double Speed() const { return Sword==0 ? 1.18+.03*SwordRank : 1.; }
    double Window() const { return Sword==1 ? .35 : .217; }
    int Counter() const { return Sword==1 ? 28+8*SwordRank : 12; }
    double Heavy() const { return Sword==2 ? 1.4 : 1.; }
    int Extra() const { return Sword==2 ? 6*SwordRank : 0; }
    int Break() const { return Sword==2 ? 85 : 60; }
};

struct Inputs
{
    V2 Direction;
    bool Light=false, Defend=false, Heavy=false, Sprint=false, Walk=false;
};

struct Body
{
    V2 Pos, Face{0,-1}, Desired, Velocity, Impulse, DashDir;
    // Velocity at the last change of ground intent, in metres per second.
    V2 RampFrom, RampGoal, EntryVelocity;
    double RampTime=0., RampDuration=0., FirstTurn=0.;
    double Z=0;
    bool Air=false;
    int HP=150, MaxHP=150, Serial=0;
    Action Act=Action::Free;
    double Elapsed=0, Duration=0, Charge=0;
    bool Struck=false, Charging=false;
    void Turn(V2 Direction) { if (Direction.Length()>1e-6) Face=Direction.Unit(); }
    void Set(Action Move=Action::Free,double Time=0);
    void Advance(double Dt,bool Roaming=false);
    void GroundStride(double Dt);
    bool Light() const { return Act>=Action::Light1 && Act<=Action::Light3; }
    bool Swing() const { return Act>=Action::Light1; }
    double Phase() const { return Duration>0 ? std::clamp(Elapsed/Duration,0.,1.) : 0; }
    double Contact() const { return Act==Action::Heavy || Act==Action::Finisher ? .51 : .405; }
};

struct Opponent : Body
{
    int Level=2, Posture=100, Pattern=0, Stack=0;
    double Reach=2.89, WindTime=0, SweepTime=0, Cooldown=.44;
    bool Guard=false, Committed=false, Executed=false, Enraged=false, Cue=false;
    bool Nova=false, Power=false, Chain=false, Reversal=false, Riposte=false;
    Action Technique=Action::Light1;
    bool Master() const { return Level==3; }
    double StartPhase() const { return Technique==Action::Heavy ? .257 : .16; }
    double Delay() const { return SweepTime*((Technique==Action::Heavy ? .51 : .405)-StartPhase()); }
    double ImpactIn() const;
    double Cone() const { return Nova ? 3.14159265 : Power ? 1.96 : 1.4; }
    bool Covers(V2 Point) const;
};

struct Record
{
    int Parries=0, Dodges=0, Pursuits=0, Finishers=0, Best=0, ChargedHits=0, Damage=0;
    double Time=0;
};

class Duel
{
public:
    Mode State=Mode::Roam;
    Arts Style;
    Body Hero;
    Opponent Foe;
    Record Score;
    double Qi=100, Opening=0, Freeze=0, Now=0, DodgeLock=0, GuardLock=0, Grace=0;
    int Focus=0, Tonics=3, Streak=0;
    bool ByDodge=false, Confirmed=false, Clashed=false, Sight=true, Overhead=false;
    V2 Detour;
    std::vector<Notice> Events;
    void Reset(bool Fight,V2 Begin,V2 Other,Arts School,int Level=2);
    void Press(Key Command);
    void Tonic();
    void Step(double Dt, const Inputs& Input);
    bool Active() const { return State==Mode::Active; }
    bool Result() const { return State==Mode::Won || State==Mode::Lost; }
    double Distance() const { return (Hero.Pos-Foe.Pos).Length(); }
    bool InPlane() const { return Sight && std::abs(Hero.Z-Foe.Z)<=2.3; }
    bool CanFinish() const;
    bool CanChase() const;
private:
    double ComboTime=0, StreakTime=0, EndTime=0;
    int Next=0;
    V2 Origin;
    std::array<double,static_cast<int>(Key::Count)> Queue{};
    bool Buffered(Key K) const { return Queue[int(K)]>0 && Queue[int(K)]>=Now; }
    void Erase(Key K) { Queue[int(K)]=0; }
    void Emit(Event E,bool Enemy=false,int Damage=0);
    void Hurt(double Damage,int Impact,double Push,bool Big,bool Counter=false);
    void Strike();
    void Receive();
    void Play(double Dt,const Inputs& Input);
    void BeginMove();
    void Think(double Dt);
    void Stop(double Seconds) { Freeze=std::max(Freeze,Seconds); }
    void Reward(bool Evade);
    void Gain(int Value) { Focus=std::min(100,Focus+Value); }
};
}
