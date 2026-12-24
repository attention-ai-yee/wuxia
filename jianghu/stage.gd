extends Node2D
## The art is painted at a slight elevation. Foot coordinates determine size,
## occlusion and shadow. Hand anchors are local to each cel, not world-space.
const SHEN=preload("res://art/shen.png")
const FOLK=preload("res://art/folk.png")
const RUN=preload("res://art/stride.png")
const SCRIPT=preload("res://fonts/brush.ttf")
const ANCHORS=[Vector2(340,274),Vector2(314,272),Vector2(389,212),Vector2(287,27),Vector2(455,166),Vector2(326,161)]
const ROOTS=[Vector2(261,493),Vector2(248,486),Vector2(271,470),Vector2(261,494),Vector2(257,482),Vector2(273,475)]
const F_HAND=[Vector2(330,268),Vector2(393,167),Vector2(457,176),Vector2(334,281),Vector2(265,232)]
const F_ROOT=[Vector2(261,487),Vector2(243,471),Vector2(215,453),Vector2(254,492),Vector2(235,485)]
const INK=Color("291f19")
const GOLD=Color("d6af60")
var g

func _ready():
	texture_filter=CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
var fx=[]
var night=0.0
var dusk=0.0

func add_fx(kind,at,dir,label):
	var span=0.61
	match kind:
		"echo": span=0.153
		"arc","reverse": span=0.205
		"strong": span=0.31
		"finisher": span=.42
		"snow": span=.39
		"aura": span=.54
		"dust": span=0.27
		"warn": span=0.74
	fx.append({"k":kind,"p":at,"dir":dir,"label":label,"age":0.0,"span":span,"seed":randi()%20})

func update_fx(dt):
	for i in range(fx.size()-1,-1,-1):
		fx[i].age+=dt
		if fx[i].age>=fx[i].span: fx.remove_at(i)

func factor(p):
	return clampf((197.0+0.205*(p.y-305.0))/475.0,.37,.635)

func raw(tex,frame,root,shade):
	var offset=Vector2((frame%3)*512,(frame/3)*512)
	var area=Rect2(offset,Vector2(512,512))
	if tex==FOLK and frame==5:
		area=Rect2(1004,512,532,512)
		root+=Vector2(20,0)
	if tex==FOLK and frame==4: area.size.x=471
	draw_texture_rect_region(tex,Rect2(-root,area.size),area,shade)

func shadow(p,sz,amount=1.0):
	draw_set_transform(p-Vector2(57,0)*sz,0,Vector2(2.9,0.59)*sz)
	for j in 5:
		draw_circle(Vector2.ZERO,54-j*5,Color(.12,.085,.065,(.056-.02*night)*amount))
	draw_set_transform(p,0,Vector2(2,0.45)*sz)
	draw_circle(Vector2.ZERO,46,Color(.14,.10,.06,.235*amount))
	draw_set_transform(Vector2.ZERO)

func shade():
	return Color.WHITE.lerp(Color("9daec7"),night).lerp(Color("ffe4c6"),dusk*.45)

func polygon(points,col):
	draw_colored_polygon(PackedVector2Array(points),col)

func sword(hand,angle,length,dao=false,shine=false):
	var n=Vector2.from_angle(angle)
	var v=n.orthogonal()
	var h=hand
	var base=h+n*16
	var tip=base+n*length
	var wide=5.6 if dao else 4.1
	var edge=base+n*(length*.85)
	var glow=Color("ffdf8a") if shine else Color("f9fbef")
	var line=[base-v*wide,edge-v*(wide*.9),tip,edge+v*wide,base+v*wide]
	if dao:
		tip-=v*12
		line=[base-v*5,base+n*(length*.64)-v*4,edge-v*6,tip,edge+v*4,base+n*(length*.63)+v*8,base+v*5]
	polygon(line,Color("c4cbca"))
	polygon([base,edge,tip,edge+v*4,base+v*4],glow)
	line.append(line[0])
	draw_polyline(PackedVector2Array(line),INK,1.7,true)
	if not dao: draw_line(base,tip,Color("75888d"),1.0,true)
	draw_line(h-n*21,base,INK,7,true)
	draw_line(h-n*20,base,Color("845039"),3,true)
	draw_line(h-n*3,h+n*4,INK,9,true)
	draw_line(h-n*3,h+n*4,Color("d4a788")*shade(),7,true)
	draw_line(base-v*12,base+v*12,INK,6,true)
	draw_line(base-v*11,base+v*11,GOLD,3,true)
	draw_circle(h-n*21,4,INK)
	draw_circle(h-n*21,2.6,GOLD)
	if shine:
		draw_line(edge-v*wide,tip,glow,3,true)
		for i in 4:
			draw_line(tip,tip+Vector2.from_angle(i*PI*.5+0.3)*(15 if i%2==0 else 8),glow,1.4,true)

func body(actor,player,kind=0,who=-1):
	var p=actor.p
	var sz=factor(p)
	var side=actor.face
	var moving=actor.v.length()>45 and actor.pose=="idle"
	var bob=sin(g.time*2.55+float(who))*.74
	var tint=shade()
	if actor.has("fade"): tint.a=actor.fade
	if actor.get("assist",false): tint*=Color(.77,.82,.89)
	if actor.get("assist",false): sz*=.915
	var weapon=player or (kind==1 and (g.w.local_event() or not g.c.foe.is_empty())) or (kind==0 and actor.has("speed") and not g.c.foe.is_empty())
	var swing=0.436
	var frame=0 if player or kind==1 else (3 if kind==0 else 4)
	var tex=SHEN if player else FOLK
	var flying=false
	var recoil=0.0
	var shine=false
	var wind=actor.pose=="attack" and not actor.hit
	if moving and player:
		flying=true
		tex=RUN
		frame=int(actor.step*2.68)%6
		bob=-absf(sin(actor.step*2.8))*4.0
	elif moving and kind==1:
		if int(actor.step*2.8)%2==1: frame=1
	elif actor.pose=="attack":
		var delay=actor.t-actor.wind
		if wind:
			frame=3 if player else frame
			swing=-2.02 if player else lerpf(.19,-1.72,actor.t/actor.wind)
			shine=actor.time<.67
			recoil=-.045*actor.t/actor.wind
		else:
			if delay<.215: frame=4 if player else (2 if kind==1 else 3)
			var dy=atan2(actor.dir.y*.78,absf(actor.dir.x))
			swing=dy+lerpf(-.48,.35,minf(1.,delay*5.5))*(-1.0 if actor.combo==2 else 1.0)
			shine=true
	elif actor.pose=="guard": swing=-1.10
	elif actor.pose=="stun" or actor.pose=="down":
		if player: frame=5
		recoil=-.135 if actor.pose=="stun" else -minf(1.25,actor.t*3.)
		swing=.76
	elif actor.pose=="dash":
		frame=2 if player else (1 if kind==1 else 3)
		swing=.30
		recoil=.10
	if actor.hurt>0: tint=tint.lerp(Color(1.6,.62,.50),actor.hurt*4)
	if not player:
		match who%4:
			1: tint*=Color(1.02,.93,.84)
			2: tint*=Color(.86,.95,1.1)
			3: tint*=Color(.89,.87,.96)
	var root=ROOTS[frame] if player else F_ROOT[frame]
	var hand=ANCHORS[frame] if player else F_HAND[frame]
	if flying:
		root=RUN_ROOT[frame]
		hand=RUN_HAND[frame]
	var origin=p+Vector2(0,bob)
	var sc=Vector2(side,1)*sz
	var ht=origin+((hand-root)*sc).rotated(recoil*side)
	if player:
		var waist=origin+Vector2(5*side,-260)*sz
		if frame==4 and not flying: waist.y+=36
		if frame==5 and not flying: waist.y+=25
		if actor.pose!="down":
			var end=waist+Vector2(-147*side,145)*sz
			draw_line(waist,end,INK,sz*15,true)
			draw_line(waist,end,Color("663423"),sz*9,true)
			draw_circle(end,3.5,Color("c39857"))
	draw_set_transform(origin,recoil*side,sc)
	raw(tex,frame,root,tint)
	draw_set_transform(Vector2.ZERO)
	if weapon and tint.a>.4:
		sword(ht,swing if side>0 else PI-swing,(216 if player else 193)*sz,not player,shine)
	if actor.pose=="guard":
		draw_arc(p-Vector2(0,100),75,-1.18 if side>0 else PI-1.18,1.18 if side>0 else PI+1.18,26,Color("f9ebbdac"),2,true)

func draw_cart(p):
	shadow(p,1.05)
	draw_set_transform(p,0,Vector2(.515,.515))
	raw(FOLK,5,Vector2(270,450),shade())
	draw_set_transform(Vector2.ZERO)
	var pole=p+Vector2(47,-159)
	draw_line(pole,pole-Vector2(0,94),INK,3,true)
	var a=pole-Vector2(0,94)
	var drift=sin(g.time*2.3)*5
	var cloth=[a,a+Vector2(60,11+drift),a+Vector2(46,25+drift),a+Vector2(60,41+drift),a+Vector2(0,37)]
	polygon(cloth,Color("9f3d2b"))
	draw_polyline(PackedVector2Array(cloth),INK,1.5,true)
	draw_string(SCRIPT,a+Vector2(9,29),"镖",HORIZONTAL_ALIGNMENT_LEFT,-1,26,Color("fae8c8"))

func brush_cut(f,t):
	var base=f.p-Vector2(0,100)
	var angle=(f.dir/Vector2(1,.54)).angle()
	var radius=258.0 if f.k=="strong" else 211.0
	if f.k=="snow": radius=208.+245.*t
	if f.k=="finisher": radius=244.+175.*t
	var dir=-1 if f.k=="reverse" else 1
	var col=Color("773024") if f.k in ["strong","finisher"] else Color("224044")
	var op=1.-t*t
	if f.k=="finisher":
		for i in 12:
			var at=base+Vector2(f.dir.x*(20+t*160),-80+14*i+55*sin(i*2.3))
			var end=at+Vector2(135+130*cos(i*.64),-40)
			draw_line(at,end,Color(col,.56*op),4,true)
			draw_line(at+Vector2(0,3),end+Vector2(13,0),Color(1.,.93,.71,.86*op),2,true)
	var width=23.0 if f.k=="strong" else 14.0
	for k in 4:
		var last=Vector2.ZERO
		var span=2.4 if f.k=="strong" else 2.12
		for i in 36:
			var x=i/35.0
			var a=angle+(x-0.66+t*.45)*dir*span
			var norm=Vector2.from_angle(a)*Vector2(1,.54)
			var pt=base+norm*(radius*(.80+x*.14+t*.11)+k*6)+Vector2(0,dir*(x-.5)*63)
			var alpha=clampf(sin(x*PI),0,1)
			if i>0:
				var tone=[Color(col,.88*op),Color(1.,.98,.84,.96*op),Color(.94,.73,.44,.97*op),Color(col,.67*op)][k]
				draw_line(last,pt,tone,maxf(.4,width*[1.,.55,.16,.08][k]*alpha),true)
			last=pt

func particles(f):
	var t=f.age/f.span
	var a=1.-t
	if f.k=="aura":
		for i in 22:
			var at=f.p+Vector2.from_angle(2.4*i)*Vector2(175,116)*(1.-t)
			var v=Vector2(0,47+t*86)
			draw_line(at,at-v,Color(.92,.76,.41,.64*a),1+i%3,true)
			draw_circle(at-v,2,Color(1,.94,.79,a))
		return
	if f.k in ["arc","reverse","strong","finisher","snow"]:
		brush_cut(f,t)
		return
	if f.k=="echo":
		var size=factor(f.p)
		draw_set_transform(f.p,0,Vector2(g.c.hero.face,1)*size)
		raw(SHEN,2,ROOTS[2],Color(.24,.31,.29,a*.28))
		draw_set_transform(Vector2.ZERO)
		return
	var start=f.p-Vector2(0,101)
	if f.k=="dust": start=f.p
	var ink=Color("9c3527") if f.k=="injury" else Color("463831")
	var bright=Color("dbffe1") if f.k=="heal" else Color("fff2b4")
	if f.k!="warn":
		for i in 16:
			var norm=Vector2.from_angle(i*2.399+f.seed)
			var v=norm*(41.+(i*39)%102)*(1.-a*a*a)
			var pt=start+v+Vector2(0,t*t*83)
			var col=bright if f.k=="parry" or i%3==0 else ink
			if f.k=="dust": pt.y=lerpf(pt.y,start.y,.84)
			draw_line(pt,pt+norm*a*(5+i%4*5),Color(col,a),1+i%3,true)
			if i%2: draw_circle(pt+norm.orthogonal()*6,2*a,Color(col,a))
	if f.label!="":
		var pos=f.p-Vector2(210,factor(f.p)*453+18+79*t)
		var clr=Color("fff6ca") if f.k!="injury" else Color("ffd1b2")
		draw_string_outline(SCRIPT,pos,f.label,HORIZONTAL_ALIGNMENT_CENTER,420,37,6,Color(INK,minf(1,a*2.3)))
		draw_string(SCRIPT,pos,f.label,HORIZONTAL_ALIGNMENT_CENTER,420,37,Color(clr,minf(1,a*2.6)))

func breeze():
	var dense=g.w.d.place==2
	for i in (28 if dense else 15):
		var t=g.time*(1.+.155*(i%4))
		var x=fposmod(132*i+t*38+32*sin(t*.75+i),1670.)-35
		var y=fposmod(257*i+t*25+21*cos(t*.91+i),953.)-25
		var center=Vector2(x,y)
		var v=Vector2.from_angle(sin(t*1.4+i)*1.23+.35)*(4+i%5)
		var n=v.orthogonal()*.45*sin(i+t*3)
		var col=[Color("aa5228"),Color("d39b38"),Color("aa6d2b")][i%3]
		if dense: col=Color("617342")
		if g.w.d.place==3: col=Color("e78c8d")
		if n.length()>0.2: polygon([center-v,center+n,center+v,center-n*.6],Color(col,.77-night*.35))

func _draw():
	var c=g.c
	if c.hero.is_empty() or c.foe.is_empty(): return
	var ordered=[]
	if g.w.local_event():
		var cp=g.cart
		if c.role==0:
			var x=c.progress
			cp+=Vector2(268,-142)*x
		ordered.append({"p":cp,"what":"cart"})
	if c.role==0:
		var car=g.cart+Vector2(268,-142)*c.progress
		var driver=car+Vector2(-119,31+sin(g.time*7.)*1.7)
		ordered.append({"p":driver,"what":"npc","id":g.w.d.event.guard,"actor":c.actor(driver,100,0,Vector2.RIGHT,1)})
	if c.foe:
		for i in range(1,c.units.size()):
			var unit=c.units[i]
			if unit.fade>0:
				ordered.append({"p":unit.p,"what":"foe","actor":unit,"id":unit.id})
	ordered.append({"p":c.hero.p,"what":"hero","actor":c.hero})
	ordered.sort_custom(func(l,r): return l.p.y<r.p.y)
	for entry in ordered:
		if entry.what!="cart": shadow(entry.p,factor(entry.p),entry.actor.get("fade",1.))
	for f in fx:
		if f.k=="echo": particles(f)
	for entry in ordered:
		if entry.what=="cart": draw_cart(entry.p)
		elif entry.what=="hero": body(entry.actor,true)
		else: body(entry.actor,false,g.w.d.people[entry.id].f,entry.id)
	for f in fx:
		if f.k!="echo": particles(f)
	breeze()

const RUN_ROOT=[Vector2(262,484),Vector2(251,481),Vector2(251,483),Vector2(263,485),Vector2(253,482),Vector2(252,484)]
const RUN_HAND=[Vector2(357,224),Vector2(343,232),Vector2(344,194),Vector2(367,221),Vector2(347,220),Vector2(346,201)]
