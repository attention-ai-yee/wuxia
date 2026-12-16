extends Node
var app:Node
var folder:String
var problems:Array[String]=[]

func verify(ok:bool,tag:String)->void:
    if not ok:problems.append(tag)
    print("QA ",tag,": ",ok)
func snap(label:String)->void:
    await get_tree().create_timer(.23).timeout
    await RenderingServer.frame_post_draw
    var path:=folder.path_join(label+".jpg")
    var result:=get_viewport().get_texture().get_image().save_jpg(path,.94)
    verify(result==OK,"capture "+label)
func tap(k:Key)->void:
    for value in [true,false]:
        var ev:=InputEventKey.new()
        ev.physical_keycode=k
        ev.keycode=k
        ev.pressed=value
        Input.parse_input_event(ev)
        await get_tree().process_frame
func run(host:Node,args:PackedStringArray)->void:
    app=host
    folder=args[args.find("--qa")+1]
    print("QA started ",folder)
    if args.has("--read"):
        app.command("start")
        while app.entering:await get_tree().process_frame
        verify(app.s.data.contracts.get("quest.letter")=="active","independent reload letter")
        verify(app.s.data.potions==4 and app.s.data.coins==7,"reload money")
        verify(app.s.data.visited.has("place.changle") and app.hero.pos().x>80.,"area")
        verify(app.s.data.inner=="inner.lingxu","reload cultivation")
        await snap("readback")
        finish()
        return
    if args.has("--route"):
        await route()
        finish()
        return
    await snap("title")
    app.command("look")
    await snap("look")
    app.command("back")
    app.start(false)
    while app.entering:await get_tree().process_frame
    verify(app.mode=="play","world")
    await snap("hud")
    app.ui.remain=0.
    await snap("town_play")
    await tap(KEY_M)
    await snap("atlas")
    app.command("resume")
    await tap(KEY_T)
    await snap("skills")
    app.command("resume")
    await tap(KEY_B)
    await snap("book")
    app.command("resume")
    await tap(KEY_ESCAPE)
    await snap("pause")
    app.command("resume")
    finish()
func finish()->void:
    print("QA FINISHED: ",problems)
    get_tree().quit(0 if problems.is_empty() else 1)

func hold(k:Key,pressed:bool)->void:
    var ev:=InputEventKey.new()
    ev.physical_keycode=k
    ev.keycode=k
    ev.pressed=pressed
    Input.parse_input_event(ev)
func walk(k:Key,x:float,z:float,fast:=false)->void:
    if fast:hold(KEY_SHIFT,true)
    hold(k,true)
    var p:Vector2=app.hero.pos()
    for i in 950:
        if app.mode!="play":break
        await get_tree().physics_frame
        p=app.hero.pos()
        if p.distance_to(Vector2(x,z))<.41:break
        if (k==KEY_W and p.y<=z) or (k==KEY_D and p.x>=x):break
    hold(k,false)
    if fast:hold(KEY_SHIFT,false)
    await get_tree().physics_frame
    verify(p.distance_to(Vector2(x,z))<.85,"walk "+str(p)+" goal "+str([x,z]))
func click(cmd:String)->void:
    await get_tree().process_frame
    await get_tree().process_frame
    for b in app.ui.controls:
        if b.cmd==cmd:
            var pt:Vector2=b.rect.get_center()*app.ui.scale_factor+app.ui.origin
            for pressed in [true,false]:
                var e:=InputEventMouseButton.new()
                e.position=pt
                e.button_index=MOUSE_BUTTON_LEFT
                e.pressed=pressed
                get_viewport().push_input(e,true)
                await get_tree().process_frame
            return
    verify(false,"missing button "+cmd)
func route()->void:
    app.start(false)
    while app.entering:await get_tree().process_frame
    await snap("arrival")
    await walk(KEY_W,-10,44)
    await tap(KEY_E)
    await snap("inn")
    await click("buy")
    verify(app.s.data.coins==7 and app.s.data.potions==4,"buy medicine")
    await click("resume")
    await walk(KEY_W,-10,31)
    await tap(KEY_E)
    await snap("scholar")
    await click("accept:quest.letter")
    verify(app.s.data.contracts.get("quest.letter")=="active","accept letter")
    await walk(KEY_W,-10,25)
    await tap(KEY_M)
    await click("select:place.changle")
    await click("pin:place.changle")
    await walk(KEY_D,11,25,true)
    await tap(KEY_Q)
    await snap("before_bridge")
    await walk(KEY_W,29.2,25,true)
    await snap("on_bridge")
    await walk(KEY_W,88,25,true)
    verify(app.s.data.visited.has("place.changle"),"discover Changle")
    await snap("market")
    await tap(KEY_T)
    await click("equip:inner.lingxu")
    await click("resume")
    await tap(KEY_ESCAPE)
    await click("home")
    var data:Dictionary=app.store.read("journey")
    verify(data.get("inner","")=="inner.lingxu","save martial arts")
    verify(data.get("coins")==7,"save money")
    verify(data.get("x",0.)>=87.,"save location")
    print("Route saved ",data)

