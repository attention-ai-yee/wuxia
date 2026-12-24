extends SceneTree
const World=preload("res://world.gd")
const Combat=preload("res://combat.gd")
const Manual=preload("res://manual.gd")
const FIELD=[Vector2(0,0),Vector2(1600,0),Vector2(1600,900),Vector2(0,900)]

func battle(w,side,serial=0):
	var c=Combat.new()
	w.d.seed+=serial
	w.d.hp=w.hp_max()
	w.d.qi=w.qi_max()
	c.setup(w)
	c.start(w.escort_party(side) if side<2 else [w.d.people[serial%8]],side)
	return c

func drive(c,steps,log_events=false):
	var cursor=0
	for j in 4500:
		if c.result!="": break
		if c.phase=="pick" and not c.auto_play:
			if cursor>=steps.size():
				c.toggle_auto()
			else:
				var k=steps[cursor]
				if log_events: print(c.round_no," ",c.ARTS[k]," ",c.detail(k)," hero ",c.hero.hp," enemies ",c.units.slice(1).map(func(u):return u.hp))
				if c.unavailable(k)!="": return false
				c.command(k)
				cursor+=1
		c.tick(.0333333)
		if c.hero.hp<0 or c.hero.qi<0 or c.hero.focus>3 or c.hero.focus<0: return false
	if log_events: print(c.notes," end=",c.result," hp=",c.hero.hp)
	return c.result!="" and c.d.potions==3

func _init():
	var w=World.new()
	var c=battle(w,0)
	print("First round: ",c.order.map(func(i):return c.units[i].name)," count ",c.units.size())
	assert(c.units.size()==3)
	assert(c.phase=="pick")
	assert(drive(c,[2,0,1,3],true))
	var missed=false
	var parried=false
	var crit=false
	var rand=RandomNumberGenerator.new()
	rand.seed=854
	for i in 100:
		var hit=Manual.resolve(100,c.units[1],c.hero,rand)
		if hit.how=="dodge": missed=true
		if hit.how=="crit": crit=true
		if hit.how=="parry": parried=true
	assert(missed and parried and crit)
	for branch in 3:
		for level in [1,4]:
			var wins=0
			var escaped=0
			var n=0
			for i in 64:
				w=World.new()
				w.d.sword=level
				w.d.inner=level
				if i%2==1: w.change_style()
				c=battle(w,branch,i)
				assert(drive(c,[]))
				for j in range(1,c.order.size()): assert(c.units[c.order[j-1]].speed>=c.units[c.order[j]].speed)
				wins+=int(c.result=="win")
				escaped+=int(c.result=="escaped")
				n+=c.round_no
			print("Side ",branch," level ",level,": won ",wins," held ",escaped," of 64. Mean rounds ",n/64.)
	print("PASS manual")
	quit()
