extends RefCounted
## All paths use real ground coordinates in the basin. The camera applies the
## height profile separately, so a stair or bridge remains a continuous walk.
const CELL=20
const COUNT=Vector2i(410,260)
const SIZE=Vector2(8200,5200)
const START=Vector2(3360,2980)
const CART=Vector2(3890,2820)
const BANKS=[2950.,4290.]
const HUBS=[Vector2(1770,2440),Vector2(3650,2950),Vector2(3020,1200),Vector2(6460,3580),Vector2(6730,1450)]
const SIGNS=["青溪镇","青溪渡","听竹林","回春谷","赤沙寨"]
const STAIRS=[1600.,3150.]
const RISE=170.
const ROAD_TOP=2580.
const ROAD_BOTTOM=2760.
const QUAY=3210.
const ROADS=[
	[[350,2420],[1110,2410],[1600,2370],[2240,2420],[2810,2420],[3400,2350],[4130,2410],[4450,2770],[4690,2950],[5330,2950],[5660,2890],[6000,2970],[6470,2840],[7020,2480],[7770,2590]],
	[[575,3010],[1260,2880],[1900,2970],[2790,2940],[3430,2930],[4120,2950],[4570,2950]],
	[[1620,2950],[1590,2410],[1760,1930],[2220,1600],[2630,1230],[3000,1190],[3730,1260],[4130,1800],[4130,2440]],
	[[3150,2980],[3150,2410],[4030,2380],[4320,1910],[4390,1260],[3720,860],[3070,1200],[2950,740],[2230,465]],
	[[1500,2440],[880,2040],[860,1450],[1110,990],[1830,830],[2370,1290],[2970,1190]],
	[[1070,2860],[1210,3360],[1080,3840],[1470,4260],[2380,4310],[3140,4190],[3690,4310],[4560,4290],[5330,4290],[5700,4220],[6410,3650],[6900,3630],[7480,3290],[7470,2520]],
	[[5470,2880],[5700,2120],[6110,1740],[6650,1420],[7130,1520],[7400,1960],[7300,2450],[7060,2640],[6710,3240],[6430,3630],[6660,4450],[7630,4320]],
	[[5590,2910],[5540,3340],[5960,3720],[6480,3580],[7180,4060],[7700,4520]],
	[[5740,2100],[5640,1480],[5750,1070],[6100,910],[6710,1440]],
	[[800,3840],[470,4310],[1300,4590],[2020,4490],[2610,4250],[2600,4090]],
	[[6100,2890],[6300,3170],[6400,3570]],
	[[2760,2420],[2740,2110],[2740,1780],[2930,1380]]
]
var graph=AStarGrid2D.new()
var mask:Image
var routes=[]
var things=[]
var spots=[]
var index={}
var rng=RandomNumberGenerator.new()
var cart_in=false

func _init():
	rng.seed=386042
	graph.region=Rect2i(Vector2i.ZERO,COUNT)
	graph.cell_size=Vector2(CELL,CELL)
	graph.offset=graph.cell_size*.5
	graph.diagonal_mode=AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
	graph.default_compute_heuristic=AStarGrid2D.HEURISTIC_OCTILE
	graph.default_estimate_heuristic=AStarGrid2D.HEURISTIC_OCTILE
	graph.update()
	mask=Image.create(COUNT.x,COUNT.y,false,Image.FORMAT_RGBA8)
	mask.fill(Color(0,0,0,1))
	for i in ROADS.size():
		var path_points=PackedVector2Array()
		for xy in ROADS[i]: path_points.append(Vector2(xy[0],xy[1]))
		routes.append(path_points)
		for j in range(1,path_points.size()):
			var a=path_points[j-1]
			var b=path_points[j]
			var n=ceili(a.distance_to(b)/(CELL*1.55))
			for k in range(n+1): stamp(a.lerp(b,float(k)/n),Vector2(152,135) if i<2 else Vector2(112,116),false)
	for hub in HUBS: stamp(hub,Vector2(604,398),false)
	stamp(Vector2(6600,3450),Vector2(496,253),true)
	stamp(Vector2(6740,1340),Vector2(516,219),true)
	stamp(Vector2(3000,1200),Vector2(245,165),true)
	for y in COUNT.y:
		var py=y*CELL+CELL*.5
		var river_mid=river_x(py)
		var width=river_width(py)
		for x in COUNT.x:
			var id=Vector2i(x,y)
			var p=to_point(id)
			var m=mask.get_pixel(x,y)
			# The main avenue runs above a stepped quay. The stone surface
			# narrows to dirt on the approach to the bamboo ridge.
			var block=maxf(absf(p.x-2690.)-1720.,absf(p.y-2580.)-594.)
			var paving=1.-smoothstep(-12.,82.,block)
			if p.x>4180. and absf(p.y-2950.)<115.: paving=maxf(paving,1.-smoothstep(5180.,5600.,p.x))
			if absf(p.y-4290.)<104.: paving=maxf(paving,1.-smoothstep(300.,540.,absf(p.x-river_mid)))
			m.r=maxf(m.r,paving)
			m.g=maxf(m.g,paving)
			var river=absf(p.x-river_mid)-width
			var bay=maxf(1725.-p.x,maxf(p.x-river_mid,p.y-3790.-52.*sin(p.x*.007)))
			bay=maxf(bay,QUAY-p.y)
			var water=minf(river,bay)
			m.b=clampf(.5-water/91.,0.,1.)
			m.a=clampf(.5+.22*sin(p.x*.004+cos(p.y*.004))+.19*sin(p.y*.007+p.x*.003)+(.15 if p.x>5440 else 0.),0.,1.)
			mask.set_pixel(x,y,m)
			var edge=minf(minf(p.x,SIZE.x-p.x),minf(p.y,SIZE.y-p.y))
			var blocked=water<24. and not is_bridge(p)
			if p.x>795. and p.x<4230. and p.y>ROAD_TOP and p.y<ROAD_BOTTOM and minf(absf(p.x-STAIRS[0]),absf(p.x-STAIRS[1]))>136.: blocked=true
			if edge<288+sin(p.x*.012+p.y*.014)*35 or blocked: graph.set_point_solid(id)
			elif m.r<.51: graph.set_point_weight_scale(id,1.5)
	layout()
	forest()
	things.sort_custom(func(a,b): return a.p.y<b.p.y)

func stamp(p:Vector2,radii:Vector2,paved:bool):
	var box=Rect2i(Rect2((p-radii)/CELL-Vector2.ONE,2.*radii/CELL+Vector2(3,3))).intersection(graph.region)
	for x in range(box.position.x,box.end.x):
		for y in range(box.position.y,box.end.y):
			var amount=clampf((1.-((to_point(Vector2i(x,y))-p)/radii).length())*3.2,0.,1.)
			var m=mask.get_pixel(x,y)
			m.r=maxf(m.r,amount)
			if paved: m.g=maxf(m.g,amount)
			mask.set_pixel(x,y,m)

func river_x(y:float) -> float:
	return 4810.+162.*sin(y*.0018)+66.*cos(y*.00368)

func river_width(y:float) -> float:
	return 227.+37.*sin(y*.00523)+9.*sin(y*.013)

func is_bridge(p:Vector2) -> bool:
	return absf(p.y-BANKS[0])<=66. or absf(p.y-BANKS[1])<=66.

func rise(x:float) -> float:
	return RISE*smoothstep(300.,800.,x)*(1.-smoothstep(4220.,4470.,x))

func terrace(p:Vector2) -> float:
	return rise(p.x)*(1.-clampf((p.y-ROAD_TOP)/(ROAD_BOTTOM-ROAD_TOP),0.,1.))

func bridge_height(p:Vector2) -> float:
	for y in BANKS:
		var d=absf(p.x-river_x(y))
		if d<342. and absf(y-p.y)<108.:
			return maxf(0.,1.-pow(d/342.,1.6))*141.
	return 0.

func surface(p:Vector2) -> Vector2:
	return p-Vector2(0,terrace(p)+bridge_height(p))

func ground(p:Vector2) -> Vector2:
	var h=rise(p.x)
	if p.y<=ROAD_TOP-h: p.y+=h
	elif p.y<ROAD_BOTTOM: p.y=ROAD_BOTTOM-(ROAD_BOTTOM-p.y)*(ROAD_BOTTOM-ROAD_TOP)/(ROAD_BOTTOM-ROAD_TOP+h)
	for y in BANKS:
		var delta=absf(p.x-river_x(y))
		if delta<344. and absf(p.y-y+bridge_height(Vector2(p.x,y)))<128.: p.y=y
	return p

func bridge_point(p:Vector2) -> Vector2:
	for y in BANKS:
		if absf(p.x-river_x(y))<=344. and absf(p.y-y)<104.: return Vector2(p.x,y)
	return p

func to_cell(p:Vector2) -> Vector2i:
	return Vector2i((p/CELL).floor()).clamp(Vector2i.ZERO,COUNT-Vector2i.ONE)

func to_point(id:Vector2i) -> Vector2:
	return (Vector2(id)+Vector2(.5,.5))*CELL

func passable(p:Vector2) -> bool:
	return p.x>0 and p.y>0 and p.x<SIZE.x and p.y<SIZE.y and not graph.is_point_solid(to_cell(p))

func nearest(p:Vector2) -> Vector2:
	if passable(p): return p
	var id=to_cell(p)
	var best=Vector2.INF
	for r in range(1,32):
		for x in range(-r,r+1):
			for y in range(-r,r+1):
				if maxi(absi(x),absi(y))!=r: continue
				var edge=id+Vector2i(x,y)
				if graph.is_in_boundsv(edge) and not graph.is_point_solid(edge):
					var pt=to_point(edge)
					if pt.distance_squared_to(p)<best.distance_squared_to(p): best=pt
		if best!=Vector2.INF: return best
	return START

func clear(a:Vector2,b:Vector2) -> bool:
	var count=ceili(a.distance_to(b)/6.)
	for j in range(1,count+1):
		if not passable(a.lerp(b,float(j)/count)): return false
	return true

func path(a:Vector2,b:Vector2) -> PackedVector2Array:
	var goal=nearest(b)
	var origin=nearest(a)
	if clear(origin,goal) and origin.distance_to(goal)<540.:
		return PackedVector2Array([goal])
	var pts=graph.get_point_path(to_cell(origin),to_cell(goal))
	if not pts.size(): return PackedVector2Array()
	var out=PackedVector2Array()
	var last=origin
	var i=0
	while i<pts.size():
		var j=mini(i+13,pts.size()-1)
		while j>i and not clear(last,pts[j]): j-=1
		last=pts[j]
		out.append(last)
		i=j+1
	if out[-1].distance_to(goal)>1: out.append(goal)
	return out

func zone(p:Vector2) -> int:
	if p.x>river_x(p.y): return 4 if p.y<2620. else 3
	if p.y<1870. and p.x>1430.: return 2
	return 1 if p.x>2800. or (p.y>2750. and p.x>1730.) else 0

func stop_box(center:Vector2,size:Vector2,blocked=true):
	var lo=to_cell(center-size*.5)
	var hi=to_cell(center+size*.5)
	graph.fill_solid_region(Rect2i(lo,hi-lo+Vector2i.ONE),blocked)

func object(id:String,p:Vector2,width:float,foot=Vector2.ZERO,tint=Color.WHITE,mirror=false):
	var entry={"type":id,"p":p,"width":width,"tint":tint,"mirror":mirror,"key":""}
	if foot.x>0: stop_box(p-Vector2(0,foot.y*.5-10.),foot)
	things.append(entry)
	return entry

func spot(tag:String,label:String,item:Dictionary,stand:Vector2,desc:String):
	var info={"key":tag,"name":label,"p":stand,"item":item,"desc":desc}
	item.key=tag
	spots.append(info)
	index[tag]=info
	return item

func place(kind,id,label,x,y,width,foot,desc,shift=Vector2(0,56)):
	var p=Vector2(x,y)
	var entry=object(kind,p,width,foot)
	spot(id,label,entry,p+shift,desc)
	return entry

func set_cart(on:bool):
	if on==cart_in: return
	stop_box(CART-Vector2(0,30),Vector2(144,72),on)
	cart_in=on





# Top, middle, and lower lanes join at real stairs. No entry in this table is
# a scene-change trigger. The stand point is the reachable side of a building.
func layout():
	place("wine","inn","青溪客栈",3420,2290,1050,Vector2(983,300),"歇脚、听渡口的消息",Vector2(68,82))
	place("tea","stall","茶摊",2750,2845,369,Vector2(280,100),"饮茶恢复气血",Vector2(6,79))
	place("table","table","路边茶桌",2960,2845,131,Vector2(109,59),"坐下喝茶")
	place("pharm","drug","济世堂",2250,2220,839,Vector2(776,228),"买药与问诊",Vector2(-92,68))
	place("hall","hall","长风镖局",1180,2186,832,Vector2(736,232),"打听镖讯、谋一份差事")
	place("well","well","老井",922,2874,168,Vector2(125,99),"汲水解渴")
	place("umbrella","market","行商",1900,2805,296,Vector2(235,91),"买一份金疮药")
	place("goods","cargo","渡口货堆",2470,3131,129,Vector2(108,74),"帮船家卸货赚取盘缠",Vector2(85,-4))
	place("pier","dock","青溪码头",2040,3328,400,Vector2.ZERO,"找船家接活或候镖",Vector2(-31,-189))
	place("estate","home","林下人家",1048,1220,794,Vector2(740,218),"上门拜访",Vector2(-150,72))
	place("hall","shrine","松风小院",2860,3980,630,Vector2(560,182),"在院前参悟剑法")
	place("inn","teahouse","西市酒家",975,3810,594,Vector2(524,193),"歇脚听闻")
	place("cottage","clinic","回春医庐",6410,3310,580,Vector2(509,198),"购药、帮诊、调息")
	place("drug","pharmacy","山中药铺",7150,3450,471,Vector2(421,158),"买一份金疮药")
	place("well","spring","山泉",5970,3600,154,Vector2(124,64),"临泉吐纳")
	place("fort","fort","赤沙寨门",6750,1194,1012,Vector2(939,245),"黑市与寨中见闻")
	place("tea","black","山寨黑市",7330,1490,295,Vector2(245,115),"查看黑市药价")
	place("table","bamboo","竹下棋局",3000,1080,167,Vector2(148,71),"在林间参悟流云剑")
	place("goods","cache","遗落的行囊",1615,4050,100,Vector2(80,60),"查看旧行囊")
	place("goods","treasure","石间木箱",7520,855,114,Vector2(92,44),"把木箱打开")
	place("bush","plant1","白芷",2530,1320,114,Vector2.ZERO,"采集药草")
	place("bush","plant2","山参",3540,995,120,Vector2.ZERO,"采集药草")
	place("bush","plant3","金银花",6180,3630,122,Vector2.ZERO,"采集药草")
	place("bush","plant4","益母草",6860,4000,152,Vector2.ZERO,"采集药草")
	place("sign","road1","东街路牌",4190,2800,80,Vector2(42,33),"西至青溪镇，东过桥抵医谷")
	place("sign","road2","过桥岔路",5360,2770,94,Vector2(38,36),"北上赤沙寨，南去回春谷")
	place("sign","road3","入林小径",1690,1970,95,Vector2(47,34),"从镖局东巷北上听竹林")
	place("sign","road4","南桥路牌",4220,4460,93,Vector2(39,41),"过南桥可抵回春谷")
	place("sign","road5","林口路牌",4130,1480,94,Vector2(44,37),"西北听竹林，往南青溪渡")
	# Buildings behind the lane and small courtyards frame a path. The
	# courtyard alleys remain open on both sides.
	for item in [
		["estate",3375,1760,848,757,200],["cottage",2197,1600,444,388,128],
		["courthouse",1665,688,636,538,166],["drug",4170,1830,421,366,119],
		["house",860,1660,410,365,121],["cottage",477,2250,392,316,110],
		["house",560,2930,461,389,132],["house",1430,3710,347,272,114],
		["estate",1900,4000,907,824,238],["house",3360,4100,381,341,136],
		["gate",2750,1980,342,0,0],["gate",1455,2935,350,0,0],
		["pennants",1915,2350,422,0,0],["pennants",1185,3180,440,0,0],
		["umbrella",1170,2840,282,237,94],["stall",2245,2850,196,152,78],
		["altar",6150,1210,385,339,107],["altar",7437,1110,408,368,97],
		["hut",7020,3060,375,314,126],["estate",6670,2090,895,820,189],
		["gate",5660,3040,292,0,0],["house",7420,4050,433,383,153],
		["well",2450,1370,124,93,60],["hut",2010,1110,468,383,125],
		["gate",3170,626,421,0,0],["hut",5990,4180,375,336,124]]:
		var code=item[0]
		var p=Vector2(item[1],item[2])
		object(code,p,item[3],Vector2(item[4],item[5]))
		if code=="gate" or code=="pennants":
			for side in [-1,1]: stop_box(p+Vector2(item[3]*(.287 if code=="gate" else .41)*side,0),Vector2(41,36))
	for x in STAIRS: object("steps",Vector2(x,ROAD_BOTTOM),1360.)
	for part in [[849,175],[2375,210],[4035,430]]:
		object("ledge",Vector2(part[0],ROAD_BOTTOM),part[1])
	# Quay face appears *below* the walkable edge. A continuous strip
	# supports the planks even when the camera crosses the river.
	for x in [2070,2740,3410,4080]:
		object("quay",Vector2(x,QUAY),676)
	for i in 4: object("reeds",Vector2(2018+669*i,3810+52*sin((2018+669*i)*.007)),700)
	for boat in [[2160,3520,430],[2410,3390,292],[3720,3440,515],[4492,3620,330],[4690,2380,247],[4905,1350,246]]:
		object("sampan" if boat[0] in [3910,2160,4905] else "boat",Vector2(boat[0],boat[1]),boat[2],Vector2.ZERO,Color.WHITE,boat[0]==2160)
	for xy in [[790,3220],[1010,3240],[1220,3210],[1600,3200],[1850,1770],[2044,1770],[3630,4000],[5520,4140],[5710,4136],[6110,3360],[6860,3330],[7010,1300],[7270,1245],[5830,1140],[6050,1180],[7350,3230]]:
		object("rail",Vector2(xy[0],xy[1]),180,Vector2(151,23))
	for item in [
		["willow",2480,3180,425],["willow",4310,3220,322],["maple",4090,2390,308],
		["willow",2700,2450,358],["gold",2792,2190,344],["pine",3795,1970,310],
		["camphor",3080,1940,402],["maple",2950,2270,220],["camphor",900,3120,338],
		["gold",1900,3200,332],["maple",2330,3210,276],["willow",4180,4030,312],
		["maple",2750,3870,406],["willow",5150,3270,370],["camphor",5200,2520,342],
		["maple",1320,2340,230],["camphor",1900,2130,259],["willow",470,2580,353],
		["pine",4270,2040,343],["willow",2300,3930,389],["willow",4130,4520,423],
		["peach",6720,3410,346],["peach",5960,3380,410],["peach",6870,3750,316],
		["pine",6410,1250,297],["pine",7110,1360,260],["camphor",6060,1510,325],
		["canes",3320,1020,359],["canes",2830,1000,345],["canes",2190,1280,303],
		["canes",3820,1420,323],["bamboo",3170,1510,254],["pine",2780,1490,332]]:
		object(item[0],Vector2(item[1],item[2]),item[3],Vector2(item[3]*.14,57),Color.WHITE,rng.randf()>.5)
	for item in [
		["jar",2930,2789,107],["jar",3560,2780,97],["bush",3460,2775,119],
		["bush",2990,2800,112],["goods",3660,2440,83],["bush",3710,2430,113],
		["table",2950,2390,137],["goods",2660,2340,102],["jar",1930,2280,95],
		["lion",765,2260,108],["lion",1580,2200,101],["jar",2350,2810,119],
		["goods",2140,3140,104],["goods",2300,3120,87],["goods",4380,3120,107],
		["goods",2220,4050,95],["jar",3310,4030,128],["table",800,3920,140],
		["goods",6890,1260,106],["goods",7010,1350,129],["jar",6110,3470,95],
		["table",6690,3520,129],["jar",7370,3520,100],["goods",7320,4200,95],
		["goods",2840,1140,74],["jar",3110,1010,81],["lion",6065,2170,113]]:
		object(item[0],Vector2(item[1],item[2]),item[3],Vector2(65,45) if item[0]!="bush" else Vector2.ZERO)
	for n in 53:
		var p=Vector2(rng.randf_range(680,4180),[2285,2760,3175][n%3]+rng.randf_range(-14,9))
		if minf(absf(p.x-3150),absf(p.x-1600))<202: continue
		if p.y<2400 and absf(p.x-3480)<150: continue
		if p.y>3060 and p.x>2660: continue
		object("bush",p,rng.randf_range(37,97),Vector2.ZERO,Color("cfc990"),n%2==0)

func forest():
	# Plant copses together, not in evenly spaced rows. Keep a verge beside
	# roads and clear silhouettes at junctions and gathering spots.
	var reserved=[]
	for s in spots:
		reserved.append(Rect2(s.p-Vector2(s.item.width*.55+70,126),Vector2(s.item.width*1.1+140,243)))
	var taken={}
	for item in things: taken[Vector2i(item.p/157)]=true
	for n in 2950:
		var pt=Vector2(rng.randf_range(0,SIZE.x),rng.randf_range(0,SIZE.y))
		var tile=Vector2i(pt/157.)
		if taken.has(tile): continue
		var edge=minf(minf(pt.x,SIZE.x-pt.x),minf(pt.y,SIZE.y-pt.y))
		var m=mask.get_pixelv(to_cell(pt))
		if m.b>.28 or m.r>.04: continue
		if pt.x>2990 and pt.x<3940 and pt.y>3710 and pt.y<4080: continue
		if pt.x>510 and pt.x<4550 and pt.y>2050 and pt.y<3190: continue
		var protected=false
		for box in reserved:
			if box.has_point(pt):
				protected=true
				break
		if protected: continue
		var group=zone(pt)
		var kind
		var grove=sin(pt.x*.0032+pt.y*.0055)+.63*sin(pt.y*.012)+.42*cos(pt.x*.006)
		var variegated=rng.randf()
		if m.b>.01 or absf(absf(pt.x-river_x(pt.y))-river_width(pt.y))<98:
			kind="willow" if variegated<.46 else "bush"
		elif group==2:
			kind="canes" if variegated<.54 else "bamboo" if variegated<.79 else "pine"
		elif group==3 and grove>.03: kind="peach" if variegated<.67 else "camphor"
		elif group==4: kind="stone" if grove>0 else ("pine" if variegated<.6 else "gold")
		elif grove>.24: kind="camphor" if variegated<.61 else "maple"
		else: kind="gold" if variegated<.48 else "pine"
		if edge>305 and grove<-.36: kind="stone" if variegated<.32 else "bush"
		var wide=rng.randf_range(176,360) if edge>305 else rng.randf_range(334,558)
		if kind=="bush": wide*=.37
		if kind=="stone" and edge>305: wide*=.68
		var foot=Vector2.ZERO
		if kind!="bush":
			foot=Vector2(wide*.18,wide*.17)
			if kind=="stone": foot=Vector2(wide*.64,wide*.28)
		var tone=Color.WHITE.darkened(rng.randf_range(0.,.105))
		object(kind,pt,wide,foot,tone,rng.randf()>.5)
		taken[tile]=true
	for n in 920:
		var p=Vector2(rng.randf_range(120,SIZE.x-120),rng.randf_range(90,SIZE.y-50))
		var m=mask.get_pixelv(to_cell(p))
		if m.r>.48 or m.b>.33: continue
		object("bush",p,rng.randf_range(35,93),Vector2.ZERO,Color("cbd6b1"),rng.randf()>.5)

