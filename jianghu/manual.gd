extends RefCounted
## Combat rules shared by the player, automatic play and preview. Only resolve()
## uses randomness; inspecting a skill or target never advances either RNG.
const NAMES = ["青萍点水", "流云三叠", "横江飞雪", "长虹贯日", "周天吐纳", "金疮药"]
const COST = [0,24,32,16,0,0]
const LABEL = ["单体 · 回气","单体 · 三连","全体 · 剑雨","绝技 · 单体","内功 · 恢复","药品 · 疗伤"]
const WEAPON = ["截江刀","双雁回锋","横山落刃","回风斩","卷沙刀","追命连环","突刺","裂石斩"]
const FOCUS = 3
const FINISHER = 3
const BREATHE = 4
const MEDICINE = 5

static func power(k:int,level:int) -> int:
	return [21+level*3,35+level*5,23+level*4,67+level*8,25+level*5,54][k]

static func hint(k:int,level:int) -> String:
	match k:
		0: return "刺一人，威力 %d。回气 20，令其露出破绽。" % power(0,level)
		1: return "连刺一人三次，总威力 %d。命中有破绽的对手时威力增加一半。" % power(1,level)
		2: return "剑气横扫所有对手，每人威力 %d。" % power(2,level)
		3: return "消耗三层剑势，威力 %d。此剑必中，无视招架。" % power(3,level)
		4: return "恢复 %d 气血与 45 真气。施展后须间隔两次行动。" % power(4,level)
		_: return "消耗一份金疮药，立即恢复 54 气血。"

static func legal(k:int,a:Dictionary,stock:int) -> String:
	if k<0 or k>=NAMES.size(): return "招式不可用"
	if k==FINISHER and a.focus<FOCUS: return "再出 %d 招攒满剑势" % (FOCUS-a.focus)
	if k==MEDICINE and stock<=0: return "金疮药已尽"
	if k==BREATHE and a.wait>0: return "还需间隔 %d 次行动" % a.wait
	if k==BREATHE and a.hp>=a.max and a.qi>=a.qmax: return "气血与真气已满"
	if k==MEDICINE and a.hp>=a.max: return "气血已满"
	if a.qi<COST[k]: return "真气不足，可用青萍点水回气"
	return ""

static func auto_choice(team:Array) -> Array:
	# A player may hand the next decision back at any time. Never spend items.
	var a=team[0]
	var live=[]
	for i in range(1,team.size()):
		if team[i].hp>0: live.append(i)
	live.sort_custom(func(i,j): return team[i].hp<team[j].hp)
	var target=live[0]
	var enemy=team[target]
	if enemy.hp<=power(0,a.lvl): return [0,target]
	if a.focus==FOCUS and a.qi>=COST[3]: return [3,live[-1] if live.size()>1 and enemy.hp<34 else target]
	if a.hp<=a.max*.33 and a.wait==0: return [4,target]
	if enemy.hp<=power(1,a.lvl) and a.qi>=COST[1]: return [1,target]
	if live.size()>1 and a.qi>=COST[2]+6: return [2,target]
	if a.qi>=COST[1] and (enemy.mark or enemy.hp<=power(1,a.lvl)): return [1,target]
	return [0,target]

static func choose_enemy(a:Dictionary,rng:RandomNumberGenerator) -> Dictionary:
	var strong=a.qi>=30 and rng.randi_range(0,99)<(65 if a.hp*2<a.max else 40)
	var skill=WEAPON[a.id]
	if strong:
		a.qi-=30
	else:
		skill="斜劈" if a.faction==1 else "顺水推舟"
		a.qi=mini(60,a.qi+18)
	return {"name":skill,"heavy":strong,"hits":2 if strong and a.id%2==1 else 1,
		"power":(9+int(.68*a.lvl)+a.mastery*2+(6 if strong else 0)) if not a.assist else (5+int(a.lvl*.48)+(4 if strong else 0))}

static func resolve(power_value:int,src:Dictionary,dst:Dictionary,rng:RandomNumberGenerator,sure:bool=false) -> Dictionary:
	var outcome="hit"
	var damage=power_value
	if not sure:
		var roll=rng.randi_range(1,100)
		if roll<=dst.dodge:
			damage=0
			outcome="dodge"
		elif roll<=dst.dodge+dst.parry:
			damage=maxi(1,roundi(damage*.42))
			outcome="parry"
		elif rng.randi_range(1,100)<=src.crit:
			damage=roundi(damage*1.38)
			outcome="crit"
	return {"damage":damage,"how":outcome}

