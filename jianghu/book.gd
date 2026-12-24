extends Node2D
## Overlay painted at 1600×900. Hit rectangles are rebuilt with each page.
const FACE=preload("res://art/reference.png")
const BRUSH=preload("res://fonts/brush.ttf")
const BODY=preload("res://fonts/noto.ttf")

const INK=Color("292520")
const RED=Color("993c2c")
const TEA=Color("746149")
const JADE=Color("365d50")
const MILK=Color("fff3d7")
const GOLD=Color("d8b477")
const PALE=Color("ebdabb")
const PAPER=Color("f1e4c9")
const DARK=Color("252622f1")
const NIGHT=Color("101713aa")
const FINE=Color("a28b61")
var g
var hits=[]
var shortcuts=[]
var font=FontVariation.new()
var w
var c
var d
var mouse

func _ready():
	font.base_font=BODY
	font.variation_opentype={0x77676874:530}

func txt(x,y,s,size=21,color=INK,brush=false,align=0,edge=0):
	var f=BRUSH if brush else font
	var p=Vector2(round(x),round(y))
	if align: p.x-=round(f.get_string_size(str(s),HORIZONTAL_ALIGNMENT_LEFT,-1,size).x*align)
	if edge:
		draw_string_outline(f,p,str(s),HORIZONTAL_ALIGNMENT_LEFT,-1,size,edge,Color("1d201ecf"))
	draw_string(f,p,str(s),HORIZONTAL_ALIGNMENT_LEFT,-1,size,color)

func mid(x,y,s,size=21,color=INK,brush=false):
	txt(x,y,s,size,color,brush,.5)

func rect(x,y,b,h,color):
	draw_rect(Rect2(x,y,b,h),color)

func line(x,y,b,col=FINE):
	draw_line(Vector2(x,y),Vector2(x+b,y),col,1.2,true)

func paper(x,y,b,h):
	rect(x+7,y+9,b,h,Color("1816116f"))
	rect(x,y,b,h,PAPER)
	draw_rect(Rect2(x,y,b,h),INK,false,2.0)
	draw_rect(Rect2(x+8,y+8,b-16,h-16),FINE,false,1.25)
	for a in [x+9,x+b-9]:
		for f in [y+9,y+h-9]:
			draw_circle(Vector2(a,f),3,RED)
	for i in 40:
		line(x+18+fmod(i*547,b-66),y+15+fmod(i*211,h-36),22,Color("92826210"))

func stroke(x,y,b,h,col):
	# Thick centre, fine taper and dry bristle ends.
	var pts=PackedVector2Array()
	for i in 32:
		var u=float(i)/31.
		var bend=sin(i*2.1)*minf(1.1,h*.066)
		pts.append(Vector2(x+b*u,y+bend+h*(.034*u+.082*pow(u,7))))
	for i in range(31,-1,-1):
		var u=float(i)/31.
		pts.append(Vector2(x+b*u,y+h*(.996-.098*pow(u,6))+minf(1.3,h*.073)*cos(i*2.3)))
	draw_colored_polygon(pts,col)
	for i in 19:
		var v=(i+.5)/19.
		var left=sin(v*PI)*(.56+.44*sin(i*15.71+.5))
		var right=sin(v*PI)*(.63+.36*cos(i*5.98+2.))
		var len1=minf(h*.13,10.)+3.
		var width=h/19.+.6
		draw_line(Vector2(x-1.-left*len1,y+h*v),Vector2(x+2,y+h*v),col,width,true)
		var yy=y+h*(.125+v*.748)
		draw_line(Vector2(x+b-1,yy),Vector2(x+b+1.+right*len1,yy),Color(col,col.a*.86),width*.82,true)

func register(r,tag):
	hits.append([r,tag])
	return r.has_point(mouse)

func btn(x,y,b,h,title,tag,primary=false,key=false):
	var hover=register(Rect2(x,y,b,h),tag)
	var clr=RED if primary else JADE
	if hover: clr=clr.lightened(.13)
	rect(x,y,b,h,clr if primary or hover else Color("e3d1ad"))
	draw_rect(Rect2(x,y,b,h),clr if primary or hover else FINE,false,1.3)
	var fg=MILK if primary or hover else INK
	if key:
		shortcuts.append(tag)
		mid(x+19,y+h*.5+7,str(shortcuts.size()),18,fg)
		rect(x+36,y+10,1,h-20,Color(fg,.42))
	mid(x+b*.5+(15 if key else 0),y+h*.5+8,title,21,fg)

func action(x,y,b,title,detail,tag,primary=false):
	var hot=register(Rect2(x,y,b,78),tag)
	shortcuts.append(tag)
	rect(x,y,b,78,RED if hot else (Color("e1cda6") if primary else Color("ebdcc0")))
	line(x,y+78,b,Color("b29e7c"))
	draw_circle(Vector2(x+34,y+39),16,MILK if hot else RED if primary else JADE)
	mid(x+34,y+46,str(shortcuts.size()),18,RED if hot else MILK)
	txt(x+69,y+32,title,28,MILK if hot else (RED if primary else INK),true)
	txt(x+69,y+61,detail,18,PALE if hot else TEA)

func head(title,sub="",x=352,y=133,b=896,h=634):
	paper(x,y,b,h)
	txt(x+45,y+73,title,46,INK,true)
	if sub!="": txt(x+45,y+113,sub,20,TEA)
	line(x+44,y+135,b-88)
	var close=register(Rect2(x+b-119,y+29,94,46),"back")
	txt(x+b-39,y+60,"收起  Esc",18,RED if close else TEA,false,1)

func bars():
	var hero=c.hero
	var hp=float(hero.hp)/hero.max
	var qi=hero.qi/hero.qmax
	stroke(50,43,339,24,Color("171816ed"))
	if hp>0.01: stroke(55,48,327*hp,14,Color("b9402c"))
	stroke(50,79,267,19,Color("1c211eea"))
	if qi>.015: stroke(55,83,255*qi,11,Color("539688"))
	txt(50,129,"沈行舟    %d / %d    ·    金疮药 %d" % [hero.hp,hero.max,d.potions],18,MILK,false,0,5)
	if c.foe:
		txt(51,159,"真气    %d / %d     ·    %s" % [hero.qi,hero.qmax,"长春功" if c.style==0 else "凌虚诀"],19,MILK,false,0,5)
		battle_header()
	else:
		txt(51,157,"%d 文    ·    %s" % [d.silver,w.date()],18,MILK,false,0,5)
	var loc=w.PLACES[d.place]
	for i in loc.length():
		var x=1519
		var y=81+i*57
		var p=Vector2(x-26,y)
		draw_string_outline(BRUSH,p,loc[i],HORIZONTAL_ALIGNMENT_LEFT,-1,55,6,Color("f6eacacc"))
		draw_string(BRUSH,p,loc[i],HORIZONTAL_ALIGNMENT_LEFT,-1,55,INK)
	var sy=223
	rect(1502,sy,35,36,RED)
	draw_rect(Rect2(1505,sy+3,29,30),PALE,false,1)
	mid(1519,sy+27,"秋",23,MILK,true)

func strip():
	if c.foe: turn_strip()

func page_event():
	var ev=d.event
	head("青溪渡  ·  一趟药镖","%s拦住了%s的药车。再过%d个时辰，双方就会自行分出胜负。" % [w.NAMES[ev.bandit],w.NAMES[ev.guard],ev.until-d.tick],352,104,896,692)
	action(398,257,804,"拔剑护镖","迎战赤沙帮 %d 人，击退对方或撑过六回合。酬银至少 55 文。" % w.escort_party(0).size(),"escort",true)
	action(398,343,804,"截下药车","迎战长风镖局 %d 人，得手至少分 72 文。镇上的药会更贵。" % w.escort_party(1).size(),"raid")
	action(398,429,804,"带镖绕行竹林","走山径避开刀兵，耗时三个时辰，酬银至少 26 文。","detour")
	action(398,515,804,"静观其变","等到这趟镖结束。双方人手、武艺和势力会左右胜负。","wait")
	var ok=d.people[ev.bandit].bond>=4 or d.silver>=40
	if ok: action(398,601,804,"请对方让路","有旧交可免礼钱。否则拿出 40 文打点，收取绕行酬银。","settle")
	mid(800,746,"选择一项或按数字键   ·   Esc 离开，仍可自由行动",19,TEA)

func page_local():
	var nav=g.nav
	var here=nav.near()
	head(w.PLACES[d.place]+"  ·  行止","选择去处后沿路步行。也可直接点击场景中的店铺和人物。",352,95,896,708)
	var options=[["hall","drug","inn"],["inn","dock","cargo"],["bamboo","plant1","spring"],["clinic","pharmacy","spring"],["fort","black","cache"]][d.place]
	var y=247
	if w.active():
		action(398,y,804,"去找药车","青溪渡的劫镖尚未了结，余 %d 个时辰。" % (d.event.until-d.tick),"walk:caravan",true)
	else: action(398,y,804,"去码头候镖","沿石板街走到码头，询问下一趟药车。","walk:dock",true)
	for i in options.size():
		var key=options[i]
		if not nav.present(key): key="road3" if key=="plant1" else "road2"
		action(398,y+85*(i+1),804,nav.name_for(key),nav.area.index[key].desc,"walk:"+key)
	btn(398,619,242,49,"原地歇息","rest")
	btn(676,619,242,49,"过一日","day")
	btn(954,619,242,49,"过七日","week")
	mid(800,737,"走近后按 E 交互   ·   右键中止行走   ·   M 查看全图",20,TEA)

func page_service():
	var title=g.nav.name_for(g.service)
	head(title,"%s   ·   %s   ·   盘缠 %d 文   ·   金疮药 %d 份" % [w.PLACES[d.place],w.date(),d.silver,d.potions],385,179,830,542)
	var options=g.services()
	for i in options.size():
		var o=options[i]
		action(430,344+i*87,740,o[1],o[2],o[0],i==0)
	btn(667,635,266,54,"继续走动","back")

func page_talk():
	var p=d.people[g.talk_id]
	head(p.name+"  ·  "+w.ROLES[p.id],w.GROUPS[p.f]+"    /    "+p.job+"    /    交情  %d    /    武艺  %d" % [p.bond,p.skill],352,180,896,540)
	var saying=["这条路走得安稳，药才送得到病人手上。","水道换了主人，过船就得换一套规矩。","缺药的时候，竹林里的一株草也能救命。"][p.f]
	if p.inj>0: saying="这趟镖吃了亏，伤势还要养上些时日。"
	elif p.bond>=4: saying="上回承你照拂。今日我也有一份心意。"
	elif p.bond<0: saying="上回渡口那笔账，我还记得。"
	mid(800,382,"「"+saying+"」",28,INK,true)
	mid(800,444,"渡口由%s把守，镇上一份药卖%d文。" % [w.GROUPS[d.owner],w.town_price()],20,TEA)
	btn(404,502,379,62,"请茶   ·   8 文，交情 +2","tea",true,true)
	if p.f!=2 and not p.inj: btn(812,502,379,62,"邀他切磋","duel",false,true)
	else: btn(812,502,379,62,"在当地歇息","rest",false,true)
	mid(800,638,"交情达到四点，茶叙可获赠药或剑术指点。",19,TEA)

func page_skill():
	var stats=w.attributes()
	var mode=w.style()
	head("沈行舟  ·  武学","气血  %d / %d      真气  %d / %d      身法  %d      闪避  %d%%      招架  %d%%      会心  %d%%" % [d.hp,w.hp_max(),d.qi,w.qi_max(),stats.speed,stats.dodge,stats.parry,stats.crit],328,81,944,738)
	var benefit="每次出手前恢复 %d 气血、%d 真气。" % [stats.breath,stats.regen] if mode==0 else "身法 +4、闪避 +7%%，入场多一层剑势，每次回气 %d。" % stats.regen
	for i in 2:
		var y=244+i*166
		var level=[d.sword,d.inner][i]
		var points=[d.xp,d.focus][i]
		txt(381,y+29,["流云剑",["长春功","凌虚诀"][mode]][i],34,RED if i==0 else JADE,true)
		txt(516,y+28,"第%d重" % level,22)
		txt(382,y+76,["剑招积累剑势，满三层可施展长虹贯日。",benefit][i],20)
		txt(382,y+112,["在听竹林练剑，身法、招架与剑招威力提升更快","在回春谷调息，内功精进更快"][i],18,TEA)
		rect(382,y+135,460,7,Color("cbbb9c"))
		rect(382,y+135,460*(1. if level>=8 else float(points)/(level+3)),7,JADE)
		txt(875,y+144,"圆满" if level>=8 else "%d / %d" % [points,level+3],18,TEA)
		if level<8: btn(985,y+42,224,57,["练剑","调息"][i],true,true)
	line(380,582,840)
	txt(381,635,"切换心法",30,INK,true)
	txt(382,675,"凌虚诀先发制人，长春功擅长持久。两门心法共用内功修为。",18,TEA)
	btn(970,606,240,50,"换用"+("凌虚诀" if mode==0 else "长春功"),"style")
	mid(800,756,"修炼一次需两个时辰。切换心法不消耗时间。",19,TEA)

func page_map():
	var land=g.land
	var area=g.nav.area
	var hero=land.to_screen(area.surface(c.hero.p))
	var labels=[Vector2(1660,1940),Vector2(3610,2250),Vector2(3050,677),Vector2(6480,2900),Vector2(6750,855)]
	for i in 5:
		var pos=land.view.point(labels[i])
		pos.y=clampf(pos.y,90.,754.)
		if pos.x>=1155: pos.y=maxf(pos.y,140.)
		if pos.distance_to(hero-Vector2(0,45))<109: pos.y+=106
		var r=Rect2(pos-Vector2(59,26),Vector2(118,45))
		var over=register(r,"go"+str(i))
		stroke(r.position.x,r.position.y,118,45,RED if over else DARK)
		mid(pos.x,pos.y+6,w.PLACES[i],28,MILK,true)
	if w.active():
		var p=land.view.point(area.CART)
		p+=Vector2(98,-47) if p.distance_to(hero-Vector2(0,24))>80 else Vector2(99,-84)
		var r=Rect2(p-Vector2(60,24),Vector2(120,42))
		register(r,"walk:caravan")
		stroke(r.position.x,r.position.y,120,42,RED)
		mid(p.x,p.y+6,"渡口劫镖",23,MILK,true)
		draw_line(p+Vector2(-44,17),land.to_screen(area.CART),Color("a0422691"),1.55,true)
	for s in area.spots:
		if not g.nav.present(s.key): continue
		var p=land.to_screen(s.anchor)
		if not Rect2(32,106,1521,678).has_point(p): continue
		if land.hovering==s.key or (s.key==land.current and p.distance_to(hero)>62):
			label_at(p-Vector2(0,34),s.name,true,true)
	for a in g.actors:
		if (land.hovering==a.key or Input.is_key_pressed(KEY_ALT)) and a.key!="caravan":
			label_at(land.to_screen(area.surface(a.p))-Vector2(0,77),w.NAMES[a.n],true,true)
	var y=hero.y-land.hero_size()*487*land.zoom-11+3*sin(g.time*4.)
	var arrow=PackedVector2Array([Vector2(hero.x-9,y-11),Vector2(hero.x+9,y-11),Vector2(hero.x,y+3)])
	draw_colored_polygon(arrow,Color("b13621"))
	arrow.append(arrow[0])
	draw_polyline(arrow,MILK,1.6,true)
	stroke(33,25,339,79,DARK)
	txt(55,61,"沈行舟",28,MILK,true)
	txt(173,59,"%d 文  ·  %s" % [d.silver,w.HOURS[d.tick%12]+"时"],18,PALE)
	rect(56,74,268,9,Color("79594b"))
	rect(56,74,268.*c.hero.hp/c.hero.max,9,Color("d1593f"))
	stroke(1244,28,306,64,DARK)
	txt(1265,70,w.PLACES[d.place],29,MILK,true)
	if register(Rect2(1364,30,178,61),"map"): rect(1365,37,165,45,RED)
	txt(1391,68,"M  拉近视野",19,GOLD)
	if land.current!="":
		stroke(41,807,329,59,DARK)
		register(Rect2(40,799,339,76),"interact")
		txt(65,845,"E   "+g.nav.name_for(land.current),26,MILK,true)
	elif g.nav.path.size():
		stroke(40,809,395,55,DARK)
		txt(64,843,"前往"+(g.nav.goal_name if g.nav.goal_name!="" else "标记处")+"    ·   右键停步",19,MILK)
	else:
		stroke(38,808,673,56,DARK)
		txt(61,843,"WASD 或左键走路    ·    Shift 快走    ·    E 交互    ·    滚轮缩放",19,MILK)
	short_menu()

func short_menu():
	stroke(972,812,576,57,DARK)
	for i in 4:
		var x=988+138*i
		var over=register(Rect2(x,816,126,48),["local","skills","history","pause"][i])
		if over: rect(x,820,125,41,RED)
		txt(x+9,847,["Tab","C","J","Esc"][i],17,GOLD)
		txt(x+47,850,["行止","武学","江湖志","选单"][i],22,MILK,true)
func page_history():
	head("江湖志","青溪镇余药 %d 份    ·    单价 %d 文    ·    渡口驻守  %s    ·    已结 %d 趟镖" % [d.stock,w.town_price(),w.GROUPS[d.owner],d.last],213,68,1174,764)
	btn(1042,100,194,53,"人物与势力","people",true)
	for j in 10:
		var idx=g.pages*10+j
		if idx>=d.news.size(): break
		var y=252+j*49
		var item=d.news[idx]
		txt(266,y,item[0],18,RED)
		txt(444,y,item[1],20,INK)
		line(265,y+17,1062,Color("ac906350"))
	if g.pages>0: btn(262,737,140,51,"较新","prev")
	if (g.pages+1)*10<d.news.size(): btn(416,737,140,51,"更早","more")
	btn(785,737,156,51,"过一日","day")
	btn(956,737,160,51,"过七日","week")
	btn(1132,737,201,51,"舆图","map",true)

func page_people():
	head("人物与势力","点击姓名沿路寻人，走近后交谈。受伤者会前往回春谷。",164,51,1272,797)
	btn(1109,88,181,53,"江湖志","history",true)
	for f in 3:
		var x=204+f*406
		var color=[JADE,RED,TEA][f]
		txt(x,248,w.GROUPS[f],35,color,true)
		txt(x,291,"势力 %d    ·    声望 %+d" % [d.power[f],d.rep[f]],19,TEA)
		rect(x,309,345,6,Color("d0bd9b"))
		rect(x,309,d.power[f]*3.45,6,color)
		for k in 4:
			var person=d.people[f*4+k]
			var y=355+k*116
			var here=person.place==d.place
			if register(Rect2(x,y-19,357,105),"talk:"+str(person.id)): rect(x-4,y-19,357,105,Color("e0ccab"))
			txt(x+5,y+9,person.name,28,INK,true)
			txt(x+123,y+7,w.ROLES[person.id]+"   ·   交情 %+d" % person.bond,17,TEA)
			txt(x+5,y+42,w.PLACES[person.place]+"    "+person.job+("  ›" if here else ""),19,RED if here else JADE)
			txt(x+5,y+73,"武艺 %d    ·    盘缠 %d 文    ·    %s" % [person.skill,person.cash,"伤余%d时辰" % person.inj if person.inj else "安好"],17,TEA)
			line(x,y+89,344,Color("c7b289"))

func page_pause():
	head("剑隐千山  ·  江湖人生","%s    /    %s    /    在此停笔，江湖时辰暂停。" % [w.PLACES[d.place],w.date()],345,75,910,750)
	if c.foe:
		btn(392,231,393,57,"继续交手","back",true)
		btn(811,231,393,57,"撤出交手" if c.result=="" else "查看结果","retreat")
		mid(800,337,"撤退会放弃这次目标。战中退出，再次启动将回到交手前。",19,RED)
	else:
		btn(392,231,251,57,"继续游历","back",true)
		btn(665,231,251,57,"手动存档   F5","save")
		btn(938,231,266,57,"读取手存   F9","load")
		btn(392,309,251,57,"新建游戏","new")
		btn(665,309,251,57,("恢复原速" if g.speed==3 else "三倍时流"),"speed")
		btn(938,309,266,57,"江湖人物","people")
	line(394,402,808)
	txt(398,458,"行走江湖",31,RED,true)
	txt(398,501,"WASD 或左键走动    ·    E 交互    ·    M 地图    ·    Tab 行止    ·    C 武学    ·    J 江湖志",19)
	txt(398,545,"交手按 1 至 6 选招    ·    Tab 切换目标    ·    T 自动或接管    ·    V 加速    ·    J 战报",19)
	txt(398,589,"Shift 快走   ·   鼠标滚轮缩放   ·   右键取消路线   ·   R 用药   ·   F11 全屏",19)
	txt(398,635,"探索每 36 秒过一个时辰，交手、菜单暂停。自动与手动存档分开保存。",18,TEA)
	btn(394,698,240,53,"打开声音" if g.muted else "静音","mute")
	btn(948,698,252,53,"退出游戏","exit")

func modal():
	match g.screen:
		"battle_log": show_log()
		"service": page_service()
		"history": page_history()
		"people": page_people()
		"skills": page_skill()
		"event": page_event()
		"local": page_local()
		"talk": page_talk()
		"pause": page_pause()
		"new":
			head("重入江湖","新建游戏会重置自动进度，保留你按 F5 写下的手动存档。",410,278,780,345)
			btn(465,484,310,66,"取消","pause")
			btn(822,484,310,66,"新建游戏","reset",true)
		"result":
			head(g.battle_message,"%s    ·    镇上药价 %d 文    ·    盘缠 %d 文" % [w.date(),w.town_price(),d.silver],361,188,878,524)
			var parts=g.battle_detail.split("。",false)
			for j in mini(3,parts.size()):
				mid(800,389+j*38,parts[j]+"。",22,INK)
			mid(800,501,g.text,24,JADE,true)
			mid(800,545,g.battle_stats,18,TEA)
			btn(420,578,246,65,"继续游历   E","back",true)
			btn(677,578,246,65,"回看战报","battle_log")
			btn(934,578,246,65,"查看江湖志","history")

func _draw():
	hits.clear()
	shortcuts.clear()
	w=g.w
	c=g.c
	d=w.d
	mouse=get_local_mouse_position()
	if c.hero.is_empty(): return
	if g.screen=="":
		if c.foe:
			bars()
			strip()
		elif g.land.macro: page_map()
		else: paint_world()
	else:
		rect(0,0,1600,900,NIGHT)
		modal()
	if not c.foe and g.toast_left>0 and g.screen!="result" and (g.screen=="" or g.toast_left>2.75):
		var b=font.get_string_size(g.toast,HORIZONTAL_ALIGNMENT_LEFT,-1,20).x+90
		var y=89 if g.screen=="" else 825
		stroke((1600-b)/2,y-33,b,48,DARK)
		mid(800,y,g.toast,20,MILK)
	if g.save_error:
		txt(800,33,"未能保存，请检查磁盘空间",19,MILK,false,.5,4)
	if g.fade>0: rect(0,0,1600,900,Color(.9,.83,.67,g.fade*2.3))



func show_log():
	var rows=c.notes if c.foe else g.battle_log
	head("过招录","按出手先后记下最近二十招，最新一招在上。",286,66,1028,767)
	if not rows: mid(800,465,"尚未交手",39,TEA,true)
	for i in 10:
		var index=i+10*g.pages
		if index>=rows.size(): break
		var y=249+i*50
		txt(342,y,rows[index],21,JADE if "沈行舟使出" in rows[index] else INK)
		line(338,y+17,916,Color("ac906350"))
	if g.pages>0: btn(341,742,150,49,"较新","prev")
	if (g.pages+1)*10<rows.size(): btn(507,742,150,49,"更早","more")
	btn(994,742,250,49,"返回交手" if c.foe else "返回结果","resume_log",true)

func ink_btn(x,y,b,key,title,tag,active=false):
	var hot=register(Rect2(x,y,b,45),tag)
	stroke(x,y,b,45,RED if hot or active else DARK)
	txt(x+14,y+30,key,16,GOLD)
	txt(x+48,y+30,title,21,MILK,true)

func battle_header():
	var hero=c.hero
	txt(50,195,"剑势",20,MILK,false,0,4)
	for i in 3:
		var pt=Vector2(119+i*31,187)
		var vectors=[Vector2(0,-12),Vector2(9,0),Vector2(0,12),Vector2(-9,0)]
		draw_colored_polygon(PackedVector2Array(vectors.map(func(v):return pt+v)),INK)
		draw_colored_polygon(PackedVector2Array(vectors.map(func(v):return pt+.73*v)),GOLD if i<hero.focus else Color("6d6154"))
	if hero.focus==3: txt(211,195,"长虹贯日",21,Color("ffe1a2"),true,0,5)
	var x=514
	var width=183+143*c.order.size()
	stroke(x,27,width,78,DARK)
	mid(x+77,61,"第 %d 回合" % c.round_no,26,MILK,true)
	mid(x+77,87,["护镖  ·  %d / 6" % c.round_no,"截下药镖","以武会友"][c.role],15,PALE)
	for i in c.order.size():
		var u=c.units[c.order[i]]
		var here=i==c.turn
		var col=Color("bcb094") if i<c.turn or u.hp<=0 else MILK
		var left=x+166+143*i
		if here: stroke(left,40,116,52,RED)
		mid(left+58,74,u.name if u.hp>0 else "退场",23,col,true)
		if i<c.order.size()-1: mid(left+129,74,"›",24,GOLD)
	ink_btn(1361,356,173,"T","手动接管" if c.auto_play else "自动演武","auto",c.auto_play)
	ink_btn(1361,414,173,"V","恢复原速" if c.fast else "加快演出","fast",c.fast)
	ink_btn(1361,472,173,"J","过招录","battle_log")
	ink_btn(1361,530,173,"Esc","选单","pause")
	for idx in c.alive():
		var a=c.units[idx]
		var pp=a.home
		var x0=roundi(pp.x)-94
		var y0=roundi(pp.y-g.stage.factor(pp)*478)-67+(15 if a.assist else 0)
		var on=c.phase=="pick" and register(Rect2(x0,y0,188,pp.y-y0+18),"target:"+str(idx))
		if a.p.distance_to(a.home)>85 or c.phase=="done": continue
		var focused=c.target==idx
		var tone=RED if (focused and c.phase=="pick") or on else DARK
		stroke(x0,y0,187,50,tone)
		txt(x0+13,y0+27,a.name,21,MILK,true)
		txt(x0+173,y0+26,"%d/%d" % [a.hp,a.max],16,MILK,false,1)
		rect(x0+12,y0+35,161,5,Color("584737"))
		rect(x0+12,y0+35,161*a.hp/float(a.max),5,Color("efc996") if focused else Color("dd654e"))
		if a.mark:
			txt(x0+94,y0-9,"破绽",22,Color("fff2c2"),true,.5,5)
		if focused and c.phase=="pick":
			var mark=Vector2(pp.x,pp.y+5)
			draw_set_transform(mark,0,Vector2(1.,.24))
			draw_arc(Vector2.ZERO,66,0,TAU,52,Color("922e1ade"),5,true)
			draw_arc(Vector2.ZERO,71,.23,5.79,52,Color("ffe4a095"),2.2,true)
			draw_set_transform(Vector2.ZERO)

func turn_strip():
	var pick=c.phase=="pick" and not c.auto_play
	var hovering=-1
	rect(0,713,1600,187,Color("211f1bef"))
	line(0,714,1600,GOLD)
	line(0,719,1600,Color("a782536e"))
	for i in 6:
		var x=54+i*250
		var y=775
		var hot=pick and register(Rect2(x,y,237,101),"turn:"+str(i))
		if hot: hovering=i
		var locked=c.unavailable(i)!=""
		var selected=hot or (not pick and i==c.action)
		if not pick and i==c.action: locked=false
		var fill=RED if selected and not locked else (PAPER if pick and not locked else Color("4a443a"))
		var fg=MILK if selected and not locked else (INK if pick and not locked else Color("cdbf9f"))
		rect(x,y,237,101,fill)
		draw_rect(Rect2(x+4,y+4,229,93),GOLD if selected else FINE,false,1.0)
		var key_color=RED if pick and not locked and not hot else fg
		draw_circle(Vector2(x+34,y+35),15,key_color,false,1.55,true)
		mid(x+34,y+42,str(i+1),18,key_color)
		mid(x+141,y+46,c.ARTS[i],29,fg,true)
		var summary=["单体   ·   回气 20","三连   ·   耗气 24","全体   ·   耗气 32","绝招   ·   耗气 16","调息   ·   回气 45","疗伤   ·   余 %d 份" % d.potions][i]
		if i==3 and c.hero.focus<3 and c.action!=3: summary="绝招   ·   剑势 %d / 3" % c.hero.focus
		if i==4 and c.hero.wait>0 and c.action!=4: summary="还需 %d 次行动" % c.hero.wait
		mid(x+118,y+79,summary,18,fg)
	if pick:
		if hovering>=0:
			mid(800,755,c.detail(hovering),21,MILK)
		else:
			txt(57,755,"点选剑招或按 1 至 6",21,MILK)
			var switch_label="   ·   Tab 换人" if c.alive().size()>1 else ""
			mid(800,756,"目标   "+c.foe.name+switch_label,24,Color("edc889"),true)
			txt(1541,755,c.last_log if c.last_log!="" else "悬停查看招式效果",19,PALE,false,1)
	else:
		txt(57,755,"自动演武中" if c.auto_play else "行招中",19,PALE)
		var caption=c.message if c.phase=="ready" else c.units[c.current()].name+"   ·   "+c.message
		if c.phase=="pick": caption="择招"
		mid(800,757,caption,29,Color("f4d692"),true)
		txt(1541,755,c.last_log,18,PALE,false,1)


func label_at(p:Vector2,title:String,accent=false,small=false):
	var size=18 if small else 21
	var b=font.get_string_size(title,HORIZONTAL_ALIGNMENT_LEFT,-1,size).x+25
	var point=Vector2(p.x-b*.5,p.y-23)
	stroke(point.x,point.y,b,35 if small else 38,RED if accent else Color("2a281feb"))
	mid(p.x,p.y+3,title,size,MILK)


func portrait():
	var pos=Vector2(72,66)
	var shape=PackedVector2Array()
	var uvs=PackedVector2Array()
	for i in 60:
		var norm=Vector2.from_angle(i*TAU/60.)
		shape.append(pos+norm*43)
		uvs.append((Vector2(72.,56.)+norm*43.)/Vector2(FACE.get_size()))
	draw_circle(pos,47,Color("231e1be5"))
	draw_colored_polygon(shape,Color.WHITE,uvs,FACE)
	draw_arc(pos,43.5,0.,TAU,64,Color("ead2a5"),1.55,true)

func paint_world():
	var land=g.land
	var nav=g.nav
	var area=nav.area
	var key=land.hovering
	var near=land.current
	var frame=Rect2(125,100,1310,635)
	var alt=Input.is_key_pressed(KEY_ALT)
	for s in area.spots:
		if not nav.present(s.key): continue
		var where=land.marker(s.key)
		if not frame.has_point(where): continue
		var focused=s.key in [key,near]
		if focused or alt: label_at(where,s.name,focused,true)
		elif s.key.begins_with("plant") or s.key in ["cache","treasure"]:
			txt(where.x,where.y+9,"拾",19,Color("ffe5a2"),true,.5,4)
	for a in g.actors:
		var pos=land.to_screen(area.surface(a.p))-Vector2(0,151*land.view.scale_at(area.surface(a.p))*land.npc_scale())
		if frame.has_point(pos) and a.key!="caravan" and (key==a.key or near==a.key or alt):
			label_at(pos,d.people[a.n].name+" · "+d.people[a.n].job,near==a.key,true)
	if w.active():
		var ev=land.marker("caravan")-Vector2(0,19)
		if frame.has_point(ev):
			if near=="caravan" or key=="caravan" or alt:
				label_at(ev,"渡口劫镖",true)
			else: txt(ev.x,ev.y+10,"!",26,MILK,true,.5,5)
			register(Rect2(ev-Vector2(60,27),Vector2(120,44)),"walk:caravan")
		elif g.detour_id==0:
			var dir=(ev-Vector2(800,450)).normalized()
			var tip=Vector2(800,450)+dir*minf(691./maxf(absf(dir.x),.01),298./maxf(absf(dir.y),.01))
			if tip.x>1380 and tip.y<270: tip.y=270
			draw_circle(tip,19,Color("692c20da"))
			draw_colored_polygon(PackedVector2Array([tip+dir*12.,tip-dir*6.+dir.orthogonal()*8.,tip-dir*6.-dir.orthogonal()*8.]),MILK)
			register(Rect2(tip-Vector2(26,26),Vector2(52,52)),"walk:caravan")
	stroke(96,44,264,20,Color("2c2319ef"))
	stroke(96,75,213,16,Color("211e17e6"))
	if c.hero.hp>0: stroke(98,47,254.*c.hero.hp/c.hero.max,13,Color("b73f2c"))
	if c.hero.qi>1: stroke(98,78,202.*c.hero.qi/c.hero.qmax,9,Color("4e8e83"))
	portrait()
	var info=register(Rect2(25,23,337,91),"skills")
	if info or alt:
		stroke(31,122,351,46,DARK)
		mid(204,151,"沈行舟    气血 %d    真气 %d    %d 文" % [c.hero.hp,c.hero.qi,d.silver],18,MILK)
	var title=w.PLACES[d.place]
	for i in title.length():
		draw_string_outline(BRUSH,Vector2(1491,80+48*i),title[i],HORIZONTAL_ALIGNMENT_LEFT,-1,46,5,Color("fff4d8d8"))
		txt(1491,80+48*i,title[i],46,INK,true)
	rect(1500,193,29,30,RED)
	draw_rect(Rect2(1503,196,23,24),PALE,false,1)
	mid(1515,215,w.HOURS[d.tick%12],20,MILK,true)
	if register(Rect2(1471,30,90,200),"map"): txt(1444,107,"M  全图",19,MILK,false,1,5)
	if near!="":
		stroke(40,801,256,57,DARK)
		register(Rect2(40,801,256,57),"interact")
		rect(53,810,38,38,RED)
		mid(72,837,"E",23,MILK)
		txt(107,837,nav.name_for(near),23,MILK,true)
	elif nav.path.size() and nav.goal_name!="":
		txt(43,850,"前往"+nav.goal_name+"  ·  右键停步",19,MILK,false,0,5)
	elif not d.started:
		txt(42,856,"WASD 行走     左键寻路     M 远眺",18,MILK,false,0,4)
	if alt or mouse.y>809 and mouse.x>955:
		short_menu()
	else:
		for i in 3:
			draw_circle(Vector2(1510+11*i,843),3,Color("fff0d5cf"))

