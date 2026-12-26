// 以地面距离控制笔划宽度。箭路很窄，冲锋很长，两者的计时亮线不共用像素宽度。
export const TELEGRAPH_GLSL = /* glsl */`
float warning(int k, vec2 p, vec2 size, float r, float a, float t, float halfAngle,
              float aa, inout vec3 c){
  vec3 burnt=vec3(.36,.037,.01), vermilion=vec3(1.,.235,.075), gold=vec3(1.,.81,.39);
  float soon=smoothstep(.62,.96,t);
  if(k==4){
    vec2 d=p*size*.5;
    float x=d.x+size.x*.5, y=abs(d.y);
    float ax=max(fwidth(x)*.54,.004), ay=max(fwidth(d.y)*.54,.004);
    float u=(p.x+1.)*.5;
    float front=x-size.x*t;
    float wet=1.-smoothstep(-.16,.08,front);
    float tooth=fbm(vec2(d.x*1.65,d.y*7.));
    if(size.y<.58){
      // 飞矢用连续的墨线压住底色，亮锋从发招者一侧掠向落点。
      float tip=1.-smoothstep(.035,.38,abs(front));
      float spine=edge(d.y,.022+.018*wet,ay);
      float dots=smoothstep(.72,.98,cos(x*4.65))*(.12+.41*wet);
      c=mix(burnt,vermilion,clamp(.17+spine+tooth*.18,0.,1.));
      c=mix(c,gold,min(1.,spine*(.12+soon*.38+tip)+dots));
      return (.58+tooth*.21+spine*.34+tip*.5)*smoothstep(-ay,ay,size.y*.5-y);
    }
    float longSide=size.y*.5-y, cap=min(x,size.x-x);
    float b=min(longSide,cap);
    float ab=longSide<cap?ay:ax;
    float rim=edge(b-.035,.023,ab);
    float ink=edge(b-.069,.061,ab);
    float grain=.14+.21*tooth;
    float vein=edge(longSide-.18-.038*tooth,.014,ay);
    float shaft=edge(d.y,.018,ay)*.26;
    float tip=edge(front+y*.42,.036,ax+.35*ay);
    float count=clamp(floor(size.x/1.5),2.,10.);
    float q=fract(u*count)-.58;
    float ticks=edge(q*size.x/count+y*.62,.033,ax+ay*.48)*(1.-smoothstep(.24,.47,abs(p.y)));
    float beat=clamp(ticks*(.55+.4*wet)+tip+shaft,0.,1.);
    c=mix(c,burnt,ink*.93);
    c=mix(c,vermilion,clamp(.85*rim+vein*.55+beat,0.,1.));
    c=mix(c,gold,clamp(.53*rim*(soon+.12)+tip*.94+beat*wet*.57,0.,1.));
    float m=max(grain+wet*.17,ink*.96+rim*.19);
    m=max(m,max(vein*.48,beat*.94));
    return m*smoothstep(-ab,ab,b);
  }
  float border=1.-r;
  if(k==3) border=min(border,(halfAngle-abs(a))*r);
  float unit=2./max(size.x,1.);
  float flame=fbm(p*3.6);
  float ink=edge(border-.069*unit,.081*unit,aa);
  float rim=edge(border-.034*unit,.023*unit,aa);
  float ripple=edge(r-t*.96,.032*unit,aa);
  float curl=edge(border-(.17+.035*flame)*unit,.014*unit,aa);
  float wet=1.-smoothstep(t-.035,t+.012,r);
  float tooth=pow(abs(cos(a*8.)),54.);
  float marks=tooth*edge(1.-r-.23*unit,.087*unit,aa);
  float glaze=.104+flame*.205+wet*.185;
  c=mix(c,burnt,ink*.93);
  c=mix(c,vermilion,max(rim,curl*.7));
  c=mix(c,gold,clamp(ripple*.82+rim*soon*.82+marks*(.45+soon*.34),0.,1.));
  return max(max(glaze+ripple*.56,ink*.95+rim*.22),max(marks*.82,curl*.56))*smoothstep(-aa,aa,border);
}
`;
