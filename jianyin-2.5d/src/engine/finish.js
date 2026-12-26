// 碎冰保留锐角。按碎片正反面换色，转动时也能看清棱边。
export const FINISH_GLSL = /* glsl */`
float crystal(vec2 p,float seed,float t,inout vec3 c,out float hot){
  float slope=.28+.14*sin(seed*3.);
  float h=p.y-p.x*slope;
  float d=max(abs(p.x+.24*h)*.92+abs(h)*.64, abs(h-.09*p.x));
  float aa=max(fwidth(d)*.51,.02);
  float light=.5+.5*cos(seed*3.7+6.*t);
  float ridge=h+p.x*.19-.14;
  c=mix(c*vec3(.24,.48,.61),c, smoothstep(-aa,aa,ridge)*.8+light*.2);
  hot=edge(ridge,.044,aa)*.74+edge(d-.88,.065,aa)*(.45+light*.54);
  return 1.-smoothstep(.89-aa,.89+aa,d);
}

// 最粗的一笔朝向来处。内外两道干笔错开收锋，角色正面仍留得出剑。
float bearing(vec2 p,float t,float a,float r,float aa,inout vec3 c){
  float u=abs(a);
  float wet=1.-smoothstep(.035,.61,u);
  float q=r-.78-.13*t+.06*a+.017*sin(a*5.+t*3.);
  float grit=fbm(vec2(a*8.,p.x*18.+t));
  float w=(.018+.039*wet)*(.74+grit*.32);
  float body=edge(q,w,aa);
  float lip=edge(q+.009,w*.26,aa);
  float ink=edge(q,w+.023,aa)*wet;
  float strand=edge(q-.09+.055*a,.012,aa)*(1.-smoothstep(.13,.57,abs(a-.2)));
  float fiber=edge(q+.074-.083*a,.012,aa)*(1.-smoothstep(.05,.39,abs(a+.2)));
  c=mix(c*.19,c,max(body, strand+fiber));
  c=mix(c,vec3(1.,.94,.66),lip*wet*.65);
  return max(ink,max(strand,fiber)*(.18+.6*grit))*(1.-t*.5);
}

// 热气上升时顺倒势略弯。炎心先熄，外侧细焰再化成星点。
float ember(vec2 p,float seed,float t,inout vec3 c,out float hot){
  float u=p.y*.5+.5;
  float drift=.025+.22*u*u;
  float x=p.x+(sin(seed+u*6.-t*9.)+.6*cos(u*11.-t*12.))*drift;
  vec2 q=vec2(x*2.8+seed,u*2.95-t*4.65);
  float n=fbm(q);
  float n2=fbm(q*1.95+vec2(n,t*1.55));
  float wick=.16+.54*(1.-u);
  float distanceToFire=abs(x)*.91+.89*u-.45*n-.29*n2+.22*t;
  float halo=exp(-3.65*length(vec2(x*.84,u-.34)));
  float flame=1.-smoothstep(.24,.46,distanceToFire);
  float taper=smoothstep(.06,.32,u)*(1.-smoothstep(.79,1.,u))*(1.-smoothstep(.68,1.,abs(p.x)));
  float curl=edge(abs(x)-wick*n,.036,.027)*flame;
  c=mix(vec3(.84,.084,.019),vec3(1.,.62,.087),clamp(.9-distanceToFire,0.,1.));
  hot=(1.-smoothstep(-.12,.22,distanceToFire))*.78+curl*.34;
  return (flame*.87+halo*.73+curl*.22)*taper;
}

// 飞出的劲力要有可见的尖端。明暗两半帮助区分飞行方向和地面弹道。
float needle(vec2 p,float t,float seed,float aa,inout vec3 c,out float hot){
  float u=p.x*.5+.5;
  float spine=abs(p.y+.032*cos(seed+12.*t));
  float kite=max(spine+max(.0,p.x-.12)*.88,spine+.53*(.18-p.x));
  float tip=1.-smoothstep(.62-aa,.62+aa,kite);
  float lip=edge(kite-.63,.055,aa);
  float tail=edge(spine-.24-.19*sin(u*4.+t*8.),.065,aa)*(1.-smoothstep(-.4,.05,p.x));
  float light=1.-smoothstep(-.12,.095,p.y+.035);
  c=mix(c*.15,c,light*.61+tip*.32);
  c=mix(c,vec3(.96,.94,.64),lip*.83);
  hot=edge(spine,.04,aa)*tip*.83+lip*.54;
  return max(max(tip,lip),tail*.73)*smoothstep(-1.,-.52,p.x);
}
`;
