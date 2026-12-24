extends SceneTree
const Region=preload("res://province.gd")
func _init():
	var t=Time.get_ticks_msec()
	var world=Region.new()
	world.set_cart(true)
	print("Map ready ",world.things.size()," objects / ",Time.get_ticks_msec()-t," ms")
	var fails=0
	for dest in world.HUBS:
		var pts=world.path(world.START,dest)
		print("Hub ",dest,": ",pts.size()," waypoints")
		if not pts.size() or not world.passable(dest): fails+=1
	for s in world.spots:
		var r=world.path(world.START,s.p)
		if not r.size() or not world.passable(s.p):
			fails+=1
			print("Unwalkable spot ",s.key," at ",s.p)
	if not world.passable(world.START): fails+=1
	print("Navigation failures ",fails)
	quit(fails)

