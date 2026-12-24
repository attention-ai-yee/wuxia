extends RefCounted

signal sound(name:String)
signal effect(kind:String,at:Vector2,dir:Vector2,label:String)
const FLAT=Vector2(1,0.67)
const IDLE="idle"
var hero:Dictionary
var foe:Dictionary={}
const Manual=preload("res://manual.gd")
const ARTS=Manual.NAMES
const HOLD=6
var opponent=-1
var role=-1
var frozen=0.0
var shake=0.0
var finisher=0.0
var result=""
var round_no=1
var phase=""
var action=-1
var message=""
var steps=[]
var anim=0.0
var animation={}
var d={}
var last_log=""
var progress=0.0
var units=[]
var order=[]
var turn=0
var target=1
var auto_play=false
var fast=false
var think=0.0
var rng=RandomNumberGenerator.new()
var last_amount=0
var recovered_qi=0
var exchanges={}
var notes=[]
var inner=1
var style=0

func actor(at:Vector2, hp:int, qi:int, dir:Vector2, level:int) -> Dictionary:
	return {"p":at,"v":Vector2.ZERO,"dir":dir,"face":signf(dir.x),"hp":hp,"max":hp,"qi":float(qi),"qmax":qi,"lvl":level,
	"pose":IDLE,"time":0.0,"span":0.0,"combo":0,"chain":0.0,"cool":0.0,"hurt":0.0,"i":0.0,"t":0.0,
	"wind":0.0,"hit":false,"charge":false,"riposte":0.0,"step":0.0,"pulse":0.0,"heal":0.0}

func setup(world):
	d=world.d
	hero=actor(d.pos,world.hp_max(),world.qi_max(),Vector2.RIGHT,d.sword)
	hero.hp=d.hp
	hero.qi=d.qi
	foe={}
	units=[]
	order=[]
	steps=[]
	auto_play=false
	phase=""
	progress=0.
	inner=d.inner
	style=world.style()
	hero.merge(world.attributes(),true)
	shake=0
	frozen=0
	role=-1
	result=""



func fighter(raw,id,name,home,speed):
	raw.merge({"id":id,"name":name,"home":home,"speed":speed,"p":home,"pose":IDLE,
		"face":1 if id==-1 else -1,"v":Vector2.ZERO,"hurt":0.0,"dir":Vector2.RIGHT if id==-1 else Vector2.LEFT,
		"mark":false,"focus":0,"wait":0,"t":0.0,"hit":false,"assist":false,"charge":false,
		"faction":-1,"dropped":false,"fade":1.0},true)
	return raw

func start(party:Array,side:int):
	opponent=party[0].id
	role=side
	round_no=1
	target=1
	result=""
	last_log=""
	message=""
	progress=0.
	action=-1
	notes.clear()
	steps.clear()
	auto_play=false
	rng.seed=(d.seed*13+d.tick*137+opponent+side*17)%2147483647
	units=[fighter(hero,-1,"沈行舟",Vector2(478,640),hero.speed)]
	if style==1: hero.focus=1
	for i in party.size():
		var p=party[i]
		var speed=8+int(p.skill*.4)+p.id%2
		var mastery=maxi(p.skill-11,0)
		if side==2: mastery*=2
		var health=58+3*p.skill if i==0 else 22+3*p.skill
		health+=mastery*(14 if not i else 4)
		speed+=int(mastery/2.0)
		if party.size()==1: health+=25 if side<2 else 10
		var pos=Vector2(1010,576) if party.size()==1 else [Vector2(920,508),Vector2(1140,636)][i]
		var enemy=fighter(actor(pos,health,60,Vector2.LEFT,p.skill),p.id,p.name,pos,speed)
		enemy.merge({"mastery":mastery,"dodge":mini(16,2+int(p.skill*.26)+mastery),"parry":mini(26,4+int(p.skill*.35)+mastery),"crit":mini(24,3+int(p.skill*.4)+mastery),
			"faction":p.f,"assist":i>0},true)
		units.append(enemy)
	foe=units[1]
	sound.emit("draw")
	new_round()

func alive():
	var live=[]
	for i in range(1,units.size()):
		if units[i].hp>0: live.append(i)
	return live

func cycle():
	var enemies=alive()
	if enemies.is_empty(): return
	select_target(enemies[(enemies.find(target)+1)%enemies.size()])

func select_target(index:int):
	if phase!="pick" or index<=0 or index>=units.size() or units[index].hp<=0: return
	target=index
	foe=units[target]
	auto_play=false
	sound.emit("ui")

func new_round():
	order=[0]
	order.append_array(alive())
	order.sort_custom(func(i,j): return units[i].speed>units[j].speed if units[i].speed!=units[j].speed else i<j)
	turn=0
	set_turn()

func current() -> int:
	return order[turn]

func set_turn():
	var enemies=alive()
	if not enemies.has(target): target=enemies[0]
	foe=units[target]
	action=-1
	animation={}
	if current()==0:
		phase="pick"
		if round_no>1:
			var hp=mini(hero.breath,hero.max-hero.hp)
			hero.hp+=hp
			hero.qi=mini(hero.qmax,hero.qi+hero.regen)
			if hp>0: effect.emit("heal",hero.p,hero.dir,"+"+str(hp))
		think=.46
		message="沈行舟"
	else:
		phase="ready"
		think=.25 if turn!=0 or round_no!=1 else .66
		message=units[current()].name+"出手"

func toggle_auto():
	if not foe or result!="": return
	auto_play=not auto_play
	think=.38
	sound.emit("ui")

func unavailable(k:int):
	return Manual.legal(k,hero,d.potions)

func detail(k:int):
	var reason=unavailable(k)
	if reason!="": return reason
	return Manual.hint(k,inner if k==4 else hero.lvl)

func add(kind:String,sec:float,params:Dictionary={}):
	var step={"k":kind,"span":sec}
	step.merge(params,true)
	steps.append(step)

func command(k:int,automatic=false):
	if phase!="pick" or foe.is_empty() or result!="": return
	if not automatic: auto_play=false
	var reason=unavailable(k)
	if reason!="":
		effect.emit("warn",hero.p,hero.dir,reason)
		return
	action=k
	begin_action(ARTS[k])
	hero.qi-=Manual.COST[k]
	hero.wait=maxi(0,hero.wait-1)
	if k<4:
		var power=Manual.power(k,hero.lvl)
		hero.focus=0 if k==3 else mini(3,hero.focus+1)
		if k==0: hero.qi=mini(hero.qmax,hero.qi+20)
		if k==1 and foe.mark: power=roundi(power*1.5)
		if k==3: add("focus",.36)
		plan_attack(alive() if k==2 else [target],power,(3 if k==1 else 1),k==3)
	else:
		if k==5: d.potions-=1
		else:
			recovered_qi=mini(45,hero.qmax-hero.qi)
			hero.qi+=recovered_qi
			hero.wait=2
		add("heal",.68,{"hp":mini(Manual.power(k,inner),hero.max-hero.hp)})
	add("finish",.20)
	next_step()

func begin_action(title):
	phase="play"
	steps.clear()
	message=title
	last_amount=0
	recovered_qi=0
	exchanges={}

func enemy_action():
	var a=units[current()]
	var plan=Manual.choose_enemy(a,rng)
	begin_action(plan.name)
	plan_attack([0],plan.power,plan.hits,plan.heavy)
	add("finish",.18)
	next_step()

func plan_attack(targets:Array,total:int,hits:int,heavy:bool):
	var a=units[current()]
	var destination=units[targets[0]].home
	if targets.size()>1: destination=Vector2(988,547)
	var landing=destination-Vector2(a.face*179,-19)
	if targets.size()>1: landing=Vector2(781,591)
	var impacts=[]
	for idx in targets:
		var target_unit=units[idx]
		var hit=Manual.resolve(total,a,target_unit,rng,action==3)
		hit.id=idx
		impacts.append(hit)
	add("advance",.235,{"to":landing})
	for i in hits:
		add("cut",(.27 if hits>1 else (.46 if heavy else .34)),{"hits":impacts,"index":i,"count":hits,"heavy":heavy})
	add("return",.22,{"to":a.home})

func next_step():
	animation=steps.pop_front()
	var a=units[current()]
	anim=0.
	a.t=0.
	a.time=animation.span
	a.span=animation.span
	a.hit=false
	animation.origin=a.p
	match animation.k:
		"focus":
			effect.emit("aura",a.p,a.dir,"")
			sound.emit("reversal")
		"advance","return":
			var forward=animation.k=="advance"
			a.pose=IDLE if forward else "dash"
			a.v=(animation.to-a.p)/animation.span
			sound.emit("dash" if forward else "step")
		"cut":
			a.v=Vector2.ZERO
			a.pose="attack"
			a.charge=animation.heavy
			a.wind=a.span*(.53 if a.charge else .39)
			a.combo=animation.index+1
			for hit in animation.hits:
				if hit.how=="dodge" and animation.index==0:
					var b=units[hit.id]
					b.pose="dash"
					sound.emit("dash")
					if hit.id==0: effect.emit("echo",b.p,b.dir,"")
		"heal":
			a.pose="guard"
			a.hp+=animation.hp
			last_amount=animation.hp
			sound.emit("heal")
			effect.emit("heal",a.p,a.dir,"+"+str(animation.hp))
		"finish":
			for actor_data in units:
				actor_data.p=actor_data.home
				actor_data.v=Vector2.ZERO
				if actor_data.hp>0: actor_data.pose=IDLE
			record_move()

func record_move():
	var a=units[current()]
	var summary=[]
	for idx in exchanges:
		var item=exchanges[idx]
		var who=units[idx].name
		match item.how:
			"parry": summary.append(who+"招架，伤 %d" % item.n)
			"dodge": summary.append(who+"闪避")
			"crit": summary.append("会心，"+who+"受伤 %d" % item.n)
			_: summary.append(who+"受伤 %d" % item.n)
	if action==4: summary.append("气血 +%d，真气 +%d" % [last_amount,recovered_qi])
	if action==5: summary.append("气血 +%d" % last_amount)
	last_log="，".join(summary)
	notes.push_front("第 %d 回合    %s使出%s    %s" % [round_no,a.name,message,last_log])
	notes.resize(mini(notes.size(),20))

func strike():
	var a=units[current()]
	a.hit=true
	var sound_id="heavycut" if a.charge else ("backcut" if a.combo==2 else "slash")
	sound.emit(sound_id)
	var kind="strong" if a.charge else ("reverse" if a.combo==2 else "arc")
	if action==2: kind="snow"
	if action==3: kind="finisher"
	effect.emit(kind,a.p,a.dir,"")
	for hit in animation.hits:
		var b=units[hit.id]
		if b.hp<=0: continue
		if not exchanges.has(hit.id): exchanges[hit.id]={"n":0,"how":hit.how}
		if hit.how=="dodge":
			if animation.index==0: effect.emit("warn",b.p,b.dir,"闪避")
			continue
		var n=int(hit.damage/animation.count)
		if animation.index==animation.count-1: n+=hit.damage%animation.count
		n=mini(b.hp,n)
		b.hp-=n
		last_amount+=n
		var text=""
		exchanges[hit.id].n+=n
		b.pose="stun"
		if hit.how=="parry":
			b.pose="guard"
			sound.emit("deflect")
			text="架  "
		elif hit.how=="crit":
			text="会心  "
		if action==0: b.mark=true
		if action==1 and b.mark:
			b.mark=false
			text="破绽  "
		b.hurt=.14
		if hit.how!="parry": sound.emit("strike" if current()==0 else "wound")
		effect.emit("parry" if hit.how=="parry" else ("hit" if current()==0 else "injury"),b.p,a.dir,text+str(n))
		frozen=.076 if a.charge else .032
		shake=5.5 if a.charge else 2.2
		if b.hp==0:
			b.pose="down"
			b.t=0
	if hero.hp<=0 or alive().is_empty():
		record_move()
		result="loss" if hero.hp<=0 else "win"
		finisher=.69
		auto_play=false
		phase="done"

func end_turn():
	turn+=1
	while turn<order.size() and units[current()].hp<=0: turn+=1
	if turn<order.size():
		set_turn()
		return
	if role==0 and round_no>=HOLD:
		turn=order.size()-1
		result="escaped"
		phase="done"
		auto_play=false
		finisher=.38
		return
	round_no+=1
	new_round()

func turn_tick(dt):
	var target_progress=float(round_no-1)/HOLD if result!="escaped" else 1.
	progress=move_toward(progress,minf(target_progress,1.),dt*.36)
	for unit in units:
		unit.hurt=maxf(0.,unit.hurt-dt)
		unit.t+=dt
		unit.time=maxf(0.,unit.time-dt)
		if unit.hp<=0: unit.fade=clampf(1.-(unit.t-.26)*3.,0.,1.)
	if result!="":
		finisher-=dt
		return
	if phase=="pick":
		if auto_play:
			think-=dt
			if think<=0:
				var choice=Manual.auto_choice(units)
				target=choice[1]
				foe=units[target]
				command(choice[0],true)
		return
	if phase=="ready":
		think-=dt
		if think<=0: enemy_action()
		return
	var a=units[current()]
	anim+=dt
	var f=minf(1.,anim/animation.span)
	match animation.k:
		"advance","return":
			a.p=animation.origin.lerp(animation.to,smoothstep(0.,1.,f))
			a.step+=dt*5.3
		"cut":
			for hit in animation.hits:
				if hit.how=="dodge":
					var b=units[hit.id]
					b.p=b.home-Vector2(b.face*79,15)*sin(PI*f)
			if anim>=a.wind and not a.hit: strike()
	if f>=1. and result=="":
		a.v=Vector2.ZERO
		if animation.k=="return":
			for unit in units:
				if unit.hp>0: unit.pose=IDLE
		if steps.size(): next_step()
		else: end_turn()

func tick(dt:float):
	if foe.is_empty(): return
	if fast: dt*=1.9
	shake=move_toward(shake,0.,dt*40.)
	if frozen>0:
		frozen-=dt
		return
	turn_tick(dt)
