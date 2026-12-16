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
import { stars } from "./Space";
import { useDesk } from "./store";
import { move, rng } from "./market";

type Props = {
  focus: string;
  labels: RefObject<HTMLDivElement | null>;
  display: (v: boolean) => void;
};
function Nodes({ focus, labels, display }: Props) {
  const { camera, size, invalidate } = useThree();
  const reduced = useReducedMotion();
  const { theme, frame } = useDesk();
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
    [aspect],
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
    [theme],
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
  }, [coords]);
  const dust = useMemo(() => {
    const random = rng(21);
    const xyz = Array.from({ length: 9500 }, () => [
      (random() - 0.5) * 5,
      (random() - 0.5) * 3,
      random() * 1.6 - 0.85,
    ]).flat();
    return new BufferGeometry().setAttribute(
      "position",
      new Float32BufferAttribute(xyz, 3),
    );
  }, []);
  const target = useRef(new Vector3(0, 0, 4));
  useEffect(() => {
    const i = stars.findIndex((s) => s.id === focus);
    if (i < 0) target.current.set(0, 0, 4);
    else target.current.copy(coords[i]).add(new Vector3(0, 0, 1.24));
    invalidate();
  }, [coords, focus, invalidate]);
  useEffect(() => {
    display(true);
  }, [display]);
  useFrame((_, delta) => {
    const pos = camera.position,
      dest = target.current;
    if (!reduced && pos.distanceTo(dest) > 0.0002) {
      pos.lerp(dest, 1 - Math.exp(-7 * Math.min(0.055, delta)));
      invalidate();
    } else pos.copy(dest);
    camera.updateMatrixWorld();
    coords.forEach((p, i) => {
      const node = labels.current?.children[i] as HTMLElement;
      if (!node) return;
      const v = p.clone().project(camera);
      node.style.left = (v.x + 1) * 50 + "%";
      node.style.top = (1 - v.y) * 50 + "%";
      node.style.setProperty("--zoom", String(4 / (pos.z - p.z)));
    });
  });
  return (
    <>
      <points geometry={dust}>
        <pointsMaterial
          size={0.0022}
          transparent
          opacity={0.52}
          blending={AdditiveBlending}
          color={colors[2]}
        />
      </points>
      <lineSegments geometry={geometry}>
        <lineBasicMaterial transparent opacity={0.42} color={colors[2]} />
      </lineSegments>
      {stars.map((s, i) => (
        <mesh
          position={coords[i]}
          key={s.id}
          scale={((size.width < 650 ? 0.65 : 1) * 2 * s.r) / size.height}
        >
          <sphereGeometry args={[1, 18, 14]} />
          <meshStandardMaterial
            color={move(s, frame.quotes[s.id].p) >= 0 ? colors[0] : colors[1]}
            roughness={0.3}
          />
        </mesh>
      ))}
      <ambientLight intensity={1.4} />
      <directionalLight position={[-3, 4, 3]} intensity={3.4} />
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
