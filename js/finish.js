// The "camera": contact shadows in corners, glow around lamps, sunlight caught in the haze, then color and film grain.
import * as T from "three";

const quadVert = "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }";
const pass = (uniforms, fragmentShader) => new T.ShaderMaterial({ uniforms, vertexShader: quadVert, fragmentShader: "varying vec2 vUv;\n" + fragmentShader, depthTest: false, depthWrite: false });
const u = (value) => ({ value });

export function createFinish(renderer) {
  const half = { type: T.HalfFloatType, depthBuffer: false };
  const main = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 });
  main.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
  const ao = new T.WebGLRenderTarget(4, 4, half), aoB = ao.clone(), g1 = ao.clone(), g2 = ao.clone(), rays = ao.clone();
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new T.Scene();
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const draw = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(scene, cam); };

  const view = `uniform sampler2D depth; uniform mat4 inv; uniform vec2 px;
    vec3 at(vec2 p){ vec4 v=inv*vec4(vec3(p,texture2D(depth,p).x)*2.-1.,1.); return v.xyz/v.w; }`;
  const aoMat = pass({ depth: u(main.depthTexture), inv: u(new T.Matrix4()), px: u(new T.Vector2()), radius: u(1), scale: u(1) }, `${view}
    uniform float radius, scale;
    void main(){
      if(texture2D(depth,vUv).x>.99999){ gl_FragColor=vec4(1.); return; }
      vec3 p=at(vUv), l=at(vUv-vec2(px.x,0.)), r=at(vUv+vec2(px.x,0.)), b=at(vUv-vec2(0.,px.y)), t=at(vUv+vec2(0.,px.y));
      vec3 dx=abs(l.z-p.z)<abs(r.z-p.z)?p-l:r-p, dy=abs(b.z-p.z)<abs(t.z-p.z)?p-b:t-p;
      vec3 n=normalize(cross(dx,dy));
      float a=6.2831*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), sum=0.;
      float reach=min(scale*radius/-p.z,.16);
      for(int i=0;i<14;i++){
        float k=(float(i)+.5)/14., an=a+float(i)*2.39996;
        vec3 v=at(vUv+vec2(cos(an)*px.x/px.y,sin(an))*k*reach)-p;
        float d2=dot(v,v);
        sum+=max(0.,dot(v,n)-.012*-p.z*.12-.004)/(d2+.002)*smoothstep(radius*radius,0.,d2)*sqrt(d2+.0001);
      }
      gl_FragColor=vec4(vec3(clamp(1.-sum*.155,0.,1.)),1.);
    }`);
  const blurMat = pass({ map: u(ao.texture), depth: u(main.depthTexture), inv: u(new T.Matrix4()), px: u(new T.Vector2()) }, `${view} uniform sampler2D map;
    void main(){ float z=at(vUv).z, s=0., w=0.;
      for(int x=-2;x<=2;x++) for(int y=-2;y<=2;y++){ vec2 q=vUv+vec2(x,y)*px; float k=exp(-abs(at(q).z-z)*14./max(1.,-z*.25)); s+=texture2D(map,q).x*k; w+=k; }
      gl_FragColor=vec4(vec3(s/w),1.); }`);
  const glowMat = pass({ map: u(null), dir: u(new T.Vector2()), cut: u(0) }, `uniform sampler2D map; uniform vec2 dir; uniform float cut;
    void main(){ vec3 s=vec3(0.); float w=0.;
      for(int i=-8;i<=8;i++){ float k=exp(-float(i*i)/26.); vec3 c=min(texture2D(map,vUv+dir*float(i)).rgb,vec3(6.)); float l=max(c.r,max(c.g,c.b)); s+=c*max(0.,l-cut)/max(l,.001)*k; w+=k; }
      gl_FragColor=vec4(s/w,1.); }`);
  // Shafts of light: walk from each spot toward the sun and add up how much open sky is on the way
  const rayMat = pass({ map: u(main.texture), depth: u(main.depthTexture), sun: u(new T.Vector2()), aspect: u(1) }, `uniform sampler2D map, depth; uniform vec2 sun; uniform float aspect;
    void main(){ vec2 d=sun-vUv; float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), s=0., w=0.;
      for(int i=0;i<36;i++){ float t=(float(i)+j)/36.; vec2 p=vUv+d*t; float k=.25+t;
        if(p.x>0.&&p.x<1.&&p.y>0.&&p.y<1.) s+=step(.99999,texture2D(depth,p).x)*k*min(texture2D(map,p).r,4.)*.4; w+=k; }
      float r=length(d*vec2(aspect,1.)); gl_FragColor=vec4(vec3(s/w*exp(-r*2.4)),1.); }`);
  const out = pass({ rays: u(rays.texture), depth: u(main.depthTexture), inv: u(new T.Matrix4()), sunDir: u(new T.Vector3()), sunny: u(0), shafts: u(0), map: u(main.texture), ao: u(aoB.texture), glow: u(g2.texture), shade: u(1), seed: u(0), rush: u(0), veil: u(0), travel: u(0), aspect: u(1), mid: u(new T.Vector2(0.5, 0.5)) }, `uniform sampler2D map, ao, glow, rays, depth; uniform mat4 inv; uniform vec3 sunDir; uniform float sunny, shafts, shade, seed, rush, veil, travel, aspect; uniform vec2 mid;
    #include <common>
    #include <dithering_pars_fragment>
    void main(){
      vec3 c=texture2D(map,vUv).rgb; float a=mix(1.,texture2D(ao,vUv).x,shade), l=dot(c,vec3(.3,.6,.1));
      c*=mix(vec3(a),vec3(1.),smoothstep(.7,2.,l)); c+=texture2D(glow,vUv).rgb*.32;
      if(sunny>.001){ float z=texture2D(depth,vUv).x; // haze: far things soften, and glow if they are toward the sun
        if(z<.99999){ vec4 v=inv*vec4(vec3(vUv,z)*2.-1.,1.); vec3 p=v.xyz/v.w; float far=length(p), f=max(dot(p/far,sunDir),0.);
          float thick=(1.-exp(-max(0.,far-12.)/420.))*sunny; c=mix(c,mix(vec3(.36,.28,.36),vec3(1.25,.45,.17),pow(f,5.)),thick*(.22+.5*f*f)); }
        c+=vec3(1.,.52,.2)*texture2D(rays,vUv).r*shafts; }
      if(rush>.001||veil>.001){ // teleport: smear outward from where the camera is heading, then streaks of light
        vec2 d=vUv-mid; float j=rand(gl_FragCoord.xy*.013); vec3 s=vec3(0.);
        for(int i=0;i<18;i++) s+=min(texture2D(map,vUv-d*rush*.5*(float(i)+j)/18.).rgb,vec3(5.));
        c=mix(mix(c,s/18.,smoothstep(0.,.12,rush)),vec3(.012,.016,.04),veil);
        vec2 e=d*vec2(aspect,1.); float r=length(e)+1e-4, a=atan(e.y,e.x)*28.;
        for(int i=0;i<2;i++){ float id=floor(a)+float(i)*91., q=fract(a)-.5, h1=rand(vec2(id,1.3)), h2=rand(vec2(id,7.7));
          float along=fract(log(r)*.42*(.6+h2)+h1*9.-travel*(.5+h2)), line=smoothstep(.5,0.,abs(q)/(.25+.5*h2))*smoothstep(0.,.75,along)*smoothstep(1.,.92,along);
          c+=mix(vec3(1.5,.85,.42),vec3(.55,.75,1.5),step(.5,h2))*line*step(.35,h1)*smoothstep(.03,.6,r)*rush*rush*1.1; a=a*1.7+13.; }
      }
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      vec3 g=gl_FragColor.rgb; float y=dot(g,vec3(.2126,.7152,.0722));
      g=mix(vec3(y),g,mix(1.02,1.12,sunny)); g=pow(max(g,0.),vec3(1.2))*1.16;
      vec2 e=vUv-.5; g*=1.-dot(e,e)*.5; gl_FragColor.rgb=g;
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(rand(gl_FragCoord.xy*.01+seed)-.5)*.022;
    }`);
  out.toneMapped = true;
  const dir = new T.Vector3(), at = new T.Vector3();

  return {
    size(w, h, ratio, small) {
      const W = Math.round(w * ratio), H = Math.round(h * ratio), k = small ? 0.5 : 0.6;
      main.setSize(W, H); main.depthTexture.image.width = W; main.depthTexture.image.height = H;
      for (const t of [ao, aoB]) t.setSize(Math.round(W * k), Math.round(H * k));
      for (const t of [g1, g2, rays]) t.setSize(W >> 2, H >> 2);
      aoMat.uniforms.px.value.set(1 / (W * k), 1 / (H * k)); blurMat.uniforms.px.value.copy(aoMat.uniforms.px.value);
    },
    render(world, camera, radius, trip, sun) {
      renderer.setRenderTarget(main); renderer.render(world, camera);
      const A = aoMat.uniforms;
      A.inv.value.copy(camera.projectionMatrixInverse); blurMat.uniforms.inv.value.copy(camera.projectionMatrixInverse);
      A.radius.value = radius; A.scale.value = camera.projectionMatrix.elements[5] * 0.5;
      draw(aoMat, ao); draw(blurMat, aoB);
      const G = glowMat.uniforms;
      G.map.value = main.texture; G.cut.value = 0.95; G.dir.value.set(1.6 / g1.width, 0); draw(glowMat, g1);
      G.map.value = g1.texture; G.cut.value = 0; G.dir.value.set(0, 1.6 / g1.height); draw(glowMat, g2);
      const O = out.uniforms;
      O.sunny.value = sun?.amount ?? 0; O.shafts.value = 0;
      if (O.sunny.value > 0.001) {
        O.inv.value.copy(camera.projectionMatrixInverse);
        dir.copy(sun.dir).transformDirection(camera.matrixWorldInverse); O.sunDir.value.copy(dir);
        if (dir.z < -0.15) {
          at.copy(dir).multiplyScalar(300).applyMatrix4(camera.projectionMatrix);
          const x = at.x * 0.5 + 0.5, y = at.y * 0.5 + 0.5, off = Math.max(0, Math.abs(at.x) - 1, Math.abs(at.y) - 1);
          O.shafts.value = 0.5 * O.sunny.value * Math.max(0, 1 - off / 0.8);
          rayMat.uniforms.sun.value.set(x, y); rayMat.uniforms.aspect.value = main.width / main.height;
          if (O.shafts.value > 0) draw(rayMat, rays);
        }
      }
      O.rush.value = trip?.rush ?? 0; O.veil.value = trip?.veil ?? 0; O.travel.value = trip?.travel ?? 0; O.aspect.value = main.width / main.height;
      if (trip) O.mid.value.copy(trip.mid);
      draw(out, null);
    },
  };
}
