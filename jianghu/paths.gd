extends RefCounted
## Walk commands have a position, never a combat action. Interactions begin
## only at the end of a path and only if the target remains in reach.
const Province=preload("res://province.gd")
const SPEED=227.
const NEAR=122.
const CART_STOP=Vector2(3820,2890)
const WATCH=[Vector2(3760,2848),Vector2(4090,2930)]
const FEET=[
	[Vector2(1260,2360),Vector2(1850,2380),Vector2(1930,2920),Vector2(1730,2140),Vector2(987,2310),Vector2(1180,3070)],
	[WATCH[0],WATCH[1],Vector2(2860,2880),Vector2(3610,2390),Vector2(2260,3010),Vector2(4220,3020)],
	[Vector2(3110,1200),Vector2(2860,1210),Vector2(2200,1500),Vector2(3840,1440),Vector2(3360,1020),Vector2(2820,1600)],
	[Vector2(6280,3570),Vector2(6510,3690),Vector2(7070,3660),Vector2(6750,3420),Vector2(5970,3870),Vector2(5520,3040)],
	[Vector2(6490,1370),Vector2(6890,1420),Vector2(6940,1700),Vector2(7170,1610),Vector2(6150,1490),Vector2(6670,1820)]]
var g
var area=Province.new()
var path=PackedVector2Array()
var pending=""
var destination=Vector2.ZERO
var goal_name=""
var facing_up=false
var direction=Vector2.RIGHT
var cursor=0
var sprint=false
var label=""
var recent=0.
var check_at=0.
var distance=0.
var stride_distance=0.
var stopped=1.
var go_fast=false

func cancel():
	path.clear()
	pending=""
	goal_name=""
	cursor=0
	if g.c.hero:
		g.c.hero.v=Vector2.ZERO
		g.c.hero.step=0.

func initialise(world):
	if world.d.get("terrain",0)!=2:
		world.d.pos=area.START if not world.d.started or world.d.place==1 else area.HUBS[world.d.place]
		world.d.terrain=2
		if not world.d.has("found"): world.d.found={}
	area.set_cart(world.active())
	world.d.pos=area.nearest(world.d.pos)
	world.d.place=area.zone(world.d.pos)

func arrange(snap:bool):
	var w=g.w
	area.set_cart(w.active())
	var old={}
	for a in g.actors: old[a.n]=a
	var queue=[0,0,0,0,0]
	if w.active(): queue[1]=2
	g.actors=[]
	for p in w.d.people:
		var loc=p.place
		var job="talk:"+str(p.id)
		var position
		if w.active() and p.id in [w.d.event.guard,w.d.event.bandit]:
			job="caravan"
			position=WATCH[0 if p.id==w.d.event.guard else 1]
		else:
			var idx=queue[loc]
			queue[loc]+=1
			position=FEET[loc][idx%6]+Vector2(0,110*int(idx/6))
		var home=area.nearest(position)
		var a={"n":p.id,"p":home,"home":home,"side":-1 if p.id%2 else 1,"walk":0.0,"moving":false,"key":job,
			"route":PackedVector2Array(),"timer":2.1+fmod(2.3*p.id,8.),"slot":0}
		if not snap and old.has(p.id) and job!="caravan":
			var prev=old[p.id]
			a.p=area.nearest(prev.p)
			a.side=prev.side
			a.route=area.path(a.p,home)
		if job=="caravan": a.side=1 if p.id==w.d.event.guard else -1
		g.actors.append(a)
	if g.c.hero: g.c.hero.p=area.nearest(g.c.hero.p)

func approach(key:String) -> Vector2:
	if key=="caravan": return CART_STOP if g.w.active() else Vector2.INF
	if key.begins_with("talk:"):
		var n=key.get_slice(":",1).to_int()
		if n>=0 and n<g.actors.size(): return g.actors[n].p
	if area.index.has(key): return area.index[key].p
	return Vector2.INF

func name_for(key:String) -> String:
	if key=="caravan": return "渡口劫镖"
	if key.begins_with("talk:"): return g.w.NAMES[key.get_slice(":",1).to_int()]
	if area.index.has(key): return area.index[key].name
	return ""

func can_reach(key:String) -> bool:
	if key=="": return false
	var p=g.c.hero.p
	if key=="caravan" and g.w.active():
		for pt in [CART_STOP,WATCH[0],WATCH[1]]:
			if pt.distance_to(p)<NEAR and area.clear(p,pt): return true
	var to=approach(key)
	return p.distance_to(to)<=NEAR and area.clear(p,to)

func near() -> String:
	if can_reach("caravan"): return "caravan"
	var dist=NEAR
	var selected=""
	for a in g.actors:
		var r=a.p.distance_to(g.c.hero.p)
		if r<dist and can_reach(a.key):
			dist=r
			selected=a.key
	for s in area.spots:
		if not present(s.key): continue
		var r=s.p.distance_to(g.c.hero.p)
		if r<dist and can_reach(s.key):
			dist=r
			selected=s.key
	return selected

func present(key:String) -> bool:
	if key.begins_with("plant"): return g.w.d.found.get(key,0)<g.w.day()
	if key in ["cache","treasure"]: return not g.w.d.found.has(key)
	return true

func walk_to(world_point:Vector2,key="",name=""):
	var p=g.c.hero.p
	cancel()
	g.w.d.started=true
	pending=key
	goal_name=name if name!="" else name_for(key)
	if key!="":
		world_point=approach(key)
		if not world_point.is_finite():
			cancel()
			g.notice("人已走远")
			return
		if can_reach(key):
			cancel()
			g.use_nearby(key)
			return
	else: world_point=area.bridge_point(world_point)
	destination=area.nearest(world_point)
	if key=="" and destination.distance_to(world_point)>140.:
		g.notice("此处无法落脚，请点道路或桥面",1.7)
		cancel()
		return
	path=area.path(p,destination)
	check_at=0.32
	if path.is_empty():
		cancel()
		g.notice("此路不通",1.6)

func move_npcs(dt:float):
	for a in g.actors:
		if a.key=="caravan": continue
		a.moving=false
		if a.key==pending or a.p.distance_to(g.c.hero.p)<94: continue
		if a.slot>=a.route.size():
			a.timer-=dt
			if a.timer<=0 and not g.w.d.people[a.n].inj:
				var angle=(a.n*4.87+g.time)*1.729
				var point=area.nearest(a.home+Vector2.from_angle(angle)*Vector2(118,67))
				if area.clear(a.p,point): a.route=PackedVector2Array([point])
				else: a.route=area.path(a.p,point)
				a.slot=0
				a.timer=4.+fmod(a.n+g.time,7.)
			continue
		var v=a.route[a.slot]-a.p
		var amount=dt*(111 if a.p.distance_to(a.home)>260 else 59)
		a.moving=true
		if absf(v.x)>.2: a.side=sign(v.x)
		a.walk+=dt*7
		if v.length()<=amount:
			a.p=a.route[a.slot]
			a.slot+=1
		else: a.p+=v.normalized()*amount

func update(dt:float,move:Vector2):
	var hero=g.c.hero
	var w=g.w
	move_npcs(dt)
	recent=maxf(0.,recent-dt)
	if move.length_squared()>.01 and path.size(): cancel()
	var speed=SPEED*(1.68 if sprint else 1.)
	var step=speed*dt
	if hero.p.y>area.ROAD_TOP and hero.p.y<area.ROAD_BOTTOM and area.rise(hero.p.x)>50.: step*=.64
	var pos:Vector2=hero.p
	var next=pos
	if move!=Vector2.ZERO:
		var delta=Vector2(move.x,move.y*1.16)*step
		if area.passable(pos+delta): next=pos+delta
		elif delta.x!=0 and delta.y!=0:
			if area.passable(pos+Vector2(delta.x,0)): next.x+=delta.x
			elif area.passable(pos+Vector2(0,delta.y)): next.y+=delta.y
		else:
			for side in [-1,1]:
				var slide=delta*.63+delta.orthogonal()*.67*side
				if area.passable(pos+slide) and area.passable(pos+slide*4.):
					next+=slide
					break
	elif path.size():
		if pending!="" and can_reach(pending) and pos.distance_to(approach(pending))<83:
			var key=pending
			cancel()
			g.use_nearby(key)
			return
		var dest=path[cursor]
		next=pos.move_toward(dest,step)
		if not area.passable(next):
			walk_to(destination,pending,goal_name)
			return
		if next==dest: cursor+=1
		if cursor>=path.size(): path.clear()
		if pending!="" and path.size()>0:
			check_at-=dt
			if check_at<=0:
				check_at=.4
				if destination.distance_to(approach(pending))>75:
					walk_to(destination,pending,goal_name)
					return
	var delta=next-pos
	if delta.length()>.01:
		w.d.started=true
		direction=delta.normalized()
		distance+=delta.length()
		if absf(direction.x)>.15: hero.face=signf(direction.x)
		if absf(direction.y)>.15: facing_up=direction.y<0
		hero.step+=delta.length()/94.
		stride_distance+=delta.length()
		stopped=0.
	else:
		hero.step=0.
		stopped+=dt
	hero.v=delta/dt
	hero.p=next
	hero.qi=minf(hero.qmax,hero.qi+dt*14.)
	hero.heal=maxf(hero.heal-dt,0.)
	var zone=area.zone(next)
	if zone!=w.d.place:
		w.d.place=zone
		w.d.visits|=1<<zone
		recent=2.1
		label=w.PLACES[zone]
		g.soundscape()
		g.save()
	if path.is_empty() and pending!="":
		var key=pending
		cancel()
		if can_reach(key): g.use_nearby(key)
	if distance>780:
		distance=0
		g.save()

