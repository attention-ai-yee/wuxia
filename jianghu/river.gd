extends Node2D

const Paths=preload("res://paths.gd")
const Country=preload("res://country.gd")
const World=preload("res://world.gd")
const Combat=preload("res://combat.gd")
const Stage=preload("res://stage.gd")
const Book=preload("res://book.gd")
const BG=["town","ferry","grove","valley","fort"]
const SLOT="user://journey.dat"
const MANUAL="user://bookmark.dat"
const STEP=36.0
const CENTER=Vector2(800,590)
var w=World.new()
var c=Combat.new()
var nav=Paths.new()
var land=Country.new()
var service=""
var duty=-1
var detour_id=0
var fee_pass=-1
var stage
var book
var backdrop=Sprite2D.new()
var sun=ShaderMaterial.new()
var music=AudioStreamPlayer.new()
var ambient=AudioStreamPlayer.new()
var sounds={}
var players=[]
var next_audio=0
var tune=""
var screen=""
var talk_id=-1
var text=""
var time=0.0
var toast=""
var toast_left=0.0
var actors=[]
var cart=Vector2(767,380)
var test_mode=false
var muted=true
var speed=1
var save_error=false
var warm=false
var step_snd=0.0
var ambient_tick=6.0
var applied=-1
var pages=0
var battle_message=""
var battle_detail=""
var battle_stats=""
var battle_log=[]
var fade=0.0

func _ready():
	AudioServer.set_bus_mute(0,true)
	test_mode=OS.get_cmdline_user_args().has("--river-test")
	sun.shader=preload("res://light.gdshader")
	backdrop.material=sun
	backdrop.centered=false
	add_child(backdrop)
	nav.g=self
	land.init(self)
	add_child(land)
	stage=Stage.new()
	stage.g=self
	add_child(stage)
	book=Book.new()
	book.g=self
	add_child(book)
	add_child(music)
	add_child(ambient)
	for i in 10:
		var player=AudioStreamPlayer.new()
		add_child(player)
		players.append(player)
	c.effect.connect(stage.add_fx)
	c.sound.connect(sfx)
	var continued=not test_mode and w.restore(SLOT)
	if continued and not w.d.started: w.schedule(false)
	enter(false)
	if continued and w.d.started:
		notice("续游青溪   ·   Esc 可另起新局")
	else:
		w.d.visits=2
		save()
	if test_mode: call_deferred("qa")
	warm=true

func _notification(what):
	if what==NOTIFICATION_APPLICATION_FOCUS_OUT and warm and not test_mode:
		if screen=="" and w.d.started: open("pause")
	if what==NOTIFICATION_WM_CLOSE_REQUEST and warm:
		save()
		silence()

func silence():
	music.stop()
	ambient.stop()
	for p in players: p.stop()

func loop_audio(player,id:String,volume:float):
	var stream=load("res://audio/"+id+".ogg")
	stream.loop=true
	player.stream=stream
	player.volume_db=volume
	player.play()

func soundscape():
	if muted: return
	var track="encounter" if c.foe else ("bamboo" if w.d.place==2 else "valley")
	if track!=tune:
		tune=track
		loop_audio(music,track,-10 if c.foe else -13)
	if not ambient.playing: loop_audio(ambient,"brook",-22)
	ambient.volume_db=-20 if w.d.place in [1,3] else -35

func sfx(id:String):
	if muted: return
	if not sounds.has(id): sounds[id]=load("res://audio/"+id+".wav")
	var p=players[next_audio]
	next_audio=(next_audio+1)%players.size()
	p.stream=sounds[id]
	p.volume_db=-15 if id in ["ui","step","page","bird"] else -6
	p.pitch_scale=randf_range(0.95,1.055)
	p.play()

func sync_stats():
	w.d.hp=c.hero.hp
	w.d.qi=c.hero.qi
	if not c.foe: w.d.pos=c.hero.p

func save(path=SLOT):
	if test_mode or c.foe: return false
	sync_stats()
	save_error=not w.save_to(path)
	if save_error: notice("存档未写入，请检查磁盘空间")
	return not save_error

func notice(msg:String,duration=3.4):
	toast=msg
	toast_left=duration

func field_mode():
	land.visible=true
	stage.visible=false
	backdrop.visible=false

func show_duel():
	land.visible=false
	stage.visible=true
	backdrop.visible=true
	if applied!=w.d.place:
		applied=w.d.place
		var tex=load("res://art/"+BG[applied]+".jpg")
		backdrop.texture=tex
		backdrop.scale=Vector2(1600,900)/tex.get_size()
		sun.set_shader_parameter("place",applied)

func enter(snap=true):
	nav.cancel()
	nav.initialise(w)
	c.setup(w)
	stage.fx.clear()
	nav.arrange(snap)
	land.center_at(w.d.pos)
	field_mode()
	soundscape()

func interact():
	var key=nav.near()
	if key=="": notice("走近人物、店铺或药车再按 E",1.8)
	else: use_nearby(key)

func use_nearby(key:String):
	if c.foe or not nav.can_reach(key) or not nav.present(key): return
	nav.cancel()
	sync_stats()
	service=key
	if key=="caravan":
		if w.local_event(): open("event")
	elif key.begins_with("talk:"):
		talk_id=int(key.substr(5))
		open("talk")
	elif key.begins_with("plant") or key in ["cache","treasure"]:
		var note=w.pick_item(key)
		notice(note)
		sfx("learn" if key=="treasure" else "coins")
		w.note(note)
		save()
	elif key.begins_with("road"):
		notice(nav.area.index[key].desc)
	elif key in ["bamboo","spring"]: open("skills")
	else: open("service")

func navigate(key:String):
	open("")
	nav.walk_to(nav.approach(key),key)

func services() -> Array:
	var menu={
		"inn":[["rest","投宿歇脚","睡三个时辰，恢复气血与真气"],["wait","听听码头的消息","留在店内等候药镖的消息"]],
		"teahouse":[["rest","歇脚疗伤","休息三个时辰，恢复气血"],["day","借宿一晚","留在酒家一日"]],
		"drug":[["buy","买金疮药","镇上余药 %d 份，每份 %d 文" % [w.d.stock,w.town_price()]],["work","帮掌柜整理药架","两个时辰，工钱 28 文"]],
		"market":[["buy","向行商买药","每份 %d 文" % w.town_price()]],
		"stall":[["drink","买一盏热茶","花 5 文，回复 25 气血"]],
		"well":[["drink","汲水解渴","回复真气，消耗一个时辰"]],
		"table":[["drink","买一盏热茶","花 5 文，回复 25 气血"]],
		"cargo":[["work","帮船家卸货","两个时辰，工钱 22 文"]],
		"dock":[["work","扛包上船","两个时辰，工钱 22 文"],["next","等下一趟药镖","留在码头，药镖抵达时再走过去"]],
		"hall":[["work","帮镖局搬货","两个时辰，工钱 28 文"],["seek","找药车","沿官道步行去青溪渡"]],
		"home":[["rest","借宿","村民愿意留你歇息三个时辰"]],
		"shrine":[["sword","参悟院中剑谱","耗时两个时辰，增长流云剑修为"]],
		"clinic":[["buy","向医谷求药","每份 %d 文" % w.price()],["work","帮忙问诊","两个时辰，得工钱与回春谷声望"],["inner","谷中调息","静坐两个时辰，提升内功"]],
		"pharmacy":[["buy","买金疮药","每份 %d 文" % w.price()]],
		"fort":[["work","运送寨粮","两个时辰，工钱 30 文"],["black","找黑市","步行到寨门东侧"]],
		"black":[["buy","黑市买药","余货 %d 份，每份 12 文" % w.d.black]]
	}
	return menu.get(service,[])

func open(tag:String):
	if tag=="map" and not c.foe:
		land.macro=not land.macro if screen=="" else true
		screen=""
		book.hits.clear()
		book.shortcuts.clear()
		sfx("page")
		return
	if not c.foe: sync_stats()
	screen=tag
	if not c.foe: nav.cancel()
	book.hits.clear()
	book.shortcuts.clear()
	toast_left=0.0
	pages=0
	if tag!="": sfx("page")
	book.queue_redraw()

func begin(side:int,who:int=-1):
	if c.foe: return
	sync_stats()
	if side in [0,1]:
		if not w.local_event() or not nav.can_reach("caravan"): return
		who=w.d.event.bandit if side==0 else w.d.event.guard
	if who<0 or w.d.people[who].inj>0: return
	if side==2 and not nav.can_reach("talk:"+str(who)): return
	save()
	w.d.started=true
	stage.fx.clear()
	var group=[w.d.people[who]] if side==2 else w.escort_party(side)
	c.start(group,side)
	show_duel()
	open("")
	soundscape()
	toast_left=0


func settle(outcome:String):
	var side=c.role
	var victory=outcome in ["win","escaped"]
	var old=c.opponent
	var person=w.d.people[old]
	battle_log=c.notes.duplicate()
	battle_stats="历时 %d 回合   ·   剩余气血 %d / %d" % [c.round_no,c.hero.hp,c.hero.max]
	if side!=2 and c.units.size()>2 and c.units[2].hp<=0:
		var second=w.d.people[c.units[2].id]
		second.inj=10
		second.bond-=2
		w.note("%s负伤离开渡口，进谷疗伤。" % second.name)
	var report=""
	var gain=""
	if side==2:
		w.d.hp=maxi(w.d.hp,c.hero.hp)
		w.d.duels+=1
		person.bond+=1 if outcome!="retreat" else 0
		report="你与%s比试，%s。" % [person.name,"你略胜一筹" if victory else "双方收剑罢手"]
		if outcome!="retreat": gain=w.train(false,2 if victory else 1)
		w.note(report)
	else:
		sync_stats()
		var escorted=(side==0)==victory
		if outcome=="escaped":
			report="守过六回合，"
		report+=w.resolve(escorted,side,false,outcome=="escaped")
		if outcome=="loss":
			var debt=mini(18,w.d.silver)
			w.d.silver-=debt
			w.d.hp=int(w.hp_max()*0.52)
			w.d.place=3
			w.d.pos=nav.area.HUBS[3]
			report+=" 谷中养伤，花去%d文。" % debt
		if victory: gain=w.train(false,2)
	w.d.qi=w.qi_max()
	w.advance(3 if outcome=="loss" and side!=2 else 1)
	battle_message=("切磋告捷" if side==2 else ("药镖得保" if side==0 else "截镖得手")) if victory else ("收剑离去" if outcome=="retreat" else "暂落下风")
	battle_detail=report
	text=gain
	enter(true)
	open("result")
	save()
	sfx("good" if victory else "chime")

func pass_time(amount:int,msg:String,rest=false):
	w.advance(amount)
	w.d.elapsed=0.0
	w.d.qi=w.qi_max()
	if rest: w.d.hp=w.hp_max()
	enter(true)
	save()
	open("")
	notice(msg)
	sfx("chime")

func take_medicine():
	if w.d.potions<1: notice("金疮药已尽，可在镇上或谷中补给")
	elif c.hero.hp>=c.hero.max: notice("气血充盈")
	elif c.hero.heal<=0:
		w.d.potions-=1
		c.hero.hp=mini(c.hero.max,c.hero.hp+54)
		c.hero.heal=2.4
		notice("金疮药  ·  恢复气血")
		sfx("heal")
		if not c.foe: save()

func choose(tag:String):
	var d=w.d
	if tag=="" or tag=="back":
		open("result" if screen=="battle_log" and not c.foe else "")
		return
	if tag in ["more","prev"]:
		pages=maxi(0,pages+(1 if tag=="more" else -1))
		return
	if tag=="battle_log":
		open("battle_log")
		return
	if tag=="resume_log":
		open("" if c.foe else "result")
		return
	if tag=="auto":
		c.toggle_auto()
		return
	if tag=="fast":
		c.fast=not c.fast
		return
	if tag.begins_with("target:"):
		c.select_target(int(tag.substr(7)))
		return
	if tag.begins_with("turn:"):
		c.command(int(tag.substr(5)))
		return
	if tag=="pause":
		open("pause")
		return
	if tag=="retreat" and c.foe and c.result!="":
		open("")
		return
	if tag=="retreat" and c.foe and c.result=="":
		settle("retreat")
		return
	if tag=="mute":
		muted=not muted
		AudioServer.set_bus_mute(0,muted)
		if muted:
			silence()
			tune=""
		else: soundscape()
		return
	if tag=="exit":
		silence()
		save()
		get_tree().quit()
		return
	if c.foe: return
	sync_stats()
	d.started=true
	if tag.begins_with("walk:"):
		navigate(tag.substr(5))
		return
	if tag.begins_with("go"):
		var dest=int(tag.substr(2))
		open("")
		nav.walk_to(nav.area.HUBS[dest],"",w.PLACES[dest])
		return
	if tag.begins_with("talk:"):
		navigate(tag)
		return
	match tag:
		"interact": interact()
		"escort": begin(0)
		"raid": begin(1)
		"duel": begin(2,talk_id)
		"detour":
			if not w.local_event() or not nav.can_reach("caravan"): return
			detour_id=d.event.id
			open("")
			nav.walk_to(nav.area.HUBS[2],"","听竹林")
			notice("为镖师探路，走到听竹林的棋桌旁。")
		"wait":
			if w.active(): pass_time(d.event.until-d.tick,"江湖各有胜败   ·   按 J 查看")
			else: pass_time(1,"等候一个时辰")
		"seek":
			if w.active(): navigate("caravan")
			else: choose("go1")
		"black": navigate("black")
		"next":
			var t=d.tick
			while not w.active() and d.tick<t+36: w.advance(1)
			enter()
			open("")
			if w.active(): navigate("caravan")
			else: notice("商路暂歇，请稍后再来")
			save()
		"drink":
			if not nav.can_reach(service): return
			if service!="well":
				if d.silver<5: notice("盘缠不够");return
				d.silver-=5
				d.hp=mini(w.hp_max(),d.hp+25)
			pass_time(1,"稍歇片刻，真气充盈")
		"tea":
			if not nav.can_reach("talk:"+str(talk_id)): return
			if d.silver<8: notice("盘缠不够");return
			d.silver-=8
			var n=d.people[talk_id]
			n.bond+=2
			n.cash+=8
			var msg="一盏热茶，%s与你更亲近了。" % n.name
			if n.bond>=4:
				if n.f==2: d.potions+=1;msg+=" 赠药一份。"
				else: msg+=" "+w.train(false,1)
			pass_time(1,msg)
		"buy":
			if not nav.can_reach(service): return
			if d.silver<w.price(): notice("盘缠不够");return
			if d.place==0 and d.stock<=0: notice("镇上缺药，去回春谷看看");return
			if d.place==4 and d.black<=0: notice("黑市暂时无货");return
			d.silver-=w.price()
			if d.place==0: d.stock-=1
			if d.place==4: d.black-=1
			d.potions+=1
			save()
			notice("购得金疮药一份")
			sfx("coins")
		"rest": pass_time(3,"歇息三个时辰   ·   气血已足",true)
		"day": pass_time(12,"一日已过   ·   按 J 翻看江湖志",true)
		"week": pass_time(84,"七日已过   ·   按 J 翻看江湖志",true)
		"work":
			var earned=[28,22,18,21,30][d.place]
			if d.place==2:
				d.herbs=mini(12,d.herbs+2)
				d.potions+=1
			if d.place==3:
				w.invest(2,2)
				d.rep[2]+=1
			d.silver+=earned
			pass_time(2,"劳作两个时辰   ·   得 %d 文%s" % [earned,"、金疮药一份" if d.place==2 else ""])
		"sword","inner":
			var is_inner=tag=="inner"
			var bonus=d.place==(3 if is_inner else 2)
			var msg=w.train(is_inner,3 if bonus else 2)
			if is_inner: d.hp=mini(w.hp_max(),d.hp+40)
			pass_time(2,msg)
			sfx("learn")
		"settle":
			if not w.local_event() or not nav.can_reach("caravan"): return
			var pc=d.people[d.event.bandit]
			if pc.bond>=4 or d.silver>=40:
				if pc.bond<4: d.silver-=40
				var msg=w.resolve(true,0,true,false,true)
				pass_time(1,msg)
		"style":
			w.change_style()
			enter(false)
			save()
			sfx("learn")
		"speed": speed=3 if speed==1 else 1
		"save":
			if save(MANUAL): open("");notice("手动存档已写入")
		"load":
			if w.restore(MANUAL):
				enter()
				open("")
				save()
				notice("已回到手动存档")
			else: notice("尚未找到手动存档")
		"reset":
			w=World.new()
			w.d.visits=2
			speed=1
			enter()
			save()
			open("")
			land.macro=false
			notice("初入青溪   ·   左键点击路面，也可用 WASD 行走")
		_: open(tag)


func _input(e):
	if not warm: return
	if e is InputEventKey:
		if e.echo: return
		var key=e.keycode
		if not e.pressed: return
		if key==KEY_F11:
			var full=DisplayServer.window_get_mode()==DisplayServer.WINDOW_MODE_FULLSCREEN
			DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED if full else DisplayServer.WINDOW_MODE_FULLSCREEN)
			return
		if key in [KEY_ESCAPE,KEY_J] and screen=="battle_log": choose("resume_log");return
		if key==KEY_ESCAPE:
			open("pause" if screen=="" else "")
			return
		if key==KEY_F5 and not c.foe: choose("save");return
		if key==KEY_F9 and not c.foe: choose("load");return
		if screen!="":
			if key in [KEY_1,KEY_2,KEY_3,KEY_4,KEY_5,KEY_6]:
				var n=key-KEY_1
				if n<book.shortcuts.size(): choose(book.shortcuts[n])
			elif key==KEY_ENTER or key==KEY_E:
				if screen=="event": choose("escort")
				elif screen in ["result","pause","talk","local"]: open("")
			elif key in [KEY_M,KEY_J,KEY_C,KEY_TAB]:
				if not c.foe:
					var panel={KEY_M:"map",KEY_J:"history",KEY_C:"skills",KEY_TAB:"local"}[key]
					open("" if screen==panel else panel)
			return
		if c.foe:
			if key==KEY_T: c.toggle_auto()
			elif key==KEY_TAB: c.cycle()
			elif key==KEY_V: c.fast=not c.fast
			elif key==KEY_J: open("battle_log")
			elif key>=KEY_1 and key<=KEY_6: c.command(key-KEY_1)
			elif key in [KEY_F,KEY_Q,KEY_E,KEY_SPACE,KEY_C,KEY_R]:
				c.command([KEY_F,KEY_Q,KEY_E,KEY_SPACE,KEY_C,KEY_R].find(key))
			return
		w.d.started=true
		match key:
			KEY_E:
				if not c.foe: interact()
			KEY_SPACE: interact()
			KEY_R: take_medicine()
			KEY_M,KEY_J,KEY_C,KEY_TAB: open({KEY_M:"map",KEY_J:"history",KEY_C:"skills",KEY_TAB:"local"}[key])
	elif e is InputEventMouseButton and e.pressed:
		var p=e.position
		if e.button_index==MOUSE_BUTTON_LEFT:
			for hit in book.hits:
				if hit[0].has_point(p):
					choose(hit[1])
					return
			if c.foe: return
			if screen!="": return
			var at=land.to_ground(p)
			var key=land.hit_item(p)
			if Input.is_key_pressed(KEY_SHIFT): key=""
			nav.walk_to(at,key)
		elif e.button_index==MOUSE_BUTTON_RIGHT:
			if screen=="battle_log": choose("resume_log")
			elif screen!="": open("")
			elif c.foe: open("pause")
			else: nav.cancel()
		elif screen=="" and not c.foe:
			if e.button_index==MOUSE_BUTTON_WHEEL_UP:
				if land.macro: land.macro=false;land.scale_goal=.90
				else: land.scale_goal=minf(1.38,land.scale_goal+.12)
			if e.button_index==MOUSE_BUTTON_WHEEL_DOWN and not land.macro:
				if land.scale_goal<=.77: land.macro=true
				else: land.scale_goal=maxf(.76,land.scale_goal-.12)

func _physics_process(dt):
	if screen!="" or test_mode: return
	var move=Vector2.ZERO
	if not c.foe:
		move=Vector2(int(Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT))-int(Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT)),int(Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN))-int(Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP))).normalized()
		nav.sprint=Input.is_key_pressed(KEY_SHIFT)
	update_play(dt,move)

func update_play(dt,move):
	if screen!="": return
	if c.foe:
		c.tick(dt)
		if c.result!="" and c.finisher<=0: settle(c.result)
		return
	nav.update(dt,move)
	if screen!="" or c.foe: return
	if detour_id:
		if not w.active() or w.d.event.id!=detour_id:
			detour_id=0
		elif c.hero.p.distance_to(nav.area.HUBS[2])<110:
			detour_id=0
			sync_stats()
			var note=w.resolve(true,0,true)
			pass_time(3,note)
			return
	if c.hero.v.length()>70:
		step_snd-=dt
		if step_snd<=0:
			sfx("step")
			step_snd=.20 if nav.sprint else .30
	ambient_tick-=dt
	if ambient_tick<0:
		ambient_tick=randf_range(12,22)
		if w.d.tick%12 in range(3,10): sfx("bird")
	if w.d.started: w.d.elapsed+=dt*speed
	if w.d.elapsed>=STEP:
		w.d.elapsed-=STEP
		var old=w.d.last
		var serial=w.d.serial
		w.advance(1)
		if old!=w.d.last: notice(w.d.mark+"   ·   J 查看江湖志",5)
		elif serial!=w.d.serial: notice("药车已至青溪渡   ·   M 查看舆图",4.5)
		nav.arrange(false)
		save()

func _process(dt):
	if not test_mode: render_tick(dt)

func render_tick(dt):
	time+=dt
	fade=maxf(0,fade-dt)
	toast_left=maxf(0,toast_left-dt)
	if screen=="" and c.foe: stage.update_fx(dt)
	var moment=w.d.tick%12
	var darkness=[.9,.86,.6,.2,0.,0.,0.,0.,.05,.28,.70,.92]
	var warmth=[.0,.0,.18,.56,.26,.1,.04,.12,.4,.9,.2,.0]
	var dusk=lerpf(warmth[moment],warmth[(moment+1)%12],w.d.elapsed/STEP)
	var night=lerpf(darkness[moment],darkness[(moment+1)%12],w.d.elapsed/STEP)
	sun.set_shader_parameter("seconds",time)
	sun.set_shader_parameter("dusk",dusk)
	sun.set_shader_parameter("night",night)
	stage.night=night
	stage.dusk=dusk
	position=Vector2(sin(time*119),cos(time*151))*c.shake if screen=="" else Vector2.ZERO
	if c.foe: stage.queue_redraw()
	else: land.update(dt,night,dusk)
	book.queue_redraw()

func qa():
	if OS.get_cmdline_user_args().has("--film"):
		await preload("res://trial.gd").movie(self)
	else: await preload("res://trial.gd").run(self)

