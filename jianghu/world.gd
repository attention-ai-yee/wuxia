extends RefCounted
## Every date, journey and fight uses one timeline. A caravan is a pending
## transaction shared by the player and the offscreen simulation.
const PLACES = ["青溪镇", "青溪渡", "听竹林", "回春谷", "赤沙寨"]
const GROUPS = ["长风镖局","赤沙帮","回春谷"]
const NAMES = ["陆平川","铁九","宋远舟","周劲松","厉无咎","韩七","邱长风","沈烈","顾青萝","白芷","江采薇","叶素心"]
const ROLES = ["总镖头","趟子手","镖师","武师","大当家","刀客","探子","头领","谷主","药师","采药人","医师"]
const HOURS = "子丑寅卯辰巳午未申酉戌亥"
const SAVE_VERSION = 1
var d: Dictionary

# A fighter's speed sets the order. Agility and sword training also determine
# defensive reactions without requiring a timed input.
func attributes() -> Dictionary:
	var fast=style()==1
	return {"speed":12+d.sword*2+(4 if fast else 0),
	"dodge":5+d.sword+(7 if fast else 0),"parry":9+2*d.sword,
	"crit":7+d.sword*2,"regen":(2 if fast else 5)+d.inner,
	"breath":0 if fast else 2+int(d.inner/2.0)}

func style() -> int:
	return int(d.get("style",0))

func change_style():
	d.style=1-style()

func escort_party(side:int) -> Array:
	if not active() or side not in [0,1]: return []
	var focus=d.event.bandit if side==0 else d.event.guard
	var others=[d.people[focus]]
	for p in d.people:
		if p.id!=focus and p.f==d.people[focus].f and not p.inj and p.place==d.event.route:
			others.append(p)
			break
	return others


func _init():
	d = {"ver":SAVE_VERSION,"place":1,"pos":Vector2(550,699),"tick":5,"elapsed":0.0,"started":false,
	"silver":200,"hp":120,"qi":100.0,"potions":3,"inner":1,"sword":1,"xp":0,"focus":0,
	"stock":2,"herbs":5,"wins":0,"duels":0,"serial":0,"last":0,"next":5,"event":{},
	"people":[],"news":[],"power":[52,48,44],"rep":[0,0,0],"owner":0,"seed":4102,"visits":2,
	"black":0,"mark":""}
	for i in 12:
		var f = i / 4
		d.people.append({"id":i,"name":NAMES[i],"f":f,"place":[0,4,3][f],"job":"整备","inj":0,
		"skill":[13,10,11,12,14,11,9,12,8,7,8,9][i],"cash":24+i%3*5,"bond":0})
	note("你抵达青溪渡。码头上，运药的镖车被人拦下。")
	dispatch()
	schedule(false)

func roll(n:int) -> int:
	d.seed = (d.seed * 48271) % 2147483647
	return d.seed % n

func day() -> int:
	return d.tick / 12 + 1

func date() -> String:
	return "第%d日  %s时" % [day(),HOURS[d.tick%12]]

func note(message:String):
	d.news.push_front([date(),message])
	if d.news.size()>48:
		d.news.pop_back()

func hp_max() -> int:
	return 108+12*d.inner

func qi_max() -> int:
	return 92+8*d.inner

func price() -> int:
	if d.place==4 and d.black>0: return 12
	return maxi(12,34-d.stock*3+(4 if d.owner==1 else 0)-(6 if d.place==3 else 0))

func invest(f:int, amt:int):
	d.power[f]=clampi(d.power[f]+amt,12,99)

func choose(f:int) -> int:
	var best=-1
	var score=-999
	for p in d.people:
		if p.f!=f or p.inj>0: continue
		var v=p.skill+roll(6)+int(p.cash<18)*3
		if v>score:
			score=v
			best=p.id
	return best

func dispatch():
	var guard=choose(0)
	var bandit=choose(1)
	if guard<0 or bandit<0 or d.herbs<2:
		d.next=d.tick+1
		return
	d.herbs-=2
	d.serial+=1
	d.event={"id":d.serial,"guard":guard,"bandit":bandit,"until":d.tick+5,"route":1}
	note("%s押药过渡，%s率人设伏。" % [NAMES[guard],NAMES[bandit]])

func active() -> bool:
	return not d.event.is_empty() and d.event.id>d.last

func local_event() -> bool:
	return active() and d.place==d.event.route

func schedule(work:bool):
	for p in d.people:
		var phase=(d.tick+p.id*2)%12
		if active() and p.id in [d.event.guard,d.event.bandit]:
			p.place=d.event.route
			p.job="押送药车" if p.f==0 else "拦路截镖"
			continue
		if p.inj>0:
			p.place=3
			p.job="在谷中养伤"
			if work:
				p.inj-=1
				if p.cash>0: p.cash-=1
				if not p.inj: note("%s伤愈，重回江湖。" % p.name)
			continue
		var base=[0,4,3][p.f]
		if p.cash<12:
			p.job=["帮工赚银","倒卖货物","坐堂问诊"][p.f]
			p.place=0
			if work: p.cash+=6
		elif (d.tick%12) in [0,1,11] and p.id%4!=1:
			p.place=base
			p.job="歇息"
		elif p.f==2:
			if d.herbs<4 or phase%4==0:
				p.place=2
				p.job="入林采药"
				if work: d.herbs=mini(12,d.herbs+1)
			elif phase<7:
				p.place=3
				p.job="煎药疗伤"
			else:
				p.place=0
				p.job="行医问诊"
		elif p.id%4==1 or phase%5==0 or (active() and p.f==1 and p.id==4+((d.event.bandit+1)%4)):
			p.place=1
			p.job="驻守渡口" if d.owner==p.f else "打探虚实"
		elif phase%3==1:
			p.place=2
			p.job="巡查山道" if p.f==0 else "寻觅商队"
		else:
			p.place=base
			p.job="练功" if phase%2==0 else ["整装备镖","招募帮众"][p.f]
			if work and p.job=="练功" and roll(14)==0: p.skill=mini(p.skill+1,25)
		if work:
			p.cash=clampi(p.cash+(2 if p.job in ["驻守渡口","行医问诊"] else -1),0,70)

func strength(f:int) -> int:
	var total:int=d.power[f]/5
	for p in d.people:
		if p.f==f and p.place==1 and p.inj==0:
			total+=p.skill
	return total

func resolve(escort:bool, side:int=-1, detour:bool=false, escaped:bool=false, negotiated:bool=false) -> String:
	if not active(): return ""
	var ev:Dictionary=d.event
	var win=0 if escort else 1
	var lose=1-win
	var winner=d.people[ev.guard if escort else ev.bandit]
	var loser=d.people[ev.bandit if escort else ev.guard]
	var prev=d.owner
	d.last=ev.id
	d.event={}
	winner.cash+=12
	if not detour and not escaped: loser.inj=8+roll(9)
	d.stock=clampi(d.stock+(5 if escort else -1),0,9)
	if not escort: d.black=mini(6,d.black+3)
	invest(win,8 if not detour else 4)
	invest(lose,-5)
	invest(2,5 if escort else -4)
	if not detour: d.owner=win
	var story="药车绕走竹径，平安进镇。" if detour else "%s击败%s，%s" % [winner.name,loser.name,"药车进镇。" if escort else "药材流入黑市。"]
	if not detour and side==win:
		story="你击退%s，%s" % [loser.name,"药车进镇。" if escort else "药材流入黑市。"]
	if escaped: story="你掩护%s过桥，药车平安进镇。" % winner.name
	if negotiated: story="拦路人让开官道，药车平安进镇。"
	if prev!=d.owner: note("%s夺下渡口，药材行情也变了。" % GROUPS[d.owner])
	note(story+"镇上药价%d文。" % town_price())
	var reward=""
	if side>=0:
		if side==win:
			var cash=(26 if detour else (55 if escort else 72))+maxi(0,d.rep[side])
			d.silver+=cash
			d.rep[side]+=3
			d.rep[1-side]-=1
			d.rep[2]+=2 if escort else -3
			winner.bond+=4
			if not detour: loser.bond-=3
			reward="所得 %d 文，%s记下了这份人情。" % [cash,winner.name]
			d.wins+=1
		else:
			d.rep[side]-=1
			reward="你未能得手，事情已成定局。"
		note(reward)
	d.next=d.tick+(10 if escort else 7)
	schedule(false)
	d.mark=story
	return story+reward

func town_price() -> int:
	return maxi(12,34-d.stock*3+(4 if d.owner==1 else 0))

func advance(count:int):
	d.started=true
	for j in count:
		d.tick+=1
		if d.tick%4==0: d.stock=maxi(0,d.stock-1)
		schedule(true)
		if active() and d.tick>=d.event.until:
			resolve(strength(0)+roll(17)>=strength(1)+roll(17))
		if not active() and d.tick>=d.next and d.stock<=4:
			dispatch()
			schedule(false)
		if d.tick%12==0:
			invest(d.owner,1)
			for f in 3:
				if d.power[f]>55: invest(f,-2)
				elif d.power[f]<42: invest(f,2)
			if d.stock==0: note("青溪镇缺药，药铺催促镖局入谷运药。")
			if not active() and strength(1-d.owner)>strength(d.owner)+12:
				d.owner=1-d.owner
				note("%s趁对方兵力空虚，占领青溪渡。" % GROUPS[d.owner])

func pick_item(key:String) -> String:
	if not d.has("found"): d.found={}
	if key.begins_with("plant"):
		if d.found.get(key,0)>=day(): return ""
		d.found[key]=day()
		d.potions+=1
		d.herbs=mini(12,d.herbs+1)
		return "采得药草，制成一份金疮药。"
	if key in ["cache","treasure"] and not d.found.has(key):
		d.found[key]=day()
		if key=="cache":
			d.silver+=35
			return "行囊里有三十五文钱。"
		return "找到流云剑残页，"+train(false,4)
	return ""

func train(inner:bool, points:int) -> String:
	var k="inner" if inner else "sword"
	var x="focus" if inner else "xp"
	if d[k]>=8: return "此功已臻化境"
	d[x]+=points
	var art="内功" if inner else "流云剑"
	var threshold=3+d[k]
	if d[x]>=threshold:
		d[x]-=threshold
		d[k]+=1
		var msg="%s精进至第%d重" % [art,d[k]]
		note(msg)
		return msg
	return "%s修为  %d / %d" % [art,d[x],threshold]

func save_to(path:String) -> bool:
	var f=FileAccess.open(path+".tmp",FileAccess.WRITE)
	if f==null: return false
	f.store_var(d)
	f.flush()
	var ok=f.get_error()==OK
	f.close()
	if not ok: return false
	var dir=DirAccess.open("user://")
	if FileAccess.file_exists(path) and dir.rename(path,path+".bak")!=OK: return false
	return dir.rename(path+".tmp",path)==OK

func restore(path:String) -> bool:
	for key in [path,path+".bak"]:
		if not FileAccess.file_exists(key): continue
		var f=FileAccess.open(key,FileAccess.READ)
		if not f: continue
		var data=f.get_var(false)
		if data is Dictionary and data.get("ver")==SAVE_VERSION and data.has_all(d.keys()) and data.people.size()==12 and data.place in range(5):
			d=data
			return true
	return false
