// 立绘批次：同一张图的所有实例一次画完，并同时提供阴影投射与水面倒影
import * as THREE from 'three';
import { POSTURE } from './posture.js';
import { HOLD } from '../data/hero-motion.js';
import { PUPPET } from '../data/posture.js';
import { SIGHT, WALL, REACH } from '../data/visibility.js';
import { G, LIGHT_GLSL, POINT_GLSL, STRETCH, PITCH } from './common.js';

const quad = new THREE.PlaneGeometry(1, 1, 2, 10);
quad.translate(0, .5, 0);
const actor = new THREE.PlaneGeometry(1, 1, PUPPET.across, PUPPET.rows);
actor.translate(0, .5, 0);

/** 有进深的物件用密一些的网格，按进深图把画面推出前后 */
const relief = [[84, 56], [22, 26]].map(([w, h]) => { const g = new THREE.PlaneGeometry(1, 1, w, h); g.translate(0, .5, 0); return g; }), DEEP = 5;   // DEEP 与 tools/relief.py 一致

const SIN = Math.sin(PITCH).toFixed(5), TAN = Math.tan(PITCH).toFixed(5);
const ATTRS = /* glsl */`
attribute vec4 aPos;   // 脚底 xyz + 投影面高度
attribute vec4 aSize;  // 宽(负数=朝左) 高 旋转 前后偏移
attribute vec4 aUv;    // 图集偏移与缩放
attribute vec4 aFx;    // 摆动 站立投影 受击闪白 不透明度
attribute vec4 aTint;  // 染色 rgb + 换衣强度
attribute vec4 aFall;  // 落地的方向、屈膝进度、淡墨消散
float fallZ; varying float vAsh;
attribute vec4 aPup;   // 衣摆惯性 发力驱身 压缩 自发光。静景不用衣摆，首项选进深图通道。
uniform float uTime, uWind; varying vec2 vUv; varying vec4 vTint; varying vec4 vFx; varying vec3 vW; varying float vH; varying vec2 vFoot; varying float vGlow; varying float vS; varying float vW2; uniform sampler2D tDeep; uniform float uDeep;
// 沿着视线往后退这么多米：正对镜头时和原画一样，走到旁边才看出前后。墙脚不许退到地面以下
float deep(vec2 p){
  if(uDeep<=0.) return 0.;
  vec2 layers=textureLod(tDeep,uv,0.).rg;
  float d=mix(layers.r,layers.g,aPup.x);
  return min(d*uDeep,max(0.,(p.y-.02)/${SIN}));
}
#ifndef PROP
${POSTURE}
#endif
vec2 pose(){
  float y=position.y; vec2 p=vec2(position.x*aSize.x, y*aSize.y);
#ifdef PROP
  // 布景只受风摆影响，不套人物的衣摆、发力和倒地动作。
  fallZ=0.;
  if(aFx.x==0.) return p;
#else
  float s=sign(aSize.x);
  if(aAxis.z>0.) p=body(position.xy,aSize.xy);
  // 弓把在中列，弦在负半幅。只拉弦这一侧，弓把与两端不动。
  else if(aPace.x>0.) p.x-=s*aPace.x*max(0.,-2.*position.x)*(1.-abs(2.*y-1.));
#endif
  float ph=aPos.x*.7+aPos.z*.9;
  float gust=sin(uTime*1.1+ph)*.6+sin(uTime*2.3+ph*1.7+y*2.)*.4;
  p.x+=gust*aFx.x*uWind*y*y*aSize.y*.045;
  p.y+=sin(uTime*2.9+position.x*7.+ph)*aFx.x*uWind*y*.012*aSize.y;
#ifdef PROP
  return p;
#else
  fallZ=0.;
  if(aFall.z>0.){
    // 脚、膝、腰依次折下，朝进攻方向转入地平面，投影和倒影沿用同一姿势。
    vec2 dir=aFall.xy;
    float t=aFall.z, theta=t*1.51;
    float knee=sin(t*3.14159);
    float lower=min(y,.24);
    float thigh=clamp(y-.24,0.,.25);
    float torso=max(y-.49,0.);
    vec3 ang=theta+vec3(-.67,.77,-.16)*knee;
    vec3 seg=vec3(lower,thigh,torso)*aSize.y;
    float run=dot(seg,sin(ang));
    float up=dot(seg,cos(ang));
    float side=p.x;
    // 肩宽随倒势转入地面，不能沿着视线折成一条线。
    vec2 across=mix(vec2(1.,0.),vec2(-dir.y,dir.x*1.42),smoothstep(.35,1.,t));
    vec2 ground=dir*run+side*across;
    p.x=ground.x;
    fallZ=ground.y;
    p.y=max(.025,up-side*dir.x*sin(theta)*mix(1.,.27,t));
  }
  float c=cos(aSize.z*s), n=sin(aSize.z*s);
  return vec2(p.x*c+p.y*n, p.y*c-p.x*n);
#endif
}
vec4 projectSprite(vec3 w){
  vec4 clip=projectionMatrix*viewMatrix*vec4(w,1.);
#ifndef PROP
  // 两轴共用脚下的距离。仍用原来的逐点深度和世界坐标做遮挡与受光。
  // 兵器的前后层差只参与深度比较，不推离手掌。倒地时逐渐回到地面透视。
  if(aFx.y>0. && clip.w>.001){
    vec4 foot=projectionMatrix*viewMatrix*vec4(aPos.x,aPos.w,aPos.z,1.);
    vec2 offset=vec2(w.x-aPos.x,(w.y-aPos.w)/${STRETCH.toFixed(5)});
    foot.xy+=offset*vec2(projectionMatrix[0].x,projectionMatrix[1].y);
    // 朝镜头跨出的靴尖在画面上低于中点，深度仍应落在地表上。
    // 倒影整个在脚底以下，照搬这一步会浮到地面上，雪地和石板上就多出一个倒着的人。
    #ifndef MIRROR
    bool nearSole=aPace.y<0.;
#ifdef MAIN_HERO
    nearSole=nearSole||aStep.w>0.||abs(aStep.y)>.0001;
#endif
    if(nearSole && w.y<aPos.w) {
      vec3 sole=vec3(w.x,aPos.w,w.z+(aPos.w-w.y)/${TAN});
      clip=projectionMatrix*viewMatrix*vec4(sole,1.);
    }
    #endif
    foot.z=clip.z*foot.w/clip.w;
    clip=mix(clip,foot,aFx.y);
  }
#endif
  return clip;
}
void common_(){ vAsh=aFall.w; vUv=aUv.xy+uv*aUv.zw; vTint=aTint; vFx=aFx; vH=position.y; vFoot=aPos.xz; vGlow=aPup.w; vS=sign(aSize.x); vW2=min(abs(aSize.x),3.); }
`;
const VARY = `varying float vAsh; varying vec2 vUv; varying vec4 vTint; varying vec4 vFx; varying vec3 vW; varying float vH; varying vec2 vFoot; varying float vGlow; varying float vS; varying float vW2; uniform float uKind; uniform sampler2D map;`;

const MAIN_V = ATTRS + `
#ifdef MAIN_HERO
varying vec4 vCel;
#endif
uniform float uHero;
varying float vRelief;
varying vec2 vLighting;
#ifdef VEIL
uniform vec4 uCover[${SIGHT.windows}];
uniform float uOpacity[${SIGHT.windows}];
attribute vec4 aCover;
varying vec4 vCover;
#elif defined(SCENERY)
attribute float aVeiled;
#else
uniform bool uFade, uSplit;
#endif
void main(){
#ifdef VEIL
  vCover=gl_InstanceID<${SIGHT.windows}?uCover[gl_InstanceID]:aCover;
#elif defined(SCENERY)
  // 只在主画面让位。影子、墙脚和水中倒影仍用完整的布景。
  if(aVeiled>.5){ gl_Position=vec4(2.,2.,2.,1.); return; }
#else
  if(aFx.w<=0. || (uSplit && (aFx.w<1.)!=uFade)){ gl_Position=vec4(2.,2.,2.,1.); return; }
#endif
  common_();
#ifdef MAIN_HERO
  // 斜向和纵向在靴底下多留一段，避免把迎面的一步挤回原来的画幅。
  vec2 pos=vec2((uv.x-.5)*640./(512.+aStep.w),uv.y)*aCel.w;
  vCel=vec4(aCel.xy+pos,pos.x,aCel.z);
#endif
  vRelief=aPup.x;
  vLighting=vec2(vFoot.x,uHero);
#ifndef PROP
  // 剑柄在手心外，细栏与松针在地面的影子会从两者之间穿过。兵器跟持有者一起进出阴影。
  if(aAxis.z==0. && aPace.w>0.) vLighting=aPace.zw;
#endif
#ifdef VEIL
  if(gl_InstanceID<${SIGHT.windows}) vFx.w=uOpacity[gl_InstanceID];
#endif
  vec2 p=pose(); float d=deep(p); vec3 w=vec3(aPos.x+p.x, aPos.y+p.y*${STRETCH.toFixed(5)}-d*${TAN}, aPos.z+aSize.w-d+fallZ); vW=w; gl_Position=projectSprite(w);
  // 进深只用来分自身的前后，和地面、人物比前后时仍按立面算，免得墙脚被坡地吃掉
  if(uDeep>0.){ vec4 q=projectionMatrix*viewMatrix*vec4(w+vec3(0.,d*${TAN},d)*.97,1.); gl_Position.z=q.z/q.w*gl_Position.w; } }`;
const RECOLOR = `
vec3 dress(vec3 c, vec4 t){
  float mx=max(c.r,max(c.g,c.b)), mn=min(c.r,min(c.g,c.b));
  // 只给低饱和的衣料换色，肤色、腰带、头发保持原样；不再额外提亮
  float cloth=smoothstep(.32,.16,(mx-mn)/max(mx,.01))*smoothstep(.22,.5,mx);
  return mix(c, c*t.rgb, cloth*t.a);
}`;
const MAIN_F = LIGHT_GLSL + POINT_GLSL + VARY + RECOLOR + /* glsl */`
varying vec2 vLighting;
#ifdef VEIL
varying vec4 vCover;
#endif
uniform sampler2D tDeep; varying float vRelief;
uniform vec3 uLeaves; uniform vec4 uFigureLight;
uniform vec2 uTexel; uniform float uSnow, uDeep; uniform vec3 uBounce; uniform vec2 uShadowDir;
#ifdef MAIN_HERO
varying vec4 vCel;
uniform sampler2D tCels;
uniform float uCelPx;
#define SAMPLE(p) (vCel.w>0. ? texture2D(tCels,p) : texture2D(map,p))
#define LOD(p,l) (vCel.w>0. ? textureLod(tCels,p,l) : textureLod(map,p,l))
#else
#define SAMPLE(p) texture2D(map,p)
#define LOD(p,l) textureLod(map,p,l)
#endif
void main(){
  vec2 st=vUv, px=uTexel;
#ifdef MAIN_HERO
  if(vCel.w>0.){
    if(abs(vCel.z)>vCel.w) discard;
    st=vCel.xy*uCelPx;
    px=vec2(uCelPx);
  }
#endif
  vec4 t=SAMPLE(st);
  float fw=max(fwidth(t.a),.0001);
  float a=clamp((t.a-.42)/fw+.5,0.,1.);
  if(vAsh>0.){
    float grain=fbm(st/px*.048)*.62+fbm(st/px*.012)*.38;
    float edge=grain+.25*vH-vAsh*1.35;
    a*=smoothstep(.0,.13,edge);
    t.rgb=mix(t.rgb,vec3(.13,.11,.105),.68*(1.-smoothstep(.0,.26,edge)));
  }
  if(a<.02) discard;
  vec3 c=dress(t.rgb,vTint); if(vTint.a<.001) c*=vTint.rgb;
  #ifdef PROP
  if(uLeaves.r>0.){
    // 用叶片与枝干的色相差分开着色，树根仍承接地面的暖反光。
    float leaf=smoothstep(-.185,-.01,c.g-c.r)*smoothstep(.022,.16,c.g-c.b);
    c*=mix(vec3(1.),uLeaves,leaf*smoothstep(.02,.4,vH));
  }
  #endif
  if(uSnow>0.){
    // 朝上的边缘积雪
    float up=SAMPLE(st+vec2(0.,px.y*7.)).a;
    float l=dot(t.rgb,vec3(.33));
    float s=(1.-up)*.9+smoothstep(.35,.8,l+noise(st/px*.05)*.35-.1)*smoothstep(.15,1.,vH)*.55;
    c=mix(c,vec3(.93,.95,.98),clamp(s,0.,.92)*uSnow*(1.-uKind));
  }
  float side=0., rim=0., skin=0., lightCloth=0.;
  if(uKind>.5){
    // 从剪影的模糊透明度估出朝向：迎光微亮、背光微暗，保留立体感但不过曝
    vec2 d=px*11.; float ax=LOD(st+vec2(d.x,0.),3.5).a-LOD(st-vec2(d.x,0.),3.5).a, ay=LOD(st+vec2(0.,d.y),3.5).a-LOD(st-vec2(0.,d.y),3.5).a;
    side=clamp(ay*.55-ax*vS*sign(uShadowDir.x)*1.1,-1.,1.); rim=smoothstep(.98,.55,LOD(st,3.).a);
    // 区分浅色衣料与暖色肤色：浅色衣料多沾场景色，肤色少沾
    float mx=max(t.r,max(t.g,t.b)), mn=min(t.r,min(t.g,t.b)), sat=(mx-mn)/max(mx,.01);
    skin=smoothstep(.07,.22,t.r-t.b)*smoothstep(.45,.75,t.r)*(1.-smoothstep(.38,.58,sat));
    lightCloth=smoothstep(.36,.12,sat)*smoothstep(.36,.72,mx)*(1.-skin*.75);
    // 保留墨线轮廓，只在最粗黑边处微柔，并补衣纹暗部与淡纸纹，让线条和质感接近场景
    vec3 soft=dress(LOD(st,2.2).rgb,vTint); if(vTint.a<.001) soft*=vTint.rgb;
    float ink=smoothstep(.24,.06,dot(t.rgb,vec3(.33)))*rim;
    c=mix(c,soft*.42,ink*.15);
    vec3 midBlur=LOD(st,1.8).rgb;
    float fold=clamp(dot(midBlur-t.rgb,vec3(.33)),0.,.28);
    c*=1.-fold*.55;
    vec2 tp=st/px;
    float grain=(noise(tp*.18)-.5)*.055+(noise(tp*.45)-.5)*.035;
    c*=1.+grain*(.38+lightCloth*.62);
  }
  // 有进深的物件按转折面补一层明暗：朝光的侧面亮，背光的侧面和檐下暗
  if(uDeep>0.){
    vec3 n=normalize(cross(dFdx(vW),dFdy(vW))+1e-6); if(n.z<0.) n=-n;
    // 顺着视线的侧壁上贴图被拉长，石狮、门扇旁边会拖出一片灰板。改取后面那层墙的画面补上，看着像墙一直延过去
    float wall=1.-smoothstep(.12,.42,abs(dot(n,vec3(0.,${SIN},${Math.cos(PITCH).toFixed(5)}))));
    if(wall>0.){
      vec2 e=vec2(1.2/96.,1.2/64.);
      #define LAYER(p) mix(texture2D(tDeep,p).r,texture2D(tDeep,p).g,vRelief)
      vec2 g=vec2(LAYER(vUv+vec2(e.x,0.))-LAYER(vUv-vec2(e.x,0.)),LAYER(vUv+vec2(0.,e.y))-LAYER(vUv-vec2(0.,e.y)));
      vec4 back=textureLod(map,vUv+g/max(length(g),.004)*e*1.7,1.5), near=textureLod(map,vUv,4.5);
      float solid=smoothstep(.75,.98,back.a);
      c=mix(c,mix(near.rgb/max(near.a,.3)*.8,back.rgb*.94,solid),wall*mix(.85,1.,solid));
      wall*=solid;
    }
    c*=1.+clamp(-n.x*sign(uShadowDir.x),-.7,.4)*.55*(1.-wall); c*=1.-.25*smoothstep(-.45,-.95,n.y)*(1.-wall);
  }
  vec2 root=vec2(vLighting.x,vFoot.y);
  vec2 foot=root-uShadowDir*.45;
  // 细枝和栏杆的半影经多点取样后偏淡。只补中间层次，保留直射、全阴和云影。
  float cover=uKind>.5?shadowAt(foot,2.5):propShade(vFoot,uShadowDir,vW2);
  // 细节缩小后衣色容易混入亮色地面。主角和所持兵器用 1-(1-遮蔽率)^3，端点保持不变。
  if(uKind>.5) cover+=mix(.38,2.-cover,vLighting.y)*cover*(1.-cover);
  float sh=max(cover,cloudAt(root));
  vec3 lamp=lampAt(root+vec2(0.,.4));
  // 贴地处压暗，消除人物“浮”在地上的感觉
  c*=mix(uKind>.5?.54:.66,1.,smoothstep(0.,uKind>.5?.2:.16,vH));
  // 房屋道具保持原逻辑；人物整身沾上地面反光与环境色调，浅色低饱和衣料沾得最多，肤色少沾
  float envSh=0.;
  if(uKind<.5){ c=mix(c,c*uBounce,.5*(1.-vH*.35)); c*=1.12; } else {
    c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.88);
    c*=mix(.90,1.02,smoothstep(.08,.55,vH));
    if(uPointCount>0){
      vec3 direct=pointLight(vW,normalize(vec3(side,.28,.72)));
      lamp+=direct*(.84+rim*.34);
    }
    envSh=sh;
    sh=clamp(sh+max(0.,side)*.18,0.,1.);
    c*=1.+max(0.,-side)*.06;
    vec3 fogNorm=uFog/max(max(uFog.r,max(uFog.g,uFog.b)),.01);
    // 按色相沾染场景环境色，同时保留晴日衣身明度，避免在同色地面上发灰难辨
    vec3 env=mix(uBounce,fogNorm,.4*(1.-envSh*.7));
    vec3 envTint=env/max(dot(env,vec3(.299,.587,.114)),.35)*mix(1.04,.86,envSh);
    float envW=mix(.20,.34,lightCloth)*(1.-vH*.20)*(1.-skin*.72);
    c=mix(c,c*envTint,clamp(envW,0.,.50));
  }
  c=lit(c,sh*mix(.85,.84,uKind),lamp*(1.-vH*.35));
  if(uKind<.5) c+=vec3(1.,.93,.78)*.06*smoothstep(.55,1.,vH)*(1.-sh);
  else {
    // 阴影里直射光被挡，四周地面反光占比更高，略压暗并补一层地面暖反光
    vec3 bounceHue=uBounce/max(dot(uBounce,vec3(.299,.587,.114)),.35);
    c=mix(c,c*bounceHue,envSh*.38*(1.-skin*.65));
    // 阴影里的衣料还会接到地面反射的日光。保留亮度和肤色，只让反光带上当地的日光色。
    vec3 indirect=uBounce*uSun*mix(vec3(1.),uSun,vLighting.y*.65);
    float bounce=dot(c,vec3(.299,.587,.114))/max(dot(indirect,vec3(.299,.587,.114)),.35);
    c=mix(c,bounce*indirect,.96*vLighting.y*envSh*envSh*(1.-skin*.8));
    c*=1.-envSh*.13;
    c=max(vec3(0.),c+uShade*uFigureLight.y*envSh);
    c=mix(c,c*uSun/max(dot(uSun,vec3(.299,.587,.114)),.35),uFigureLight.w*vLighting.y*(1.-envSh));
    // 衣料在暖阳下反光，冷天收住亮面，保留白衣上的墨线。
    float warm=smoothstep(.04,.17,uSun.r-uSun.b+uFigureLight.x);
    float dye=max(max(vTint.r,vTint.g),vTint.b)-min(min(vTint.r,vTint.g),vTint.b);
    float silk=1.-smoothstep(.12,.34,dye)*vTint.a;
    vec3 pale=vec3(.28,.35,.59)-vec3(.0,.05,.16)*smoothstep(.02,.14,vTint.b-vTint.r);
    pale+=vec3(.012,.070,.059)*(1.-smoothstep(.025,.11,dye));
    pale*=1.-.47*smoothstep(.48,.68,dot(c,vec3(.299,.587,.114)));
    vec3 fill=mix(vec3(-.54,-.59,-.50),pale,silk);
    c*=1.+mix(vec3(.035),fill,warm)*vLighting.y*(1.-envSh)*lightCloth;
#ifdef MAIN_HERO
    // 暖色路面的反光会盖住半阴处的衣纹，只在衣料暗部补淡青墨。
    if(vCel.w>0.) {
      float foldShade=smoothstep(.18,.37,envSh)*(1.-smoothstep(.56,.95,envSh))*warm*lightCloth*(1.-skin);
      // 淡墨场景压过暖色差时，半阴处多留一点衣纹，不抹掉人物轮廓。
      c*=1.-vec3(.32,.29,.23)*foldShade*(1.+uWash*.95);
    }
#endif
    // 迎光微弱轮廓提气，再经高光压缩曲线压住白衣过曝，使之不冲破场景亮部也不触发泛光
    c+=uSun*rim*max(0.,-side)*.045*(1.-sh*.75);
    float l=dot(c,vec3(.299,.587,.114));
    c+=vec3(uFigureLight.z*(1.-vLighting.y)*(1.-smoothstep(.16,.4,l)));
    l=dot(c,vec3(.299,.587,.114));
    float knee=mix(.65,.71,uSnow), top=mix(.86,.91,uSnow);
    if(l>knee){ float o=l-knee, sp=top-knee; c*=(knee+sp*(o/(o+sp)))/l; }
  }
  #ifdef PROP
  c=inkTone(c,.30);
  #endif
  c=fogged(c,vec3(vW.x,vW.y,vFoot.y));
  c=mix(c,vec3(1.,.95,.86),vFx.z*.45);
  c+=t.rgb*vGlow;
#ifdef VEIL
  // 有进深的屋檐会离开立面。沿像素到镜头的射线还原交点。
  vec2 xy=mix(vW.xy,cameraPosition.xy,(vFoot.y-vW.z)/(cameraPosition.z-vW.z));
  vec2 d=xy-clamp(xy,vCover.xy,vCover.zw);
  float edge=smoothstep(0.,${SIGHT.feather.toFixed(3)},length(d));
  gl_FragColor=vec4(c,a*mix(vFx.w,1.,edge));
#else
  gl_FragColor=vec4(c,a*vFx.w);
#endif
}`;
const SHADOW_V = ATTRS + `
uniform vec2 uShadowDir; uniform float uLen, uKind;
void main(){
#ifdef MAIN_HERO
  // 主角走跑由双足分别投下接触阴影，不再把整条腿重复投到地上。
  if(aCel.w>0.){gl_Position=vec4(2.,2.,2.,1.);return;}
#endif
  common_(); vec2 p=pose(); float d=deep(p), h=(aPos.y-aPos.w)/${STRETCH.toFixed(5)}+p.y-d*${SIN};
  // 人物与草木按“正对着光”的剪影投影，影子才有身形，不是一条细线
  vec2 q=normalize(vec2(uShadowDir.y,-uShadowDir.x)); if(q.x<0.) q=-q; vec2 across=mix(vec2(1.,0.),q,max(uKind,step(.05,aFx.x)*.75)); across*=mix(1.,.8,uKind); across=mix(across,vec2(1.,0.),aFall.z);
  vec3 w=vec3(aPos.x+p.x*across.x+h*uShadowDir.x*uLen, 0., aPos.z+aSize.w+fallZ-d-.17*uKind+p.x*across.y+h*uShadowDir.y*uLen); vW=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
// 影图的透明通道留给立体布景记录投影面的高度。
const SHADOW_F = VARY + `void main(){ float a=smoothstep(.3,.6,texture2D(map,vUv).a)*vFx.w; if(a<.05) discard; float s=a*mix(1.,.72,vH); gl_FragColor=vec4(s,0.,s*(1.-uKind),0.); }`;
// 房屋墙脚的接触暗部：沿着画里墙脚的轮廓落地，斜的墙脚也贴得住。FWD 是暗部往前晕开的米数
const FWD = WALL.forward, DROP = (1 / Math.sin(PITCH)).toFixed(4);
const BASE_V = ATTRS + `varying float vH1;
void main(){ common_(); vec2 p=pose(); vH1=aSize.y; vec3 w=vec3(aPos.x+p.x, 0., aPos.z+aSize.w+${FWD}-p.y*${DROP}); vW=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
const BASE_F = VARY + `varying float vH1; float at(float h){ return h<0.?0.:step(.5,texture2D(map,vec2(vUv.x,h/vH1)).a); }
void main(){ float h=vUv.y*vH1-${FWD}/${DROP}; if(h>${WALL.height}) discard; float a=at(h)*(1.-at(h-.12)); for(int i=1;i<=6;i++){ float o=float(i)/6.; if(at(h)<.5) a=max(a,at(h+o*${FWD}/${DROP})*(1.-o)*(1.-o*.5)); } gl_FragColor=vec4(0.,a*.85*vFx.w,0.,0.); }`;
const REFL_V = '#define MIRROR\n' + ATTRS + `uniform float uWater;
void main(){ common_(); vec2 p=pose(); float y=uWater-(aPos.y-uWater)-p.y*${STRETCH.toFixed(5)}*.8;
  vec3 w=vec3(aPos.x+p.x+sin(y*5.+uTime*2.2)*.07, y, aPos.z+aSize.w+fallZ-deep(p)); vW=w; gl_Position=projectSprite(w); }`;
const REFL_F = LIGHT_GLSL + VARY + RECOLOR + `void main(){ vec4 t=texture2D(map,vUv); if(t.a*vFx.w<.4) discard; gl_FragColor=vec4(fogged(inkTone(lit(dress(t.rgb,vTint),.25,vec3(0.)),.35),vW),1.); }`;

/** 地面反光色，换图时更新：人物下半身会沾上脚下土地的颜色 */
export const BOUNCE = { value: new THREE.Vector3(1, 1, 1) };
const FIELDS = ['aPos', 'aSize', 'aUv', 'aFx', 'aTint', 'aPup', 'aFall'];
const DYNAMIC = [...FIELDS, 'aAxis', 'aPace'];

// Three.js 创建网格、材质和几何体时会用随机数生成标识。新增的透明层在读条时备齐，
// 走到树后、切换画质和首次出现残影时不能改变出招与掉落的随机序列。
export function prepareLayers(meta, keys) {
  const alpha = prop => {
    const mat = new THREE.ShaderMaterial({
      vertexShader: MAIN_V, fragmentShader: MAIN_F, side: THREE.DoubleSide,
      defines: prop ? { PROP: 1, VEIL: 1 } : {}, transparent: true, depthWrite: false,
      depthFunc: prop ? THREE.LessEqualDepth : THREE.LessDepth,
    });
    const mesh = new THREE.Mesh(prop ? new THREE.InstancedBufferGeometry() : quad, mat);
    mesh.frustumCulled = false;
    return mesh;
  };
  const veil = {}, fade = {}, foot = {}, cast = {};
  for (const key in meta.world) {
    veil[key] = alpha(true);
    cast[key] = new THREE.InstancedBufferGeometry();
    if (key.startsWith('b_')) foot[key] = new THREE.InstancedBufferGeometry();
  }
  const carry = Object.keys(HOLD.carry).map(w => 'wpn_' + w + '_carry');
  for (const key of new Set([...Object.keys(meta.char), ...Object.keys(meta.world), ...keys, ...carry])) {
    fade[key] = alpha(false);
  }
  return { veil, fade, foot, cast };
}

function attachVeil(mesh, source, cap) {
  const g = mesh.geometry;
  g.index = source.index;
  g.setAttribute('position', source.attributes.position);
  g.setAttribute('uv', source.attributes.uv);
  for (const key of [...FIELDS, 'aCover']) {
    const attr = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    g.setAttribute(key, attr.setUsage(THREE.DynamicDrawUsage));
  }
  g.instanceCount = 0;
}

function visibleSet(geometry, source) {
  const parts = Object.entries(source).map(([key, from]) => {
    const to = new THREE.InstancedBufferAttribute(new Float32Array(from.array.length), from.itemSize);
    geometry.setAttribute(key, to.setUsage(THREE.DynamicDrawUsage));
    return { from, to, version: -1 };
  });
  geometry.instanceCount = 0;
  return { geometry, parts, list: [] };
}

function pack(set, list) {
  const { geometry, parts, list: old } = set, n = list.length;
  let moved = old.length !== n;
  for (let i = 0; i < n && !moved; i++) moved = old[i] !== list[i];
  if (moved) {
    old.length = n;
    for (let i = 0; i < n; i++) old[i] = list[i];
    geometry.instanceCount = n;
  }
  if (!n) return;
  for (const part of parts) {
    const { from, to } = part;
    if (!moved && part.version === from.version) continue;
    part.version = from.version;
    const size = from.itemSize, a = from.array, b = to.array;
    for (let i = 0, k = 0; i < n; i++) for (let j = list[i] * size, end = j + size; j < end; j++) b[k++] = a[j];
    to.clearUpdateRanges();
    to.addUpdateRange(0, n * size);
    to.needsUpdate = true;
  }
}

export class SpriteBatch {
  /** opt: cap 容量, dynamic 每帧更新, shadow 投影长度(0=不投影), reflect 是否倒影, base 墙脚暗部, deep 进深图, kind 1=人物 */
  constructor(tex, opt = {}) {
    this.cap = opt.cap || 1; this.n = 0; this.dynamic = !!opt.dynamic;
    const g = this.geo = new THREE.InstancedBufferGeometry();
    const q = opt.deep ? relief[opt.base ? 0 : 1] : opt.actor ? actor : quad;
    g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    this.a = {};
    const steps=opt.hero && tex.userData?.steps;
    this.fields = steps ? [...DYNAMIC,'aCel','aStep'] : this.dynamic ? DYNAMIC : FIELDS;
    for (const f of this.fields) {
      const at = new THREE.InstancedBufferAttribute(new Float32Array(this.cap * 4), 4);
      if (opt.dynamic) at.setUsage(THREE.DynamicDrawUsage);
      if (this.dynamic) g.setAttribute(f, at);
      this.a[f] = at;
    }
    g.instanceCount = 0;
    const im = tex.image || { width: 1024, height: 1024 };
    const u = { ...G, map: { value: tex }, uTexel: { value: new THREE.Vector2(1 / im.width, 1 / im.height) }, uKind: { value: opt.kind || 0 }, uBounce: BOUNCE, uLen: { value: opt.shadow ?? 1 }, tDeep: { value: opt.deep || null }, uDeep: { value: opt.deep ? DEEP : 0 } };
    u.uHero = { value: opt.hero ? 1 : 0 };
    u.uLeaves = { value: new THREE.Vector3(...(opt.leaves || [0,0,0])) };
    if (steps) {
      this.sheets=tex.userData;
      u.tCels={value:steps};
      u.uCelPx={value:1/steps.image.width};
    }
    const mk = (v, f, o) => {
      const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: v, fragmentShader: f, side: THREE.DoubleSide, ...o });
      if (!this.dynamic) mat.defines.PROP = 1;
      if (steps) mat.defines.MAIN_HERO=1;
      const m = new THREE.Mesh(g, mat);
      m.frustumCulled = false;
      return m;
    };
    if (this.dynamic) {
      u.uFade = { value: false };
      u.uSplit = { value: true };
    }
    this.mesh = mk(MAIN_V, MAIN_F, { alphaToCoverage: true, defines: opt.dynamic ? {} : { SCENERY: 1 } });
    this.mesh.renderOrder = 5;
    this.layer = opt.dynamic ? opt.fade : opt.veil;
    if (!this.dynamic) this.veiled = new THREE.InstancedBufferAttribute(new Float32Array(this.cap), 1);
    if (this.layer) {
      Object.assign(this.layer.material.uniforms, u);
      if (steps) this.layer.material.defines.MAIN_HERO=1;
      this.layer.visible = false;
      this.mesh.add(this.layer);
      if (this.dynamic) {
        this.layer.geometry = g;
        this.layer.material.uniforms.uFade = { value: true };
        this.layer.renderOrder = 3.25;
      } else {
        this.sources = [];
        this.layer.material.uniforms.uCover = { value: new Float32Array(SIGHT.windows * 4) };
        this.layer.material.uniforms.uOpacity = { value: new Float32Array(SIGHT.windows) };
        attachVeil(this.layer, g, this.cap);
      }
    }
    this.shadow = opt.shadow === 0 ? null : mk(SHADOW_V, SHADOW_F, { depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
    this.base = opt.base ? mk(BASE_V, BASE_F, { depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }) : null;
    if (!this.dynamic) {
      // 影子和墙脚由顶视镜头取舍，与画面里看得见的那批不同，各用一份显存。
      const cast = this.cast = opt.cast;
      cast.index = g.index;
      cast.setAttribute('position', q.attributes.position);
      cast.setAttribute('uv', q.attributes.uv);
      if (this.shadow) this.shadow.geometry = cast;
      this.lens = visibleSet(g, { ...this.a, aVeiled: this.veiled });
      this.over = visibleSet(cast, this.a);
    }
    if (this.base) {
      const foot = this.base.geometry = opt.foot;
      foot.index = g.index;
      for (const k in this.cast.attributes) foot.setAttribute(k, this.cast.attributes[k]);
      this.grid = q.parameters;
    }
    // 保留动态批次的对象创建顺序，避免改变战斗随机序列。只将静景倒影加入场景。
    this.refl = opt.reflect ? mk(REFL_V, REFL_F, this.dynamic ? {} : { depthFunc: THREE.LessDepth }) : null;
    if (this.refl) this.refl.renderOrder = this.dynamic ? 1 : 8;
  }
  reset() { this.n = 0; this.fading = this.soft = false; }
  add(s) {
    // 镜头和影图都照不到的人物不提交。地图做大后，名额留给眼前的人，也省下逐帧上传
    if (this.dynamic && this.focus && (Math.abs(s.x - this.focus.x) > REACH.x || Math.abs(s.z - this.focus.z) > REACH.z)) return -1;
    if (this.n >= this.cap) return -1;
    const i = this.n++, a = this.a;
    if (this.dynamic && s.alpha > 0 && s.alpha < 1) {
      this.fading = true;
      if (!s.fall && !s.loose) this.soft = true;
    }
    a.aPos.setXYZW(i, s.x, s.y || 0, s.z, s.ground ?? s.y ?? 0);
    a.aSize.setXYZW(i, s.w * (s.face || 1), s.h, s.rot || 0, s.dz || 0);
    const u = s.uv; if (u) a.aUv.setXYZW(i, u[0], u[1], u[2], u[3]); else a.aUv.setXYZW(i, 0, 0, 1, 1);
    a.aFx.setXYZW(i, s.sway || 0, s.upright || 0, s.flash || 0, s.alpha ?? 1);
    const t = s.tint; if (t) a.aTint.setXYZW(i, t[0], t[1], t[2], t[3] || 0); else a.aTint.setXYZW(i, 1, 1, 1, 0);
    if(a.aCel) {
      if(s.step) a.aStep.set(s.step,i*4);
      else a.aStep.setXYZW(i,0,0,0,0);
      if (s.cel) {
        // 只有主角读独立画格，同批的侠客和旧招式仍取共用图集。
        const sheet=s.oblique ? this.sheets.oblique : this.sheets.steps;
        const u=this.mesh.material.uniforms;
        u.tCels.value=sheet;
        u.uCelPx.value=1/sheet.image.width;
        a.aCel.set(s.cel.rect,i*4);
      } else a.aCel.setXYZW(i,0,0,0,0);
    }
    if (a.aAxis) {
      if (s.pace) a.aPace.set(s.pace, i * 4);
      else a.aPace.setXYZW(i, s.bend || 0, 0, s.lightX ?? 0, +(s.lightX !== undefined));
      if (s.axis) a.aAxis.set(s.axis, i * 4);
      else a.aAxis.setXYZW(i, 0, 0, 0, 0);
    }
    const fall = s.fall;
    a.aFall.setXYZW(i, fall?.dx ?? 0, fall?.dz ?? 0, fall?.turn ?? 0, fall ? 1 - (s.alpha ?? 1) : 0);
    a.aPup.setXYZW(i, this.dynamic ? s.hem || 0 : s.relief ? 1 : 0, s.drive || 0, s.squash || 0, s.glow || 0);
    return i;
  }
  // 只把这一帧挡住视线的实例交给透明层。同图的几棵树共用一次绘制。
  veil(o) {
    const g = this.layer.geometry, i = g.instanceCount++, a = g.attributes;
    if (this.sources[i] !== o) {
      for (const k of FIELDS) {
        a[k].copyAt(i, this.a[k], o.i);
        a[k].needsUpdate = true;
      }
      this.sources[i] = o;
    } else if (a.aPos.getY(i) !== this.a.aPos.getY(o.i)) {
      a.aPos.setY(i, this.a.aPos.getY(o.i));
      a.aPos.needsUpdate = true;
    }
    // 同一棵树的立绘不变。只传新的遮挡范围，避免逐帧重写显存里仍在用的网格。
    // 同图的遮挡超过常用数量后，余下的照常随实例传入。
    if (i < SIGHT.windows) {
      const u = this.layer.material.uniforms, rect = u.uCover.value, j = i * 4;
      rect[j] = o.x0;
      rect[j + 1] = o.y0;
      rect[j + 2] = o.x1;
      rect[j + 3] = o.y1;
      u.uOpacity.value[i] = o.a;
    } else {
      a.aFx.setW(i, o.a);
      a.aCover.setXYZW(i, o.x0, o.y0, o.x1, o.y1);
      a.aFx.needsUpdate = a.aCover.needsUpdate = true;
    }
    this.layer.visible = true;
    this.layer.renderOrder = 5 + Math.atan(o.z);
  }
  flush(coverage) {
    if (this.dynamic) {
      // 倒地和脱手用采样覆盖率与原立绘合画。轻功、隐身和没有多重采样的画面
      // 单独混合，不写深度，免得残影遮住真身。
      const split = this.fading && (!coverage || this.soft);
      this.mesh.material.uniforms.uSplit.value = !!split;
      this.layer.visible = !!split;
    }
    if (this.dynamic) {
      this.geo.instanceCount = this.n;
      for (const f of this.fields) this.a[f].needsUpdate = true;
      return;
    }
    this.showAll();
    if (!this.base) return;
    // 平面索引从屋顶排到墙脚。按最矮的一间房保留底部，边缘多留一行供纹理采样。
    const { widthSegments, heightSegments } = this.grid;
    const foot = this.base.geometry;
    let height = Infinity;
    for (let i = 0; i < this.n; i++) height = Math.min(height, this.a.aSize.getY(i));
    const top = (WALL.height + FWD / DROP) / height;
    const skip = Math.max(0, Math.floor(heightSegments * (1 - top)) - 1);
    const start = skip * widthSegments * 6;
    foot.setDrawRange(start, foot.index.count - start);
  }
  // 静景的 a 按原顺序存全图，遮挡和布景接管都按它的序号改。显存里只放看得见的几件，
  // 先后次序不变。看得见的没换、内容也没改时不重传。
  show(lens, over) {
    pack(this.lens, lens);
    pack(this.over, over);
    if (this.base) this.base.geometry.instanceCount = over.length;
  }
  showAll() {
    const all = Array.from({ length: this.n }, (_, i) => i);
    this.show(all, all);
  }
  attach(world) {
    this.focus = world.focus;
    world.scene.add(this.mesh);
    if (this.shadow) world.shadowScene.add(this.shadow);
    if (this.base) world.shadowScene.add(this.base);
    if (this.refl && !this.dynamic) world.scene.add(this.refl);
    return this;
  }
  dispose(keep) {
    if (this.layer) {
      this.layer.removeFromParent();
      if (this.dynamic) this.layer.geometry = quad;
      else this.layer.geometry.dispose();
    }
    for (const m of [this.mesh, this.shadow, this.base, this.refl]) {
      if (!m) continue;
      m.removeFromParent();
      if (!keep) m.material.dispose();
    }
    this.base?.geometry.dispose();
    this.cast?.dispose();
    this.geo.dispose();
  }
}
