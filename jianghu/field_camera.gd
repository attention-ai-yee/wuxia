extends RefCounted
## The perspective camera projects the foot of each actor, not its head. Its
## inverse is used for all clicks. The overview and street view share one eye.
const SIZE=Vector2(1600,900)
const HORIZON=Vector2(800,592)
const FRONT=1.045
var area
var eye=Vector2.ZERO
var aim=Vector2.ZERO
var lead=Vector2.ZERO
var anchor=HORIZON
var zoom=FRONT
var pitch=.476
var yaw=.112
var depth=.000342
var blend=0.
var initialized=false
var coverage=Rect2()

func reset(subject:Vector2):
	aim=area.surface(subject)
	lead=Vector2.ZERO
	eye=aim
	initialized=true

func frame(dt,subject,velocity,stopped,macro,goal):
	if not initialized: reset(subject)
	dt=minf(dt,.1)
	var direction=velocity.limit_length(235.)/235.
	var taking_step=direction.length_squared()>.003
	var look=direction*Vector2(96.,90.) if taking_step else (lead if stopped<.26 else Vector2.ZERO)
	lead=lead.lerp(look,1.-exp(-dt*(4.7 if taking_step else 3.8)))
	var at=area.surface(subject)
	# Small corrections to line up at a door do not jerk the camera.
	var gap=at-aim
	var slack=Vector2(28.,25.) if taking_step else Vector2(42.,38.)
	var delta=gap.clamp(-slack,slack)
	var desired=at-delta
	aim=aim.lerp(desired,1.-exp(-dt*14.5))
	if not taking_step and stopped>.22:
		aim=aim.lerp(at,1.-exp(-dt*4.))
	var target=1. if macro else 0.
	blend=move_toward(blend,target,dt*2.65)
	var v=smoothstep(0.,1.,blend)
	pitch=lerpf(.476,1.,v)
	yaw=.132*(1.-v)
	depth=.00030*(1.-v)
	var far_zoom=minf(1600./area.SIZE.x,900./area.SIZE.y)
	var near_zoom=lerpf(zoom,goal,1.-exp(-dt*11.)) if v==0. else goal
	if v==0. and zoom<.71: near_zoom=goal
	zoom=lerpf(near_zoom,far_zoom,v)
	var overview_center=area.SIZE*.5
	anchor=HORIZON.lerp(SIZE*.5,v)
	var front=(aim+lead).clamp(Vector2(620,730),area.SIZE-Vector2(620,472))
	# Interpolate in screen space; no fast pan across the world when zooming.
	eye=front.lerp(overview_center,v*far_zoom/zoom)
	coverage=Rect2(unproject(Vector2.ZERO),Vector2.ZERO)
	for corner in [Vector2(1600,0),Vector2(0,900),SIZE]:
		coverage=coverage.expand(unproject(corner))
	coverage=coverage.grow_individual(360,322,360,842)
	
func scale_at(p:Vector2) -> float:
	var d=p-eye
	return zoom/maxf(.4,1.-depth*(d.y-yaw*d.x))

func project(p:Vector2) -> Vector2:
	var d=p-eye
	var y=d.y-yaw*d.x
	var s=zoom/maxf(.4,1.-depth*y)
	return anchor+Vector2(d.x+yaw*d.y,y*pitch)*s

func unproject(p:Vector2) -> Vector2:
	var d=p-anchor
	d.y/=pitch
	d/=maxf(.015,zoom+depth*d.y)
	return eye+Vector2(d.x-yaw*d.y,d.y+yaw*d.x)/(1.+yaw*yaw)

func point(p:Vector2) -> Vector2:
	return project(area.surface(p))

func ground(p:Vector2) -> Vector2:
	return area.ground(unproject(p))

func set_ground(mat):
	mat.set_shader_parameter("eye",eye)
	mat.set_shader_parameter("anchor",anchor)
	mat.set_shader_parameter("lens",Vector4(zoom,pitch,yaw,depth))
	mat.set_shader_parameter("distant",blend)

