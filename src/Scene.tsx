import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import {
  Vector3,
  Color,
  BufferGeometry,
  Float32BufferAttribute,
  AdditiveBlending,
} from "three";
import { useReducedMotion } from "framer-motion";
import { type GalaxyPoint, galaxyZoom } from "./Space";
import { useDesk } from "./store";
import { rng } from "./market";
import { Planet } from "./Planet";

type Props = {
  focus: string;
  changes: Record<string, number>;
  sector: number;
  stars: GalaxyPoint[];
  labels: RefObject<HTMLDivElement | null>;
  display: (v: boolean) => void;
};
function Nodes({ focus, sector, stars, labels, display, changes }: Props) {
  const { camera, size, invalidate } = useThree();
  const reduced = useReducedMotion();
  const theme = useDesk((s) => s.theme),
    alarm = useDesk((s) => s.alarm);
  const aspect = size.width / size.height;
  const coords = useMemo(
    () =>
      stars.map(
        ({ x, y, z }) =>
          new Vector3(
            ((x - 0.5) * 2 * aspect * (4 - z)) / 4,
            ((0.5 - y) * 2 * (4 - z)) / 4,
            z,
          ),
      ),
    [aspect, stars],
  );
  const colors = useMemo(
    () =>
      ["up", "down", "accent"].map(
        (n) =>
          new Color(
            getComputedStyle(document.body)
              .getPropertyValue("--" + n)
              .trim(),
          ),
      ),
    [theme, alarm],
  );
  const geometry = useMemo(() => {
    const segments = coords.flatMap((v, i) => [
      ...v.toArray(),
      ...coords[stars.findIndex((s) => s.sector === stars[i].sector)].toArray(),
    ]);
    return new BufferGeometry().setAttribute(
      "position",
      new Float32BufferAttribute(segments, 3),
    );
  }, [coords, stars]);
  const dust = useMemo(() => {
    const random = rng(21);
    const xyz = Array.from({ length: 6100 }, () => [
      (random() - 0.5) * 6,
      (random() - 0.5) * 3,
      -random() * 2.4,
    ]).flat();
    return new BufferGeometry().setAttribute(
      "position",
      new Float32BufferAttribute(xyz, 3),
    );
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => dust.dispose(), [dust]);
  const target = useRef(new Vector3(0, 0, 4));
  const projected = useRef(new Vector3());
  useEffect(() => {
    const i = stars.findIndex((s) =>
      focus ? s.id === focus : s.sector === sector,
    );
    if (i < 0) target.current.set(0, 0, 4);
    else {
      target.current.copy(coords[i]);
      target.current.z += 4 / galaxyZoom(focus, sector);
    }
    invalidate();
  }, [coords, stars, sector, focus, invalidate]);
  const initialized = useRef(false);
  useFrame((_, delta) => {
    if (!initialized.current) {
      display(true);
      initialized.current = true;
    }
    const pos = camera.position,
      dest = target.current;
    if (!reduced && pos.distanceTo(dest) > 0.0002) {
      pos.lerp(dest, 1 - Math.exp(-7 * Math.min(0.11, delta)));
      invalidate();
    } else pos.copy(dest);
    camera.updateMatrixWorld();
    coords.forEach((p, i) => {
      const node = labels.current?.children[i] as HTMLElement;
      if (!node) return;
      const v = projected.current.copy(p).project(camera);
      node.style.left = (v.x + 1) * 50 + "%";
      node.style.top = (1 - v.y) * 50 + "%";
      node.style.setProperty("--zoom", String(4 / (pos.z - p.z)));
      node.tabIndex = Math.abs(v.x) > 1 || Math.abs(v.y) > 1 ? -1 : 0;
    });
  });
  return (
    <>
      <points geometry={dust}>
        <pointsMaterial
          size={0.0024}
          transparent
          opacity={0.52}
          blending={AdditiveBlending}
          color={colors[2]}
        />
      </points>
      <lineSegments geometry={geometry}>
        <lineBasicMaterial transparent opacity={0.35} color={colors[2]} />
      </lineSegments>
      {stars.map((s, i) => (
        <Planet
          key={s.id}
          position={coords[i]}
          seed={i}
          scale={(2 * s.r) / size.height}
          color={changes[s.id] >= 0 ? colors[0] : colors[1]}
          ring={
            focus === s.id || stars.find((a) => a.sector === s.sector) === s
          }
        />
      ))}
    </>
  );
}
export default function Scene(props: Props) {
  return (
    <Canvas
      camera={{ position: [0, 0, 4], fov: 28.072487 }}
      dpr={[1, 1.5]}
      gl={{ alpha: true, antialias: true }}
      frameloop="demand"
    >
      <Nodes {...props} />
    </Canvas>
  );
}
