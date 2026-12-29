// Makes surfaces look used: stains, uneven color, fine bumps, and rooms behind windows.
// Everything here is calculated on the graphics card, so there are no image files to load.
const NOISE = `
varying vec3 vWp;
float hh(vec3 p){p=fract(p*.3183099+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float cloud(vec3 p){return vn(p)*.55+vn(p*2.7+4.)*.3+vn(p*7.1+9.)*.15;}
`;
const hook = (mat, key, edit) => {
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\n" + NOISE);
    edit(s);
  };
  mat.customProgramCacheKey = () => key;
  return mat;
};
const after = (s, chunk, code) => { s.fragmentShader = s.fragmentShader.replace(`#include <${chunk}>`, `#include <${chunk}>\n${code}`); };
const f = (n) => n.toFixed(4);

// vary: patchy color. grime: dirt low on walls and streaks running down.
// bump: height of fine texture in meters, at `size` bumps per meter. wear: how much paint has rubbed off.
// shade: darken the paint where the baked shadow image (aoMap) says a spot is tucked away.
export function weather(mat, opts = {}) {
  const { vary = 0.25, grime = 0, bump = 0, size = 30, wear = 0, patch = 0.45, shade = false } = opts;
  mat.userData.weather = opts;
  return hook(mat, `w${[vary, grime, bump, size, wear, patch, shade]}`, (s) => {
    after(s, "color_fragment", `
      float blot=cloud(vWp*${f(patch)}), fine=mix(cloud(vWp*${f(patch * 9)}),.5,smoothstep(25.,75.,length(vViewPosition)));
      diffuseColor.rgb*=1.+${f(vary)}*((blot-.5)*1.5+(fine-.5)*.9);
      ${grime ? `float run=vn(vec3(vWp.x*2.6,vWp.y*.22,vWp.z*2.6))*vn(vec3(vWp.x*9.,vWp.y*.5,vWp.z*9.));
      float low=smoothstep(1.5,.0,vWp.y+blot*.8);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.47,.42),${f(grime)}*clamp(low*.8+smoothstep(.22,.62,run)*.75,0.,1.));` : ""}
      ${wear ? `diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.06),${f(wear)}*smoothstep(.42,.62,cloud(vWp*vec3(5.,1.,5.))));` : ""}
      ${shade ? `float tucked=1.-texture2D(aoMap,vAoMapUv).r; diffuseColor.rgb*=mix(vec3(1.),vec3(.42,.37,.33),smoothstep(.1,1.,tucked)*(.7+.5*fine));` : ""}`);
    after(s, "roughnessmap_fragment", "roughnessFactor=clamp(roughnessFactor+(fine-.5)*.3+(blot-.5)*.2,.05,1.);");
    if (bump) after(s, "normal_fragment_maps", `
      { float fade=1.-smoothstep(6.,28.,length(vViewPosition));
        if(fade>0.){ float hgt=(vn(vWp*${f(size)})*.6+vn(vWp*${f(size * 2.3)})*.4)*${f(bump)}*fade;
        vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx);
        float det=dot(sx,r1); vec3 gr=sign(det)*(dFdx(hgt)*r1+dFdy(hgt)*r2);
        normal=normalize(abs(det)*normal-gr); } }`);
  });
}

// Fakes a furnished room behind flat glass by tracing the view into an imaginary box.
export function rooms(mat, power) {
  return hook(mat, `r${power}`, (s) => after(s, "emissivemap_fragment", `
    { vec3 gn=normalize(cross(dFdx(vWp),dFdy(vWp))), rd=normalize(vWp-cameraPosition);
      if(dot(gn,rd)>0.) gn=-gn;
      bool side=abs(gn.x)>abs(gn.z);
      vec3 S=vec3(3.4,3.7,4.2), q=vec3(side?vWp.z:vWp.x,vWp.y-.2,0.), d=vec3(side?rd.z:rd.x,rd.y,max(.02,dot(rd,-gn)));
      vec2 cell=floor(q.xy/S.xy); q.xy-=cell*S.xy;
      vec3 id=vec3(cell,floor((side?vWp.x:vWp.z)*.2)); float a=hh(id+.5), b=hh(id+7.3), e=hh(id+13.7);
      vec3 far=vec3(d.x>0.?S.x:0.,d.y>0.?S.y:0.,S.z), t3=(far-q)/(abs(d)+1e-4)*sign(d);
      float t=min(t3.x,min(t3.y,t3.z)); vec3 h=q+d*t;
      vec3 wall=a<.35?vec3(.62,.54,.42):a<.6?vec3(.42,.45,.38):a<.8?vec3(.66,.6,.52):vec3(.5,.33,.26), c=wall;
      if(t==t3.y) c=d.y>0.?vec3(.7,.66,.6):vec3(.24,.15,.1);
      else if(t==t3.z){ vec2 g=vec2(h.x/S.x,h.y);
        if(b<.55){ float sh=step(.12,g.x)*step(g.x,.88)*step(g.y,2.5); vec2 k=vec2(h.x*7.,h.y*2.4);
          c=mix(c,mix(vec3(.13,.08,.05),vec3(.5,.3,.2)*(.35+hh(vec3(floor(k),e))),step(.12,fract(k.y))*step(.15+.5*hh(vec3(floor(k),2.)),1.-fract(k.y)*.6)),sh); }
        else { vec2 w=abs(vec2(h.x-S.x*.5,h.y-1.8)); c=mix(c,vec3(.1),step(w.x,.6)*step(w.y,.42)); c=mix(c,vec3(.55,.5,.4)*(.6+.6*vn(vec3(h.xy*5.,e))),step(w.x,.53)*step(w.y,.35)); } }
      vec3 lampAt=vec3(S.x*(.3+.4*b),S.y*.8,1.7); float dl=length(h-lampAt);
      vec3 col=c*(.12+1.5/(.5+dl*dl));
      float tm=1.35/d.z; vec3 m=q+d*tm; float top=.55+1.*hh(vec3(floor(m.x*1.4),id.y,e)); // tables, racks
      if(tm<t&&m.y<top&&m.y>0.) col=vec3(.07,.045,.03)*(.6+m.y);
      vec3 toL=lampAt-q; float near=length(cross(toL,d)); col+=vec3(1.5,1.2,.8)*smoothstep(.13,.07,near)*step(dot(toL,d),t);
      if(e>.62){ float cx=abs(q.x+d.x*.15/d.z-S.x*.5)/S.x; float fold=.75+.25*sin((q.x)*34.); col=mix(col,vec3(.5,.42,.33)*fold*.5,smoothstep(.3,.33,cx)); }
      // From far away the furniture is smaller than a pixel, so use the room's average color
      col=mix(col,wall*.42,smoothstep(28.,75.,length(vWp-cameraPosition)));
      totalEmissiveRadiance=col*vec3(1.,.76,.5)*${f(power)}*(.55+.9*a); }`));
}
