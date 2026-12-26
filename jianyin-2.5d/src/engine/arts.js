// 金钟的口沿、肩、钮和两道浅浮纹。中段留空，人物和敌人的来招仍看得清。
export const ART_GLSL = /* glsl */`
float bell(vec2 p,float ring,float left,float aa,inout vec3 c,out float hot){
  float v=p.y, x=abs(p.x);
  float flick=1.-ring;
  float side=.589-.078*v+.21*(1.-smoothstep(-.64,-.23,v));
  float neck=max(v-.385,0.);
  float wall=length(vec2(x,neck*1.72))-side;
  float foot=v+.74-.109*pow(min(x,1.),2.);
  float end=smoothstep(-.014,.012,foot);
  float lip=edge(foot,.018,aa)+.7*edge(foot-.084,.009,aa);
  float rim=edge(wall,.014+.008*flick,aa)*end;
  float halo=exp(-abs(wall)*17.)*end;
  float fill=(1.-smoothstep(-aa,aa,wall))*end;
  float ear=length(vec2(x-.124,(v-.735)*1.07));
  float horn=edge(ear-.122,.013,aa)*smoothstep(.643,.68,v);
  float scroll=edge(ear-.064,.009,aa)*smoothstep(.09,.148,x);
  float crown=max(horn,scroll)+edge(x,.011,aa)*smoothstep(.66,.71,v)*(1.-smoothstep(.82,.865,v));
  float band=v-.31-.066*x*x;
  float shoulder=edge(band,.009,aa)+.63*edge(band-.083,.006,aa);
  float petal=1.-abs(cos(p.x*11.5));
  float braid=edge(band-.112-.15*petal,.011,aa)*(1.-smoothstep(.48,.55,x));
  float arch=edge(foot-.101-.072*abs(cos(x*16.)),.009,aa);
  float roll=edge(foot-.207-.024*cos(x*33.),.006,aa);
  float stud=length(vec2(fract(x*7.8+.5)-.5,band*7.8-.314));
  float bead=edge(stud-.116,.076,aa*7.8);
  float trim=max(shoulder,max(braid*.68,bead*.85))+max(arch,roll)*.7;
  float wave=edge(foot-1.52*ring,.023,aa)*flick;
  float dry=fbm(p*vec2(4.2,8.2)+vec2(0.,uTime*.36));
  float gleam=.5+.5*cos(p.x*8.+uTime*1.55+v*1.26);
  float body=(.04+.086*gleam+.084*dry)*(.62+.38*left);
  float tread=1.-smoothstep(.825,.87,x);
  float detail=(trim*.65+body+wave*.81)*fill;
  float worn=mix(smoothstep(.24,.75,dry),1.,left);
  float ink=max(rim,max(crown,lip*tread));
  float light=edge(wall+.068,.006,aa)*end*gleam;
  hot=ink*(.39+.38*gleam)+wave*fill*.5;
  c=mix(c*.74,c,clamp(gleam*.68+ink,0.,1.));
  return max(max(ink,light*.61),detail*worn)+halo*(.22+.21*flick);
}

// 莲纹留出花瓣之间的空白，小尺寸还要读得出封穴标记。
float lotus(float r,float a,float aa,float seed,float t,out float hot){
  float an=(a+seed*.19)*4.;
  float l=abs(cos(an)), s=abs(sin(an));
  float petal=.16+.71*pow(l,2.1);
  float inner=.12+.48*s*s;
  float q=r/(.78+.2*t);
  float ap=max(aa,.55*fwidth(q-petal)), ai=max(aa,.55*fwidth(q-inner));
  float rim=edge(q-petal,.015+.54*ap,ap);
  float core=edge(q-inner,.011+.51*ai,ai);
  float vein=edge(s*q,.022+.58*aa,aa*2.)*smoothstep(.19,.3,q)*(1.-smoothstep(.57,.76,q));
  float edge2=edge(q-.93,.006,aa)*(.6+.35*cos(an*4.));
  hot=max(vein*.76,core*.37);
  return max(max(rim,core*.68),max(vein*.51,edge2*.64))+.09*(1.-smoothstep(.2,petal+.06,q));
}

float shell(float r,float a,float aa,out float hot){
  float ridges=.065*sin(a*5.-uTime*1.34)+.045*cos(a*4.+uTime*2.);
  float lane=sin(a*2.+uTime*1.56);
  float d=r-.86-ridges*.37;
  float edge1=edge(d,.02,aa)*(.58+.41*abs(lane));
  float edge2=edge(d+.1-ridges*.52,.011,aa)*smoothstep(.17,.81,lane);
  float lip=exp(-16.*abs(d))*(.52+.27*lane);
  hot=edge1*.66;
  return edge1+edge2+lip+.09*(1.-smoothstep(.73,.88,r));
}
// 两仪沿同一条弧分色，眼与外缘各留一点飞白。外圈随剑气旋转，中心藏在角色脚下。
float circleInk(vec2 p,float r,float aa,float seed,inout vec3 c,out float hot){
  float an=uTime*1.6+seed;
  vec2 v=mat2(cos(an),-sin(an),sin(an),cos(an))*p;
  float k=sign(v.y), d=length(vec2(v.x,abs(v.y)-.42));
  float a=atan(v.y,v.x);
  float grain=fbm(v*7.+vec2(0.,.31*uTime));
  float slip=grain-.5;
  float S=d-.42+.025*slip;
  float cut=k>0.?max(v.x,-S):min(v.x,S);
  float base=smoothstep(-aa,aa,cut);
  float eye=1.-smoothstep(.097-aa,.097+aa,d+.013*slip);
  float stroke=1.-smoothstep(.0,.27,abs(cut));
  float lip=edge(S,.008,aa)*(1.-smoothstep(-.03,.028,k*v.x));
  vec3 dark=vec3(.028,.107,.135);
  vec3 milk=vec3(.97,.98,.86);
  float body=(.17+.26*grain+.14*stroke+.18*eye)*(1.-smoothstep(.77,.86,r+.039*slip));
  c=mix(dark,milk,abs(base-eye));
  float dry=smoothstep(.25,.75,grain);
  float arc=edge(r-.884-.038*slip,.012+.012*dry,aa);
  float rim=edge(r-.83-.04*slip,.008,aa);
  float tick=edge(fract((a/PI+1.)*24.)-.5,.057,aa*6.)*edge(r-.93,.02,aa);
  float dots=edge(d-.121,.008,aa);
  float stripe=max(arc*.81,rim*dry)+tick*.45;
  c=mix(c,vec3(.58,.95,.93),clamp(stripe+lip*.74+dots*.6,0.,1.));
  hot=stripe*.31;
  return max(body,max(stripe,lip*.68+dots*.57));
}

`;
