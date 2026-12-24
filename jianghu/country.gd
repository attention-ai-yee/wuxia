extends Node2D
## Exploration renderer. All props and residents are sorted on the same foot line.
const ATLAS=preload("res://art/earths.png")
const HOMES=preload("res://art/houses.png")
const TREES=preload("res://art/woods.png")
const GEAR=preload("res://art/market.png")
const PLACES=preload("res://art/landmarks.png")
const PEOPLE=preload("res://art/locals.png")
const WALK=preload("res://art/walk.png")
const STRIDE=preload("res://art/stride.png")
const CART=preload("res://art/folk.png")
const FONT=preload("res://fonts/brush.ttf")
const ROW=preload("res://art/wine_street.png")
const YARD=preload("res://art/courtyard.png")
const BANK=preload("res://art/riverbank.png")
const SHOPS=preload("res://art/arcade.png")
const SHADE=preload("res://art/willow.png")
const QUAY=preload("res://art/quayside.png")
const HILLS=preload("res://art/hills.png")
const PACES=preload("res://art/paces.png")
const Lens=preload("res://field_camera.gd")
const CUTS={
	"wine":[ROW,Rect2(0,0,2001,773)],
	"estate":[YARD,Rect2(0,109,1254,474)],
	"pharm":[YARD,Rect2(0,679,1254,490)],
	"steps":[BANK,Rect2(15,0,1953,291)],
	"ledge":[BANK,Rect2(19,337,1945,216)],
	"reeds":[BANK,Rect2(6,565,1971,216)],
	"tea":[SHOPS,Rect2(20,0,720,478)],
	"umbrella":[SHOPS,Rect2(825,0,680,476)],
	"pennants":[SHOPS,Rect2(20,533,740,475)],
	"gate":[SHOPS,Rect2(810,512,683,490)],
	"willow":[SHADE,Rect2(0,2,591,597)],
	"maple":[SHADE,Rect2(598,0,655,600)],
	"canes":[SHADE,Rect2(0,603,583,650)],
	"camphor":[SHADE,Rect2(590,603,664,651)],
	"quay":[QUAY,Rect2(25,81,1485,197)],
	"railstone":[QUAY,Rect2(21,363,1494,178)],
	"sampan":[QUAY,Rect2(3,604,662,382)],
	"lion":[QUAY,Rect2(666,569,301,417)],
	"jar":[QUAY,Rect2(993,602,532,379)],
	"courthouse":[YARD,Rect2(0,109,1254,474)],
	"house":[HOMES,Rect2(36,5,694,517)],
	"hut":[HOMES,Rect2(804,557,702,451)],
	"altar":[PLACES,Rect2(18,36,739,450)],
	"inn":[HOMES,Rect2(36,5,694,517)],
	"drug":[HOMES,Rect2(802,65,700,457)],
	"hall":[HOMES,Rect2(29,530,737,480)],
	"cottage":[HOMES,Rect2(804,557,702,451)],
	"pine":[TREES,Rect2(0,0,509,511)],
	"gold":[TREES,Rect2(516,0,508,510)],
	"bamboo":[TREES,Rect2(1025,0,511,510)],
	"peach":[TREES,Rect2(0,513,510,502)],
	"stone":[TREES,Rect2(518,515,490,501)],
	"bush":[TREES,Rect2(1031,551,505,424)],
	"fort":[PLACES,Rect2(18,36,739,450)],
	"bridge":[PLACES,Rect2(777,143,751,314)],
	"boat":[PLACES,Rect2(33,607,711,357)],
	"pier":[PLACES,Rect2(768,556,761,382)],
	"stall":[GEAR,Rect2(20,8,483,486)],
	"sign":[GEAR,Rect2(614,26,325,461)],
	"well":[GEAR,Rect2(1078,28,427,462)],
	"goods":[GEAR,Rect2(0,584,486,377)],
	"rail":[GEAR,Rect2(516,667,498,201)],
	"table":[GEAR,Rect2(1042,572,489,411)],
	"cart":[CART,Rect2(1005,589,501,381)]}
const NPC_X=[0,258,517,760,987,1270,1536]

const STILL=[Vector2(301,484),Vector2(264,486),Vector2(220,486),Vector2(295,481),Vector2(249,484),Vector2(224,482)]
const RUN=[Vector2(256,484),Vector2(252,480),Vector2(249,484),Vector2(264,485),Vector2(253,482),Vector2(253,484)]
const WALK_PIVOTS=[Vector2(200,480),Vector2(207,480),Vector2(198,482),Vector2(195,480),Vector2(201,485),Vector2(209,483),Vector2(192,481),Vector2(198,483)]
const LEAVES=["gold","peach","pine","camphor","willow","maple","bamboo","canes"]
const TRIM=["quay","bridge","reeds","pier","steps","ledge"]
const VESSELS=["boat","sampan"]
const ARCH=["gate","pennants"]
const BLD=["estate","house","inn","wine","drug","pharm","hall","hut","cottage","fort","altar","courthouse"]
const DASH=Color("fff0b4")
const ZERO=Transform2D.IDENTITY
var g
var nav
var area
var view=Lens.new()
var mat=ShaderMaterial.new()
var wash=ShaderMaterial.new()
var zoom=1.045
var scale_goal=1.045
var macro=false
var hovering=""
var current=""
var clock=0.0
var cursor=Vector2.ZERO
var darkness=0.0
var tint=Color.WHITE
var focus=0.
var dyn=[]
var clickable=[]
var canopy=[]
var visible_static=[]
var lamp=[]
var fog=[]
var bits=[]
var cull=Rect2(-50,-50,1700,1000)
var soundref
var walk_changed=false
var side=1.
var direction=0
var phase=0.
var progress=0.
var stopped=0.
var time_motion=0.
var leaf_color=[Color("aa4931"),Color("deb472"),Color("9e6938")]

func init(game):
	g=game
	nav=g.nav
	area=nav.area
	view.area=area
	texture_filter=CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	var floor_layer=ColorRect.new()
	floor_layer.size=Vector2(1600,900)
	floor_layer.mouse_filter=Control.MOUSE_FILTER_IGNORE
	mat.shader=preload("res://ground.gdshader")
	mat.set_shader_parameter("field",ImageTexture.create_from_image(area.mask))
	mat.set_shader_parameter("atlas",ATLAS)
	mat.set_shader_parameter("slabs",preload("res://art/slabs.png"))
	mat.set_shader_parameter("extent",area.SIZE)
	floor_layer.material=mat
	floor_layer.z_index=-1
	add_child(floor_layer)
	var filigree=ColorRect.new()
	filigree.size=Vector2(1600,900)
	filigree.mouse_filter=Control.MOUSE_FILTER_IGNORE
	wash.shader=preload("res://wash.gdshader")
	filigree.material=wash
	add_child(filigree)
	for item in area.things:
		var code=item.type
		var cell=CUTS[code][1].size
		item.height=item.width*cell.y/cell.x
		item.tree=code in LEAVES
		item.flat=code in TRIM
		item.wood=code in BLD
		item.boat=code in VESSELS
		item.point=area.surface(item.p)
		item.opacity=1.
		item.wind=sin(item.p.x*.04)
		if code in ["steps","ledge"]: item.height=355.
		if code=="quay": item.height=100.
		if code=="pier": item.height=176.
		item.base_visible=true
		if not item.flat and item.width>78 and not item.boat: canopy.append(item)
	var random=RandomNumberGenerator.new()
	random.seed=77123
	for i in 1900:
		var p=Vector2(random.randf_range(700,4560),random.randf_range(1870,3210))
		if near_wall(p): continue
		if random.randf()>.29 and absf(p.y-2500)>110. and absf(p.y-2740)>129 and absf(p.y-3185)>51: continue
		bits.append([area.surface(p),random.randi()%3,random.randf_range(.7,3.5),random.randf_range(-PI,PI)])
	for x in area.BANKS:
		var p=Vector2(area.river_x(x),x)
		var item={"p":p,"type":"bridge","point":p,"width":744.,"height":320.,"tint":Color.WHITE,
		"flat":true,"wood":false,"tree":false,"boat":false,"key":"","opacity":1.,"mirror":false}
		area.things.append(item)
	area.things.sort_custom(func(a,b):return a.p.y<b.p.y)
	for spot in area.spots:
		spot.anchor=area.surface(spot.p)

func near_wall(p):
	return p.y>area.ROAD_TOP and p.y<area.ROAD_BOTTOM

func center_at(p):
	view.reset(p)
	view.frame(0.1,p,Vector2.ZERO,1.,macro,scale_goal)
	view.set_ground(mat)
	zoom=view.zoom

func to_screen(p):
	return view.project(p)

func to_ground(p):
	return view.ground(p)

func hero_size():
	return maxf(.329,.112/zoom)

func npc_scale():
	return maxf(1.01,.206/zoom)

func marker(key):
	if key=="caravan":
		return view.point(area.CART)-Vector2(0,211*view.scale_at(area.CART))
	if key.begins_with("talk:"):
		var idx=key.get_slice(":",1).to_int()
		return view.point(g.actors[idx].p)-Vector2(0,150*view.scale_at(area.surface(g.actors[idx].p))*npc_scale())
	if area.index.has(key):
		var spot=area.index[key]
		return view.point(spot.p)-Vector2(0,clampf(spot.item.height*.5,100.,198.)*view.scale_at(spot.anchor))
	return Vector2.ZERO

func hit_item(screen_position):
	# Hitboxes are in the viewport, so a roof cannot cause a remote click on
	# the far side of the building. A character always takes priority.
	for i in range(clickable.size()-1,-1,-1):
		var r=clickable[i]
		if r[1].has_point(screen_position): return r[0]
	return ""

func update(dt,night,dusk):
	clock=g.time
	darkness=night
	mat.set_shader_parameter("t",clock)
	mat.set_shader_parameter("dusk",dusk)
	mat.set_shader_parameter("night",night)
	tint=Color.WHITE.lerp(Color("a2b8ca"),night).lerp(Color("fce1be"),dusk*.56)
	var h=g.c.hero
	view.frame(dt,h.p,h.v,nav.stopped,macro,scale_goal)
	zoom=view.zoom
	view.set_ground(mat)
	wash.set_shader_parameter("overview",view.blend)
	wash.set_shader_parameter("darkness",night)
	cursor=g.get_local_mouse_position()
	hovering=hit_item(cursor) if g.screen=="" else ""
	current=nav.near()
	for t in canopy:
		var hidden=false
		if not macro and t.p.y>h.p.y and t.p.y-h.p.y<t.height*3.+140. and absf(t.p.x-h.p.x)<t.width*.98:
			var body=Rect2(view.point(h.p)-Vector2(18.,136.)*zoom,Vector2(38.,127.)*zoom)
			hidden=t.get("dest",Rect2()).intersects(body)
		t.opacity=move_toward(t.opacity,.25 if hidden else 1.,dt*4.7)
	queue_redraw()

func oval(p,size,col):
	draw_set_transform(p,0,size)
	draw_circle(Vector2.ZERO,1.,col)
	draw_set_transform_matrix(ZERO)

func picture(code,rect,tone=Color.WHITE,mirror=false):
	var item=CUTS[code]
	if mirror: rect.size.x=-rect.size.x
	draw_texture_rect_region(item[0],rect,item[1],tone)

func fade_tone(y,col):
	if macro: return col
	var fog_amount=.33*(1.-smoothstep(-25.,245.,y))
	var a=col.a
	var fog_color=Color(.89,.867,.771).lerp(Color("526276"),darkness)
	var tone=col.lerp(fog_color,fog_amount)
	tone.a=a
	return tone

func hillside():
	if view.blend>.92: return
	var y=view.project(Vector2(view.eye.x,-15)).y
	if y> -20.:
		for i in range(-1,2):
			var x=800.+i*1350.-fposmod(view.eye.x*.28,1350.)
			var r=Rect2(x-50.,y-432.,1440.,542.)
			draw_texture_rect(HILLS,r,false,Color(tint,.71*(1.-view.blend)))

func cast(point,width,tall=1.):
	if macro: return
	oval(point-Vector2(width*.045,2.),Vector2(width*.435,width*.081),Color(.15,.12,.087,.125*tall))
	oval(point-Vector2(width*.055,2.),Vector2(width*.358,width*.05),Color(.15,.12,.09,.176*tall))

func shadow(tex,cut,p,size,pivot,flip,opac,strong=false):
	if macro: return
	var a=Color(.085,.099,.105,opac*(1.-darkness*.67))
	var m=Transform2D(Vector2(flip,-.045*flip),Vector2(.53,-.24),p)
	draw_set_transform_matrix(m)
	draw_texture_rect_region(tex,Rect2(-pivot,size),cut,a)
	draw_set_transform_matrix(ZERO)
	if strong: cast(p,size.x)

func build_view():
	visible_static.clear()
	for item in area.things:
		if not view.coverage.has_point(item.p): continue
		if item.key!="" and not nav.present(item.key): continue
		var z=view.scale_at(item.point)
		if macro and item.width<80 and item.key=="": continue
		var p=view.project(item.point)
		if absf(p.x-800.)>850.+item.width*z*.63 or p.y< -142 or p.y>970+item.height*z: continue
		var h=item.height*z
		var w=item.width*z
		var offset=Vector2.ZERO
		if item.boat:
			offset=Vector2(3.4*sin(clock*.4+item.p.x),sin(clock*1.35+item.p.x)*1.8)*z
		if item.type=="quay": offset.y=47*z
		if item.type=="bridge": offset.y=88*z
		item.at=p+offset
		item.scale=z
		item.dest=Rect2(item.at-Vector2(w*.5,h),Vector2(w,h))
		visible_static.append(item)


func shadow_layer():
	if macro: return
	for item in visible_static:
		var rect=item.dest
		var w=rect.size.x
		var h=rect.size.y
		var p=item.at
		var code=item.type
		if item.flat:
			if code=="bridge":
				oval(p-Vector2(7.,71.*item.scale),Vector2(w*.383,71.*item.scale),Color(.07,.14,.14,.27))
			continue
		if item.boat:
			oval(p-Vector2(0,16)*item.scale,Vector2(w*.46,19*item.scale),Color(.17,.18,.15,.31))
			continue
		var cell=CUTS[code]
		if item.tree or item.wood or w>80.:
			shadow(cell[0],cell[1],p,rect.size,Vector2(w*.5,h),-1. if item.mirror else 1.,.225 if item.tree else .176)
		if not code in ARCH: cast(p,w*.52 if item.tree else w,.83)
	for t in bits:
		if not view.coverage.has_point(t[0]): continue
		var pt=view.project(t[0])
		if not cull.has_point(pt): continue
		var v=Vector2.from_angle(t[3])*t[2]*view.scale_at(t[0])
		var col=Color(leaf_color[t[1]],.64)
		draw_line(pt-v,pt+v,col,t[2],true)

func span(code,pts,col):
	var cell=CUTS[code]
	var atlas_size=Vector2(cell[0].get_size())
	var r=cell[1]
	if code=="ledge":
		var ratio=pts[2].distance_to(pts[3])/maxf(pts[1].distance_to(pts[2]),1.)
		r=Rect2(960,342,minf(870.,203.*ratio),209)
	var uv=PackedVector2Array([r.position/atlas_size,Vector2(r.end.x,r.position.y)/atlas_size,r.end/atlas_size,Vector2(r.position.x,r.end.y)/atlas_size])
	draw_colored_polygon(PackedVector2Array(pts),col,uv,cell[0])

func wall(t,col):
	# Perspective mapped edge joints keep both flights of steps aligned with
	# the walkable corridor. The lower treads meet the quay without a jump.
	var x=t.p.x
	var y=t.p.y
	var w=t.width*.5+4.
	var bottom=y+9.
	var top=area.ROAD_TOP-area.RISE-98.
	match t.type:
		"quay": top=y-78.; bottom=y+103.
		"reeds": top=y-121.; bottom=y+71.
		"bridge": top=y-302.; bottom=y+165.
		"pier": top=y-269.; bottom=y+57.
	var points=[view.project(Vector2(x-w,top)),view.project(Vector2(x+w,top)),view.project(Vector2(x+w,bottom)),view.project(Vector2(x-w,bottom))]
	if t.type in ["quay","ledge","reeds"]:
		points[0].x=points[3].x
		points[1].x=points[2].x
	span(t.type,points,col)
	if t.key!="": clickable.append([t.key,t.dest])

func scenery(t):
	var code=t.type
	var p=t.at
	var rect=t.dest
	var col=fade_tone(p.y,tint*t.tint)
	var z=t.scale
	if t.boat and not macro:
		var waterline=rect.position+rect.size*Vector2(.48,.91)
		oval(waterline,rect.size*Vector2(.425,.1),Color(.069,.132,.108,.39))
		for j in 22:
			var seed1=sin(j*24.5)
			var pt=waterline+Vector2(seed1*rect.size.x*.40+sin(clock*1.36+j)*6,19.+sin(j*.21+clock*1.3)*13+j*.51)*z
			var v=Vector2(5.+(j%9)*2,cos(clock*1.3+j)*1.3)*z
			draw_line(pt-v,pt+v,Color(.95,.85,.53,.34+.25*sin(clock+j)),1.8,true)
	if not macro:
		col.a=t.opacity
		if t.key!="" and t.key==hovering: col=Color(col*1.06,col.a)
	if t.flat:
		wall(t,col)
		return
	if t.key!="": clickable.append([t.key,rect.grow(-3)])
	var slant=-view.yaw*view.pitch
	# Ground slope of this specific street, including the perspective
	# convergence. Keep the beams upright and the bottom edge grounded.
	var bank=slant*clampf(z/view.zoom,.58,1.14)
	if code=="wine": bank+=.031
	if t.tree: bank=0.
	if t.boat: bank*=.64
	var wave=0.
	if t.tree and not macro:
		wave=(.007 if code!="willow" else .016)*sin(clock*1.22+t.wind*5.)
	var local=Rect2(-rect.size.x*.5,-rect.size.y,rect.size.x,rect.size.y)
	draw_set_transform_matrix(Transform2D(Vector2(1.,bank),Vector2(wave,1.),p))
	picture(code,local,col,t.mirror)
	draw_set_transform_matrix(ZERO)
	if macro: return
	if code in ["tea","wine","gate","pennants","inn"]:
		var anchors=[]
		if code=="wine": anchors=[Vector2(.487,.542),Vector2(.69,.54)]
		if code=="tea": anchors=[Vector2(.057,.45),Vector2(.933,.443)]
		if code=="gate": anchors=[Vector2(.128,.525),Vector2(.865,.518)]
		if code=="inn": anchors=[Vector2(.36,.65),Vector2(.76,.65)]
		if code=="pennants":
			for i in 9: anchors.append(Vector2(.163+i*.084,.255+.22*sin(i*PI/8)))
		for a in anchors:
			var center=rect.position+rect.size*a
			center.y+=bank*(center.x-p.x)
			var flicker=.88+.07*sin(clock*4.7+center.x*.03)+.05*sin(clock*7.)
			var strength=(.105+.6*darkness)*flicker
			for j in 5:
				draw_circle(center,(13.+j*9)*z,Color(1.,.61,.18,strength*(.28-j*.039)))
	if t.key.begins_with("plant") or t.key in ["cache","treasure"]:
		var pt=p-Vector2(0,rect.size.y*.95+sin(clock*2.4)*6.)
		draw_line(pt-Vector2(5,0),pt+Vector2(5,0),Color("ffde99"),2,true)
		draw_line(pt-Vector2(0,8),pt+Vector2(0,8),Color("fff1b4"),1.7,true)

func draw_person(entry):
	var at=area.surface(entry.p)
	var p=view.project(at)
	var z=view.scale_at(at)
	var col=fade_tone(p.y,tint)
	if entry.kind=="player":
		var h=g.c.hero
		var moving=h.v.length()>.2
		var tex=WALK
		var n=3 if nav.facing_up else 0
		var side_step=absf(nav.direction.x)>.43
		var pivot=STILL[n]
		var cut=Rect2()
		var bob=0.
		if moving:
			if nav.sprint and side_step:
				tex=STRIDE
				n=int(nav.stride_distance*6./212.)%6
				pivot=RUN[n]
				bob=absf(sin(nav.stride_distance/106.*PI))*5.
			elif side_step:
				tex=PACES
				n=int(nav.stride_distance*8./157.)%8
				pivot=WALK_PIVOTS[n]
				bob=sin(nav.stride_distance/78.5*PI+1.48)*1.7
			else:
				n+=[0,1,1,0,2,2][int(nav.stride_distance*6./160.)%6]
				pivot=STILL[n]
				bob=1.8*absf(sin(nav.stride_distance/81.*PI))
		if tex==PACES: cut=Rect2((n%4)*384,(n/4)*512,384,512)
		else: cut=Rect2((n%3)*512,(n/3)*512,512,512)
		var unit=hero_size()*z
		var scalar=unit/.329
		shadow(tex,cut,p,cut.size*unit,pivot*unit,h.face,.33)
		cast(p,96*scalar,1.2)
		draw_set_transform(p,0,Vector2(scalar,scalar*.284))
		draw_arc(Vector2.ZERO,42,0,TAU,42,Color("5b462878"),4,true)
		draw_arc(Vector2.ZERO,42,0,TAU,42,Color("ffe4a8da"),2.35,true)
		draw_set_transform(p-Vector2(0,bob*scalar),0,Vector2(h.face,1.)*unit)
		draw_texture_rect_region(tex,Rect2(-pivot,cut.size),cut,col)
		draw_set_transform_matrix(ZERO)
	elif entry.kind=="npc":
		var n=entry.n
		var j=n%6
		var offset=NPC_X[j] if n<6 else 256*j
		var sw=(NPC_X[j+1]-offset) if n<6 else 256
		var cut=Rect2(offset,(n/6)*512,sw,506)
		var h=(128+((n+2)%4)*3)*npc_scale()*z
		var w=h*sw/491.
		cast(p,h*.78)
		var bob=(absf(sin(entry.walk))*3.5 if entry.moving else sin(clock*1.6+n)*.63)*z
		if hovering==entry.key: col*=Color(1.13,1.07,1.03)
		shadow(PEOPLE,cut,p,Vector2(w,h),Vector2(w*.5,h),entry.side,.33)
		draw_texture_rect_region(PEOPLE,Rect2(p.x-w*.5,p.y-h-bob,w*entry.side,h),cut,col)
		clickable.append([entry.key,Rect2(p-Vector2(w*.58,h),Vector2(w*1.16,h+12))])
	elif entry.kind=="cart":
		var width=211.*z
		cast(p-Vector2(14,22)*z,width*1.21)
		oval(p+Vector2(44,-26)*z,Vector2(40,9)*z,Color(.1,.061,.05,.27))
		var cut=CUTS.cart[1]
		var size=Vector2(width,width*cut.size.y/cut.size.x)
		var pos=p-Vector2(size.x*.5,size.y)
		if hovering=="caravan": col*=Color(1.12,1.08,1.03)
		shadow(CART,cut,p,size,Vector2(size.x*.5,size.y),1,.31)
		picture("cart",Rect2(pos,size),col)
		clickable.append(["caravan",Rect2(pos,size)])
		draw_set_transform(p,0,Vector2(z,z))
		var pole=Vector2(58,-135)
		var top=pole-Vector2(0,82)
		draw_line(pole,top,Color("52311e"),3.6,true)
		var flap=3.*sin(clock*2.11)
		var flag=[top,top+Vector2(50,9+flap),top+Vector2(36,30+flap),top+Vector2(49,58+flap),top+Vector2(0,55)]
		draw_colored_polygon(PackedVector2Array(flag),Color("ac412c"))
		draw_string(FONT,top+Vector2(4,39),"镖",HORIZONTAL_ALIGNMENT_LEFT,-1,31,Color("ffefce"))
		draw_set_transform_matrix(ZERO)

func road_guide():
	if nav.path.is_empty(): return
	var a=g.c.hero.p
	var offset=14.
	for i in range(nav.cursor,nav.path.size()):
		var b=nav.path[i]
		var distance=a.distance_to(b)
		while offset<distance:
			var p=view.point(a.move_toward(b,offset))
			if cull.has_point(p):
				draw_circle(p,3.3,Color("6b52349a"))
				draw_circle(p,1.85,DASH)
			offset+=32 if not macro else 80
		offset-=distance
		a=b
	draw_set_transform(view.point(nav.destination),0,Vector2(1,.51))
	draw_arc(Vector2.ZERO,18+sin(clock*5.)*3,0,TAU,32,Color("a1442b"),2,true)
	draw_set_transform_matrix(ZERO)

func leaves():
	if macro: return
	for j in 56:
		var t=clock*(1.+.032*(j%4))
		var center=Vector2(fposmod(191*j+t*42+32*sin(t*.88+j)-view.eye.x*.31,1790.)-95,fposmod(271*j+t*30+25*cos(t*.9+j)-view.eye.y*.13,1110.)-105)
		if not cull.has_point(center): continue
		var v=Vector2.from_angle(sin(t+j))*(2.6+j%4)
		var col=Color(leaf_color[j%3],.56)
		if g.w.d.place==3: col=Color("df918a99")
		if g.w.d.place==2: col=Color("6771438c")
		draw_line(center-v,center+v,col,1.65,true)

func _draw():
	if g.c.foe or g.c.hero.is_empty(): return
	clickable.clear()
	build_view()
	hillside()
	shadow_layer()
	for t in visible_static:
		if t.flat: scenery(t)
	road_guide()
	dyn.clear()
	if g.w.active(): dyn.append({"kind":"cart","p":area.CART})
	for a in g.actors:
		if view.coverage.has_point(a.p):
			a.kind="npc"
			dyn.append(a)
	var player={"kind":"player","p":g.c.hero.p}
	if not macro: dyn.append(player)
	dyn.sort_custom(func(a,b):return a.p.y<b.p.y)
	# Static silhouettes stay in ground order. Only the moving actors need a sort.
	var idx=0
	for t in visible_static:
		if t.flat: continue
		while idx<dyn.size() and dyn[idx].p.y<t.p.y:
			draw_person(dyn[idx])
			idx+=1
		scenery(t)
	while idx<dyn.size():
		draw_person(dyn[idx])
		idx+=1
	if macro: draw_person(player)
	leaves()

