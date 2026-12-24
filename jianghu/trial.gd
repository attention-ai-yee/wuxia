extends RefCounted
## Runs only with --river-test <output>. Never touches either player slot.
const World=preload("res://world.gd")

static func shot(g,id:String):
	g.fade=0.0
	g.render_tick(0.016)
	await g.get_tree().process_frame
	await RenderingServer.frame_post_draw
	var img=g.get_viewport().get_texture().get_image()
	var args=OS.get_cmdline_user_args()
	var dest=args[args.find("--river-test")+1]
	var ok=img.save_png(dest+"/"+id+".png")
	if ok!=OK: push_error("Capture failed "+id)
	print("Frame ",id)

static func press(g,code):
	var event=InputEventKey.new()
	event.keycode=code
	event.pressed=true
	g._input(event)

static func step(g,dir=Vector2.ZERO):
	g.update_play(1./60.,dir)
	g.render_tick(1./60.)


static func click(g,at,button=MOUSE_BUTTON_LEFT):
	var e=InputEventMouseButton.new()
	e.pressed=true
	e.button_index=button
	e.position=at
	g._input(e)

static func follow(g):
	var before=g.c.hero.p
	for i in 2150:
		if g.nav.path.size()==0 or g.screen!="": break
		step(g)
		if g.c.hero.p.distance_to(before)>8. or not g.nav.area.passable(g.c.hero.p) or g.c.hero.pose!="idle":
			print("bad step ",before," ",g.c.hero.p)
			return false
		before=g.c.hero.p
	return g.nav.path.is_empty()

static func review(g):
	var pts=[g.nav.area.START,Vector2(3150,2620),Vector2(4080,3020),Vector2(4680,2950),Vector2(1600,2430),Vector2(3020,1210),Vector2(6460,3580),Vector2(6730,1450),Vector2(492,643),Vector2(7770,4500),Vector2(2040,3050)]
	var names=["quay","stairs","east","bridge","town","grove","valley","fort","west","eastend","dock"]
	for i in pts.size():
		g.c.hero.p=g.nav.area.nearest(pts[i])
		g.w.d.place=g.nav.area.zone(g.c.hero.p)
		g.land.center_at(g.c.hero.p)
		for j in 7: g.render_tick(.05)
		await shot(g,names[i])
	g.open("map")
	for j in 12: g.render_tick(.05)
	await shot(g,"region")
	g.silence()
	g.get_tree().quit()


static func run(g):
	if OS.get_cmdline_user_args().has("--review"):
		await review(g)
		return
	var tree=g.get_tree()
	await tree.process_frame
	await shot(g,"opening")
	var start=g.w.d.duplicate(true)
	var c=g.c
	var ok=not g.land.macro and not g.nav.can_reach("caravan") and quiet(g)
	var origin=c.hero.p
	for key in [KEY_Q,KEY_L,KEY_1,KEY_F,KEY_SPACE,KEY_E]:
		press(g,key)
		step(g)
		ok=ok and g.screen=="" and not c.foe and c.hero.pose=="idle" and origin==c.hero.p
	for i in 40: step(g,Vector2.LEFT)
	print("WASD on map: ",origin," -> ",c.hero.p)
	ok=ok and origin.distance_to(c.hero.p)>135 and not g.land.macro
	g.toast_left=0.
	click(g,g.land.to_screen(c.hero.p+Vector2(-117,32)))
	var step_ok=follow(g)
	ok=ok and step_ok and c.hero.p.x<origin.x-235
	for i in 40: step(g)
	await shot(g,"near")
	var here=c.hero.p
	click(g,g.land.marker("inn"))
	ok=ok and c.hero.p==here and g.screen=="" and g.nav.path.size()>0
	if not follow(g): ok=false
	print("Inn: ",g.service," screen ",g.screen," near=",g.nav.can_reach("inn"))
	ok=ok and g.screen=="service" and g.service=="inn"
	await shot(g,"inn")
	g.open("")
	press(g,KEY_M)
	for i in 40: step(g)
	await shot(g,"map")
	var pre_click=c.hero.p
	click(g,g.land.to_screen(g.nav.area.CART-Vector2(0,46)))
	var step1=follow(g)
	if c.hero.p!=pre_click or not step1: ok=false
	print("Event: ",g.screen," pos ",c.hero.p)
	ok=ok and g.screen=="event"
	var home=c.hero.p
	await shot(g,"event")
	if g.screen!="event":
		g.get_tree().quit(3)
		return
	press(g,KEY_1)
	await shot(g,"turn")
	ok=ok and not c.foe.is_empty() and c.phase=="pick"
	var saved=[c.hero.hp,c.foe.hp,c.round_no,g.w.d.tick,g.w.d.elapsed,c.hero.qi]
	for i in 5400: g.update_play(1./60.,Vector2.RIGHT)
	ok=ok and saved==[c.hero.hp,c.foe.hp,c.round_no,g.w.d.tick,g.w.d.elapsed,c.hero.qi]
	print("Walk, approach & turn freeze ",ok)
	press(g,KEY_TAB)
	ok=ok and c.target==2
	press(g,KEY_TAB)
	ok=ok and c.target==1
	press(g,KEY_4)
	ok=ok and c.phase=="pick" and c.hero.focus==0
	g.stage.fx.clear()
	var captured={}
	for k in [2,0,1,3]:
		if not c.foe: break
		press(g,KEY_1+k)
		var actual=c.action
		press(g,KEY_1+(k+1)%6)
		if c.action!=actual or actual!=k: ok=false
		for i in 460:
			if not c.foe or c.phase=="pick": break
			step(g)
			if not c.foe: break
			var label=""
			if c.animation.get("k","")=="cut" and c.current()==0 and c.hero.hit and c.hero.t>.19:
				if k==2: label="sweep"
				if k==1 and c.animation.index==1: label="combo"
				if k==3 and c.hero.t>.255: label="finisher"
			if label and not captured.has(label):
				await shot(g,label)
				captured[label]=true
		print("round ",c.round_no," skill ",k," hp ",c.hero.hp," qi ",c.hero.qi)
		if c.foe and c.round_no==3:
			await shot(g,"mark")
			press(g,KEY_J)
			await shot(g,"book")
			press(g,KEY_ESCAPE)
			ok=ok and g.screen==""
	ok=ok and g.w.d.last==1 and g.w.d.wins==1 and g.screen=="result"
	await shot(g,"result")
	g.choose("battle_log")
	await shot(g,"review")
	g.choose("resume_log")
	press(g,KEY_E)
	g.toast_left=0
	for panel in ["local","skills","history","people","pause","new"]:
		g.open(panel)
		await shot(g,panel)
	g.open("")
	g.choose("skills")
	g.choose("style")
	ok=ok and g.w.style()==1 and c.hero.speed==18
	await shot(g,"switch")
	g.choose("style")
	g.open("")
	print("world return ",home," -> ",c.hero.p)
	ok=ok and c.hero.p.distance_to(home)<3
	for target in [0,2,3,4,1]:
		g.choose("go"+str(target))
		var walked=follow(g)
		for i in 20: step(g)
		print("arrive ",target," ",c.hero.p," ok=",walked)
		ok=ok and walked and g.w.d.place==target and c.hero.p.distance_to(g.nav.area.HUBS[target])<2.
		if g.land.macro: press(g,KEY_M)
		for i in 40: step(g)
		await shot(g,g.BG[target])
	g.choose("walk:plant1")
	var old_stock=g.w.d.potions
	var reached=follow(g)
	ok=ok and reached and g.w.d.potions==old_stock+1
	print("pickup ",reached," stock ",g.w.d.potions)
	for action in ["inner","rest","sword","day","week"]:
		g.choose(action)
	for variant in ["raid","failure","retreat","detour","wait","settle","time","duel","hold","heal","takeover"]:
		g.w.d=start.duplicate(true)
		g.enter()
		g.open("")
		g.toast_left=0
		if variant=="duel":
			g.w.resolve(true)
			g.enter()
			g.navigate("talk:0")
			if not follow(g) or g.screen!="talk": ok=false
			await shot(g,"talk")
			g.choose("duel")
		elif variant=="time":
			g.w.d.started=true
			g.speed=3
			for i in 3620: g.update_play(1./60.,Vector2.ZERO)
			g.speed=1
		else:
			g.navigate("caravan")
			if not follow(g) or g.screen!="event": ok=false
			match variant:
				"detour":
					g.choose("detour")
					if not follow(g): ok=false
				"wait","settle": g.choose(variant)
				_: g.begin(1 if variant=="raid" else 0)
		if c.foe:
			if variant=="retreat":
				g.choose("pause")
				g.choose("retreat")
			if variant=="failure": c.hero.hp=1
			if variant=="heal":
				c.hero.hp=42
				c.hero.qi=0
				c.command(1)
				ok=ok and c.phase=="pick"
				c.command(5)
			if variant=="hold": c.hero.hp=120
			else: press(g,KEY_T)
			var taken=false
			if variant=="raid": await shot(g,"raid")
			if variant=="duel": await shot(g,"duel")
			for i in 4600:
				if g.screen=="result" or not c.foe: break
				if variant=="hold" and c.phase=="pick":
					if c.hero.hp<=75 and c.d.potions>0: c.command(5)
					elif c.hero.wait==0 and c.hero.hp<120: c.command(4)
					else: c.command(0)
				if variant=="takeover" and c.round_no==2 and c.auto_play and not taken:
					press(g,KEY_T)
					for z in 220: step(g)
					ok=ok and c.round_no==2 and c.phase=="pick" and not c.auto_play
					await shot(g,"takeover")
					c.command(1)
					press(g,KEY_T)
					press(g,KEY_V)
					taken=true
				step(g)
			if variant=="takeover": ok=ok and taken and g.w.d.potions==3
		var d=g.w.d
		print(variant," state ",g.screen," | ",d.place," hp ",d.hp," silver ",d.silver," won ",d.wins," last ",d.last," stock ",d.stock)
		ok=ok and d.last==1 and c.foe.is_empty() and d.hp>0
		if variant=="raid": ok=ok and d.owner==1 and d.wins==1 and d.silver==272
		if variant=="failure": ok=ok and d.place==3 and d.silver==182
		if variant=="hold": ok=ok and d.wins==1 and g.battle_detail.contains("六回合")
		if variant=="duel": ok=ok and d.duels==1
		if variant=="heal": ok=ok and d.potions==2
	ok=ok and quiet(g)
	print("No active game audio: ",quiet(g))
	print("RIVER TEST ", "PASS" if ok else "FAIL")
	g.silence()
	await tree.create_timer(.24).timeout
	tree.quit(0 if ok else 2)

static func quiet(g):
	if not g.muted or not AudioServer.is_bus_mute(0) or g.ambient.playing or g.music.playing: return false
	for p in g.players:
		if p.playing: return false
	return true

static func movie(g):
	await review(g)
