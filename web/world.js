import * as T from 'three'
import { landscape } from './landscape.js'

// Render the building only when the camera or lighting changes. Animate water
// and sky in a separate, inexpensive pass on the GPU.
const vertexShader = `
 varying vec2 vUv;
 void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}
`
const fragmentShader = `
 varying vec2 vUv;
 uniform sampler2D building,sky,clouds,hills;
 uniform float shore,parallax,clock,solar,drift,flock,indoor;
 uniform vec3 weather;
 uniform vec2 lunar;
 uniform float aspect;
 float birds(vec2 uv) {
   vec2 center=vec2(fract(clock*.033+.23)*1.5-.24,.675+.04*sin(clock*.24));
   vec2 v=(uv-center)*vec2(aspect,1.);
   if(abs(v.x)>.24||abs(v.y)>.10)return 0.;
   float coverage=0.;
   for(int i=0;i<7;i++){
     float j=float(i);
     vec2 q=v-vec2(-.026*j,.011*j*(mod(j,2.)*2.-1.)+.006*sin(j*2.+clock));
     float x=abs(q.x)/(.01+.002*sin(j));
     float wing=x*(.005*sin(5.*clock+j)+.007*(1.-x));
     coverage+= (1.-smoothstep(.0003,.0015,abs(q.y-wing)))*(1.-smoothstep(.7,1.,x));
   }
   return clamp(coverage,0.,1.);
 }
 float hash(vec2 v){
   vec3 q=fract(vec3(v.xyx)*.1031);
   q+=dot(q,q.yzx+33.33);
   return fract((q.x+q.y)*q.z);
 }
 vec3 viewAt(vec2 uv){
   vec2 xy=vec2(uv.x,1.-(1.-uv.y)/shore);
   vec2 skyUV=vec2(.5+(xy.x-.5)*.957+parallax*.019,1.-(1.-uv.y)/mix(shore,.74,.86));
   vec3 skyColor=texture2D(sky,skyUV).rgb;
   vec2 point=floor(skyUV*vec2(600.,400.));
   float pulse=sin(clock*1.9+hash(point)*18.);
   float neighbor=texture2D(sky,skyUV+vec2(.004,0.)).r;
   float star=smoothstep(.04,.34,skyColor.r-neighbor)*smoothstep(.27,.55,xy.y);
   float moon=distance(skyUV,lunar);
   float tinyMoon=distance(skyUV,vec2(.86,.46));
   skyColor+=star*pulse*.29*solar*smoothstep(.04,.05,min(moon,tinyMoon));
   vec4 haze=texture2D(clouds,vec2(.5+(xy.x-.5)*.79+drift+parallax*.043,xy.y));
   vec4 hill=texture2D(hills,vec2(.5+(xy.x-.5)*.77+parallax*.107,xy.y));
   float cloud=weather.x;
   vec3 backdrop=mix(skyColor,haze.rgb,min(1.,haze.a*(1.+3.*cloud)));
   backdrop=mix(backdrop,vec3(.42,.49,.56),cloud*(.33+.43*haze.a));
   if(flock>.5)backdrop=mix(backdrop,vec3(.073,.109,.176),.91*birds(uv));
   vec3 col=mix(backdrop,hill.rgb,hill.a);
   vec4 m=texture2D(building,uv);
   vec3 surface=m.rgb/max(.001,m.a);
   surface=mix(12.92*surface,1.055*pow(max(surface,vec3(0.)),vec3(.416667))-.055,step(vec3(.0031308),surface));
   // Candle shimmer on emissive amber details, without re-rendering the mesh.
   float amber=smoothstep(.26,.76,surface.r-surface.b)*smoothstep(.78,.99,surface.r);
   surface+=amber*(.039*sin(4.1*clock+uv.x*46.)+.024*sin(6.8*clock+uv.y*31.));
   vec3 result=mix(col,surface,m.a);
   if(indoor<.5){
     result=mix(result,vec3(.69,.74,.79),(.16+.38*(1.-uv.y))*weather.y);
     if(weather.z>.5){
       vec2 drops=vec2((uv.x+.12*uv.y)*135.*aspect,uv.y*12.+clock*13.);
       float line=hash(floor(drops));
       float streak=(1.-smoothstep(.008,.18,abs(fract(drops.x)-.5)))*smoothstep(.78,.99,line);
       result+=streak*.29*sin(fract(drops.y)*3.14159);
     }
   }
   return result;
 }
 void main(){
   float below=1.-vUv.y-shore;
   if(below<=0.){
     gl_FragColor=vec4(viewAt(vUv),1.);
   }else{
     vec2 q=vUv*vec2(29.,620.);
     float t=clock*1.03;
     float r=sin(q.y*1.45+sin(q.x*.8+t)+t);
     float chop=hash(vec2(floor(q.y*1.8),floor(q.x*.55)))-.5;
     float wave=.58*r+.53*sin(q.y*3.12+q.x*1.9-t*1.7)+chop*.69;
     vec2 reflected=vec2(vUv.x+(.0006+below*.066)*wave,1.-shore+below*1.38+(.0004+below*.056)*(wave+chop));
     vec3 water=viewAt(reflected);
     float shine=max(wave-.74,0.)*.14;
     water=mix(water,vec3(.025,.078,.149),.27+.73*smoothstep(.0,.265,below));
     gl_FragColor=vec4(water+shine*(1.-smoothstep(.0,.26,below)),1.);
   }
 }
`
export function world(renderer, scene, cam) {
  const rt = new T.WebGLRenderTarget(1, 1, { samples: 4, depthBuffer: true })
  const sheets = Array.from({ length: 3 }, () => document.createElement('canvas'))
  const [sky, clouds, hills] = sheets.map((canvas) => {
    const tex = new T.CanvasTexture(canvas)
    tex.generateMipmaps = false
    tex.minFilter = T.LinearFilter
    return tex
  })
  const uniforms = {
    sky,
    clouds,
    hills,
    building: rt.texture,
    shore: 0.74,
    parallax: 0,
    clock: 0,
    solar: 0,
    drift: 0,
    flock: 0,
    indoor: 0,
    aspect: 1,
    weather: new T.Vector3(),
    lunar: new T.Vector2(),
  }
  for (const key in uniforms) uniforms[key] = { value: uniforms[key] }
  const composite = new T.Scene(),
    screen = new T.Camera()
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
    }),
  )
  quad.frustumCulled = false
  composite.add(quad)
  let size = '',
    lastPhase = -1
  function resize(w, h, phase, state, weather) {
    uniforms.aspect.value = w / h
    uniforms.weather.value.set(weather?.cloud || 0, Number(!!weather?.fog), Number(!!weather?.rain))
    uniforms.flock.value = Number((phase === 0 || phase === 3) && !weather?.rain)
    uniforms.lunar.value.set(
      state.moon?.x ?? -1,
      1 - Math.max(w < 0.85 * h * 0.74 ? 0.445 : 0.285, state.moon?.y ?? 0),
    )
    const d = Math.min(devicePixelRatio, 2, Math.sqrt(2300000 / (w * h)))
    if (size !== [w, h, d].join()) {
      size = [w, h, d].join()
      // Reallocate WebGL texture storage when the background canvases change size.
      for (const t of [sky, clouds, hills]) t.dispose()
      renderer.setPixelRatio(d)
      renderer.setSize(w, h, false)
      rt.setSize(Math.floor(w * d), Math.floor(h * d))
      sheets[0].width = Math.round(w * d)
      sheets[0].height = Math.round(h * d * 0.74)
      lastPhase = -1
    }
    if (lastPhase !== state) {
      lastPhase = state
      landscape(...sheets, phase, state)
      for (const t of [sky, clouds, hills]) t.needsUpdate = true
      uniforms.solar.value = phase === 4 || phase === 3 || phase === 0 ? 1 : 0
    }
  }
  function render(shore, offset, inside) {
    uniforms.indoor.value = Number(!!inside)
    uniforms.shore.value = shore
    uniforms.parallax.value = offset
    renderer.setRenderTarget(rt)
    renderer.render(scene, cam)
    renderer.setRenderTarget(null)
  }
  function display(elapsed) {
    uniforms.clock.value = elapsed
    uniforms.drift.value = 0.056 * Math.sin(elapsed * 0.071)
    renderer.render(composite, screen)
  }
  return { resize, render, display }
}
