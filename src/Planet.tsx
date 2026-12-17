import { memo, useMemo } from "react";
import type { Color, Vector3 } from "three";

// Spherical, seed-varying terrain. The view-facing atmosphere and directional
// light are evaluated separately, so the dark side moves as the camera flies.
const vertexShader = `
varying vec3 local;
varying vec3 viewNormal;
varying vec3 eye;
void main() {
  local = position;
  vec4 point = modelViewMatrix * vec4(position, 1.);
  eye = -point.xyz;
  viewNormal = normalMatrix * normal;
  gl_Position = projectionMatrix * point;
}`;
const fragmentShader = `
varying vec3 local;
varying vec3 viewNormal;
varying vec3 eye;
uniform vec3 tint;
uniform float seed;
float hash(vec3 p) {
  p = fract(p * .1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f*f*(3. - 2.*f);
  vec3 x = vec3(1,0,0), y=x.zxy, z=x.yzx;
  return mix(
    mix(mix(hash(i),hash(i+x),f.x),mix(hash(i+y),hash(i+y+x),f.x),f.y),
    mix(mix(hash(i+z),hash(i+x+z),f.x),mix(hash(i+y+z),hash(i+x+y+z),f.x),f.y),
    f.z);
}
float terrain(vec3 p) {
  float v = 0., a=.51;
  for (int i=0;i<5;i++){
    v += noise(p) * a;
    p = p.yzx*2.12 + 3.5;
    a *= .52;
  }
  return v;
}
void main(){
  vec3 n = normalize(viewNormal);
  vec3 p = normalize(local);
  float ndl = dot(n,normalize(vec3(-.66,.81,.36)));
  float rim = pow(1.-clamp(dot(n, normalize(eye)),0.,1.),1.65);
  float light = smoothstep(-.24,.8,ndl);
  float flow = terrain(p*3. + seed);
  float land = terrain(p*vec3(5.,7.,5.) + 1.7*flow+seed);
  float clouds = terrain(vec3(p.x*4.,p.y*12.+flow*3.,p.z*4.)+land*2.+seed);
  float albedo = smoothstep(.39,.67,land) * .53 + .42;
  float cloud = smoothstep(.49,.77,clouds);
  vec3 surface = tint * albedo + cloud*(tint+.23)*.51;
  vec3 color = surface*(.12 + .99*light) + .013;
  color += tint * (.28+1.2*light)*rim + rim*light*.75;
  color += tint * .71 * (1.-light) * step(.85, noise(p*88.)) * smoothstep(.48,.7,land);
  gl_FragColor = vec4(color,1.);
  #include <colorspace_fragment>
}`;

export const Planet = memo(function Planet({
  color,
  seed,
  position,
  scale,
}: {
  color: Color;
  seed: number;
  position: Vector3;
  scale: number;
}) {
  const uniforms = useMemo(
    () => ({ tint: { value: color }, seed: { value: seed * 13.8 } }),
    [color, seed],
  );
  return (
    <mesh
      position={position}
      scale={scale}
      rotation={[0, 0, ((seed % 5) - 2) * 0.18]}
    >
      <sphereGeometry args={[1, 32, 24]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
      />
    </mesh>
  );
});
