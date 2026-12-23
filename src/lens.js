// The hero light: two streams (Tic's mint, Toc's rose) bending around a quiet centre where the headline sits.
import { reduced } from './ui.js';

const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAG = `precision highp float;
uniform vec2 res, hole, mouse; uniform float t, dive, dpr, intro;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.55+noise(p*2.1+7.)*.3+noise(p*4.3+3.)*.15;}
void main(){
  vec2 px=(gl_FragCoord.xy-.5*res)/dpr;
  px-=mouse*10.;
  vec2 h=hole*(1.+dive*2.6);
  vec2 q=px/h; float r=length(q); float a=atan(q.y,q.x);
  float side=abs(q.x)/max(r,.001);
  // threads run around the ring and flow outward along each side
  float drift=t*.05;
  float strands=fbm(vec2(cos(a)*2.4+drift,r*26.+sin(a)*3.))*.6+fbm(vec2(sin(a)*4.+7.,cos(a)*1.5+r*11.-drift*3.))*.4;
  float d=r-1.-(strands-.5)*.10;
  float thick=mix(.24,.55,pow(side,3.));
  float ring=exp(-max(d,0.)/thick*1.55);
  float w=.17+.70*exp(-max(abs(q.x)-1.,0.)*2.1);
  float stream=exp(-pow(q.y/w,2.)*1.5)*smoothstep(.9,1.25,abs(q.x));
  float edge=smoothstep(-.10,.16,d);
  float l=max(ring,stream*.95)*edge;
  l*=.78+.85*strands;
  l*=intro*(1.-smoothstep(.75,1.,dive));
  // halftone where the light is soft
  vec2 g=mod(gl_FragCoord.xy/dpr,4.)-2.;
  float dots=smoothstep(1.9,.3,length(g)-l*1.7);
  l*=mix(.72+.28*dots,1.,smoothstep(.7,1.,l));
  float k=smoothstep(-.55,.55,q.x+(strands-.5)*.8);
  vec3 mint=vec3(.70,.92,.86), rose=vec3(.96,.70,.75);
  vec3 c=mix(mint,rose,k);
  c=mix(c*c*.92,mix(c,vec3(1.),.45),smoothstep(.35,1.05,l));
  vec3 bg=vec3(.0353,.0314,.0078);
  gl_FragColor=vec4(bg+c*l*(1.-bg),1.);
}`;

/** `measure()` returns the content box in CSS px; the dark centre is sized to hold it. */
export function mountLens(canvas, measure) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
  if (!gl) return { set() {}, destroy() {} };
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(prog, 0, 'p');
  gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['res', 'hole', 'mouse', 't', 'dive', 'dpr', 'intro'].map((n) => [n, gl.getUniformLocation(prog, n)]));

  const still = reduced();
  const s = { dive: 0, intro: still ? 1 : 0, mx: 0, my: 0, tx: 0, ty: 0 };
  let dpr = 1, hole = [300, 250], raf = 0, visible = true;
  const start = performance.now();

  function size() {
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = canvas.clientWidth * dpr;
    canvas.height = canvas.clientHeight * dpr;
    gl.viewport(0, 0, canvas.width, canvas.height);
    const [w, h] = measure();
    const r = Math.min(Math.hypot(w, h) / 2 + 24, canvas.clientHeight * 0.44);
    hole = [Math.max(r, w / 2 + 10), r];
    draw();
  }
  function draw() {
    gl.uniform2f(u.res, canvas.width, canvas.height);
    gl.uniform2f(u.hole, ...hole);
    gl.uniform2f(u.mouse, s.mx, s.my);
    gl.uniform1f(u.t, still ? 8 : 8 + (performance.now() - start) / 1000);
    gl.uniform1f(u.dive, s.dive);
    gl.uniform1f(u.dpr, dpr);
    gl.uniform1f(u.intro, s.intro);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function loop() {
    s.mx += (s.tx - s.mx) * 0.05;
    s.my += (s.ty - s.my) * 0.05;
    draw();
    raf = visible ? requestAnimationFrame(loop) : 0;
  }
  const move = (e) => { s.tx = (e.clientX / innerWidth - 0.5) * 2; s.ty = (0.5 - e.clientY / innerHeight) * 2; };
  const ro = new ResizeObserver(size);
  ro.observe(canvas);
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !still && !raf) loop();
  });
  io.observe(canvas);
  if (!still) addEventListener('pointermove', move, { passive: true });
  document.fonts.ready.then(size);
  return {
    state: s,
    destroy() { visible = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); removeEventListener('pointermove', move); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
