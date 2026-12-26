// 轮廓按屏幕像素留过渡带。小窗口下仍能分开刀锋、墨底和预兆的边线。
export const BRUSH_GLSL = /* glsl */`
float edge(float x, float w, float aa){
  return 1.-smoothstep(w-aa,w+aa,abs(x));
}

// 刃口先到，飞白沿切线拖开。让两头都收尖，接刀时不会忽然出现一整段亮弧。
float blade(vec2 p, float a, float r, float t, float seed, float aa, inout vec3 c, out float hot){
  float tip=-.8+3.12*(1.-pow(max(0.,1.-t),2.45));
  float s=clamp((tip-a)*.37,0.,1.);
  float extent=smoothstep(-1.73,-1.02,a)*(1.-smoothstep(1.2,1.85,a));
  float taper=extent*smoothstep(0.,.13,s)*(1.-smoothstep(.26,1.,s));
  float width=.205*taper;
  float grain=fbm(vec2(a*1.5+seed,r*32.));
  float offset=.89-r+.022*sin(a*2.+seed)+.015*(grain-.5);
  float spine=edge(offset,.006+.022*taper,aa);
  float cut=smoothstep(-.01,aa,offset)*(1.-smoothstep(width*.13,width+.002,offset));
  float hair=smoothstep(.2,.69,grain+.24-.5*s-.85*offset);
  float silk=edge(offset+.048+.034*cos(a*2.3+seed),.009*taper,aa);
  float split=edge(offset-.26+.085*cos(a+seed),.014*taper,aa);
  float w=smoothstep(.0,.045,taper)*(1.-smoothstep(.46,1.,t));
  hot=spine*.94+cut*.28;
  c=mix(c*.43,c*1.06,clamp(spine+hair+.15,0.,1.));
  return w*max(max(spine,cut*hair*.86),(.65*silk+.45*split)*hair)*(.46+.54*taper);
}

// 预警按实际判定几何绘制。外界线始终可见，细亮线随蓄力向外推进。
float warning(int k, vec2 p, float r, float a, float t, float halfAngle, float aa, inout vec3 c){
  float u=k==4?p.x*.5+.5:r;
  float border=k==4?min(1.-abs(p.x),1.-abs(p.y)):1.-r;
  if(k==3) border=min(border, (halfAngle-abs(a))*r);
  float inset=k==4?.085:.025;
  float rim=edge(border-inset,inset*.45,aa);
  float outline=edge(border-inset*1.95,inset*1.7,aa);
  float front=edge(u-t*.96,.012,aa);
  float fill=1.-smoothstep(t-.03,t+.015,u);
  float wash=fbm(p*2.5)*.18;
  float m=.11+wash+.2*fill+front*.45;
  c=mix(c,vec3(.46,.055,.025),outline*.8);
  c=mix(c,vec3(1.,.34,.13),rim);
  c=mix(c,vec3(1.,.78,.32),max(front*.66,rim*smoothstep(.7,1.,t)));
  return max(m,outline*.92+rim*.45)*smoothstep(-aa,aa,border);
}

// 气劲用一条亮芯和两股错开的细丝，保留出手与落点的暗部。
float ray(vec2 p,float t,float seed,float aa,out float hot){
  float x=p.x*.5+.5;
  float ease=smoothstep(0.,.09,x)*(1.-smoothstep(.87,1.,x));
  float wave=sin(x*12.+seed-t*8.)*.065;
  float grit=fbm(vec2(x*6.-t*3.,p.y*9.+seed));
  float y=abs(p.y-wave);
  float core=edge(y,.058,aa);
  float stream=edge(p.y+.34*sin(x*6.3+t*5.+seed),.032,aa);
  float smoke=exp(-4.5*y)*(.36+.66*grit);
  hot=core*.82;
  return max(max(core*.76,smoke),stream*grit*.5)*ease;
}

// 丝线从箭尾、指尖或冲刺者身后抽出，尾端随距离散开。
float ribbon(vec2 p,float t,float sd,float aa,out float hot){
  float u=p.x*.5+.5;
  float front=1.-smoothstep(.88,1.,u);
  float amp=(1.-u)*(.8+.12*cos(sd));
  float n=fbm(vec2(p.x*4.-3.*t,sd+p.y*9.));
  float y=p.y+amp*.44*sin(u*4.+sd+t*5.);
  float stroke=edge(y,.022+.11*u,aa);
  float filaments=edge(y-amp*(.46+.13*sin(sd+u*7.)),.035,aa)
                 +edge(y+amp*.54,.028,aa);
  hot=stroke*u*.6;
  return (max(stroke,filaments*.74)*(.4+.6*n)+exp(-abs(y)*4.)*.24)*front*smoothstep(0.,.8,u);
}

float finger(vec2 p,vec2 a,vec2 b,float width){
  vec2 ab=b-a;
  float t=clamp(dot(p-a,ab)/dot(ab,ab),0.,1.);
  return length(p-a-ab*t)-width*(1.-.22*t);
}

// 掌风先压出一层弧面，余气在两边回卷。
float palm(vec2 p,float sd,float t,float aa,out float hot){
  float d=length((p-vec2(-.05,0.))*vec2(1.05,1.));
  float rim=.79-d;
  float light=1.-smoothstep(.0,.16,abs(rim));
  float body=(1.-smoothstep(.12,.8,d))*.45;
  float brush=fbm(vec2(p.y*3.+sd,rim*13.+t));
  float curve=smoothstep(-.7,.6,p.x)*(1.-smoothstep(.67,.85,abs(p.y)));
  float band=edge(rim,.026,aa)+.5*edge(rim-.19,.015,aa);
  vec2 q=(p+vec2(.11,.02))*1.1;
  float stamp=length((q+vec2(.08,.0))*vec2(1.,.92))-.31;
  stamp=min(stamp,finger(q,vec2(.02,.16),vec2(.22,.47),.089));
  stamp=min(stamp,finger(q,vec2(.10,.19),vec2(.58,.22),.079));
  stamp=min(stamp,finger(q,vec2(.12,.066),vec2(.62,.059),.078));
  stamp=min(stamp,finger(q,vec2(.1,-.08),vec2(.56,-.094),.075));
  stamp=min(stamp,finger(q,vec2(.05,-.22),vec2(.42,-.25),.071));
  float line=edge(stamp,.026,aa);
  float press=(1.-smoothstep(-aa,aa,stamp))*(.18+.38*brush);
  float seal=(line*.75+press)*(1.-smoothstep(.24,.95,t));
  hot=light*curve*.8+line*.65;
  return max(seal,body*.47+curve*(.6*band+.52*light)*(.56+brush*.65));
}

// 破风的长短两锋。中心不画满一团白，交错的刃口能读出来受力方向。
float impact(vec2 p,float t,float sd,float aa,out float hot){
  float x=p.x;
  float y=p.y+.08*sin(x*2.5+sd)*x;
  float L=1.-smoothstep(.16,.94,abs(x));
  float w=.014+.056*L*L;
  float cut=edge(y,w,aa)*L;
  float glint=edge(y+x*.77,.023,aa)*(1.-smoothstep(.0,.46,abs(x)));
  float line=edge(y-.12*(1.-x),.012,aa)*smoothstep(-.12,.22,x)*L;
  float core=exp(-length(p*vec2(4.5,7.)));
  hot=max(cut,core);
  return max(max(cut,glint),line*.65)+core*.68;
}

// 扇面分出数道不等长的劲气，朝来招的另一侧散开。
float burst(vec2 p,float sd,float aa,out float hot){
  vec2 q=p-vec2(-.29,0.);
  float a=atan(q.y,q.x), r=length(q);
  float lane=a*3.45+sd;
  float id=floor(lane);
  float h=fract(sin(id*37.7+sd*9.)*4375.5);
  float extent=.28+.96*h;
  float w=abs(fract(lane)-.5)*r;
  float brush=(1.-smoothstep(.02,extent,r))*smoothstep(-.1,.35,q.x);
  float rays=edge(w,.14*(1.-min(r/extent,1.)),aa*1.8)*brush;
  hot=rays*.9;
  return max(rays,exp(-r*7.)*.63);
}

// 破绽散开时余下的半圈气弧。
float wake(vec2 p,float a,float r,float t,float sd,float aa,out float hot){
  float ang=a+sd;
  float lane=sin(ang*3.+.25*sin(ang*7.));
  float d=r-.76+.022*lane;
  float w=.008+.026*smoothstep(-.55,.92,lane);
  float gap=smoothstep(-.64,.68,lane);
  float hair=fbm(p*4.+r*12.);
  float f=edge(d,w,aa)*gap + edge(d+.095,.014,aa)*(.85-gap*.7)*hair;
  hot=f*.62;
  return (f+(1.-smoothstep(.0,.28,abs(d)))*gap*hair*.34)*(1.-.5*t);
}

// 同一批次内取龙首的笔稿。腰部的起伏在颈部收住，逆向出掌也保持双角朝上。
uniform sampler2D uDragon;
float dragon(vec2 p,float t,float aa,inout vec3 c,out float hot){
  float u=p.x*.5+.5, end=smoothstep(.28,.88,u);
  float bend=.38*sin(p.x*6.3-t*16.)*(1.-end);
  float y=p.y-bend;
  float w=.27*smoothstep(-.04,.68,u);
  float h=abs(y), d=h-w;
  float fiber=fbm(vec2(u*10.-t*8.,y*19.));
  float scale=.5+.5*cos(u*118.-t*9.+abs(y)*13.);
  float neck=1.-smoothstep(.71,.85,u);
  float ribbon=exp(-abs(y-w*.75)*8.)*.55+edge(d,.015,aa)*.8;
  float tail=(1.-smoothstep(.13,.32,h))*.45+edge(y-.4,.012,aa)*fiber;
  float body=(1.-smoothstep(-aa,aa,d))*(.45+.26*fiber+.22*scale);
  float halo=exp(-length((p-vec2(.59,0.))*vec2(3.7,2.8)))*.86;
  float m=max(max(ribbon+body*.5,body)+tail*.4,halo)*neck*smoothstep(.04,.37,u);
  vec2 st=vec2((u-.44)/.56,(p.y-.03*sin(t*16.))*.5+.5);
  vec4 head=texture2D(uDragon,clamp(st,vec2(0.),vec2(1.)));
  hot=mix((ribbon+.17*scale)*.55,smoothstep(.78,.99,head.r),head.a);
  c=mix(c,mix(vec3(.28,.07,.016),vec3(1.,.68,.17),smoothstep(.14,.75,head.r)),head.a);
  return max(m,head.a*.99);
}

float fissure(vec2 p,float a,float r,float t,float sd,float aa,out float hot){
  float shake=fbm(p*8.+sd);
  float n=a*1.75+sd+.8*shake+.65*noise(vec2(r*18.,sd));
  float ray=abs(fract(n)-.5);
  float end=.54+.43*fract(sin(floor(n)*3.71+sd)*4325.);
  float width=.019*(1.-smoothstep(.15,1.,r));
  float split=abs(fract(n+max(.0,r-.26)*1.2)-.5);
  float twig=edge(split*r,width*.55,aa)*smoothstep(.25,.37,r)*(1.-smoothstep(.37,.64,r));
  float path=max(edge(ray*r,width,aa),twig);
  float grow=smoothstep(.0,.13,t);
  float fade=1.-smoothstep(end*.48,end,r+(1.-grow)*.6);
  hot=path*fade*(1.-smoothstep(.0,.55,t));
  return (path+.22*shake)*fade*(1.-t);
}

float sword(vec2 p,float aa,out float hot){
  float tip=1.-smoothstep(.61,.98,p.x);
  float y=abs(p.y);
  float blade=edge(y,.143*tip,aa)*smoothstep(-.51,-.4,p.x)*tip;
  float spine=edge(y,.026,aa)*blade;
  float hilt=edge(p.x+.48-y*.11,.058,aa)*(1.-smoothstep(.41,.62,y));
  float grip=edge(y,.085,aa)*smoothstep(-.93,-.86,p.x)*(1.-smoothstep(-.56,-.42,p.x));
  float pommel=edge(length((p+vec2(.85,0.))*vec2(1.85,1.)),.154,aa);
  hot=spine+.45*hilt;
  return max(max(blade,hilt),max(grip,pommel))+.38*exp(-4.*y)*(1.-smoothstep(.35,.97,abs(p.x)));
}

float spark(vec2 p,float sd,float t,float aa,out float hot){
  float a=atan(p.y,p.x), r=length(p);
  float u=(a+3.14159)*1.43+sd;
  float len=.33+.6*fract(sin(floor(u)*35.1+sd)*827.);
  float fall=1.-smoothstep(.04,len,r);
  float ray=edge((fract(u)-.5)*r,.027*fall,aa)*fall;
  hot=ray+exp(-7.*r);
  return (ray+exp(-4.5*r))*(1.-t*.55);
}

float quake(vec2 p,float r,float a,float sd,float t,float aa,out float hot){
  float grit=fbm(vec2(a*6.+sd,6.*r-t*3.));
  float q=.91-r+.06*(grit-.5);
  float body=smoothstep(.0,.03,q)*(1.-smoothstep(.05,.35,q));
  float gap=smoothstep(.28,.69,grit);
  float lip=edge(q,.016,aa);
  float streak=edge(q-.142+.07*sin(a*3.),.009,aa)*(1.-gap);
  hot=lip*gap;
  return (body*grit*.68+lip*(.2+.82*gap)+streak*.52)*(1.-t*.65);
}
`;
