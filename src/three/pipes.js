import {
  Color,
  CylinderGeometry,
  DirectionalLight,
  Fog,
  InstancedMesh,
  Matrix4,
  MeshPhysicalMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  Quaternion,
  Scene,
  SphereGeometry,
  Vector3,
} from "three";
import { createPlumbing, HEADINGS } from "./plumbing";
import { GROUND, LACQUER, mount, studioLight } from "./studio";

const RADIUS = 0.2;
const JOINT = RADIUS * 1.55;
const DEPTH = 7;
const FACE_CELLS = 180;
const CELLS_PER_S = 7;
const GROWING_AT_ONCE = 3;
const PIPES = 14;
const LONGEST = 62;
const HOLD_S = 4;
const FADE_S = 1.2;
const HEAD_START_S = 12;

const FINISHES = [
  LACQUER,
  { color: new Color(0.7, 0.6, 0.54), roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.09 },
  { color: new Color(0.2, 0.003, 0.012), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04 },
  { color: new Color(0.74, 0.1, 0.12), roughness: 0.2, metalness: 1 },
];

const UP = new Vector3(0, 1, 0);
const TURNS = HEADINGS.map((h) => new Quaternion().setFromUnitVectors(UP, new Vector3(...h)));
const UPRIGHT = new Quaternion();

/** A growing batch of one shape in one finish. `put` returns the piece's index so it can be moved. */
function createBatch(scene, geometry, material, capacity) {
  const mesh = new InstancedMesh(geometry, material, capacity);
  mesh.count = 0;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  scene.add(mesh);
  const matrix = new Matrix4();
  const put = (position, rotation, scale, index = mesh.count) => {
    mesh.setMatrixAt(index, matrix.compose(position, rotation, scale));
    mesh.count = Math.max(mesh.count, index + 1);
    mesh.instanceMatrix.needsUpdate = true;
    return index;
  };
  return { put, clear: () => (mesh.count = 0) };
}

/** Cells across and up that suit the window, keeping the amount of plumbing about the same. */
function latticeFor(aspect) {
  const up = Math.max(7, Math.round(Math.sqrt(FACE_CELLS / aspect)));
  return [Math.max(7, Math.round(FACE_CELLS / up)), up, DEPTH];
}

function build(renderer) {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  scene.environment = studioLight(renderer);
  scene.environmentIntensity = 0.5;
  const camera = new PerspectiveCamera(35, 1, 0.1, 60);

  const key = new DirectionalLight(0xfff3ee, 2.6);
  key.position.set(-7, 9, 11);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 40 });
  scene.add(key);

  const tube = new CylinderGeometry(RADIUS, RADIUS, 1, 32, 1, true);
  const ball = new SphereGeometry(1, 32, 20);
  const finishes = FINISHES.map((look) => {
    const material = new MeshPhysicalMaterial(look);
    return {
      tubes: createBatch(scene, tube, material, PIPES * LONGEST),
      balls: createBatch(scene, ball, material, PIPES * (LONGEST + 2)),
    };
  });

  let aspect = 1;
  let lattice;
  let plumbing;
  let pipes;
  let opened;
  let phase;
  let phaseS;

  const position = new Vector3();
  const scale = new Vector3();
  const place = (cell) => position.set(...cell.map((v, axis) => v - (lattice[axis] - 1) / 2));
  const putBall = (pipe, cell, radius, index) =>
    pipe.finish.balls.put(place(cell), UPRIGHT, scale.setScalar(radius), index);
  const putTube = (pipe, length, index) => {
    const { from, heading } = pipe.step;
    place(from).addScaledVector(new Vector3(...HEADINGS[heading]), length / 2);
    return pipe.finish.tubes.put(position, TURNS[heading], scale.set(1, length, 1), index);
  };

  /** Lays the next piece of a pipe, or caps it off. Returns whether it is still growing. */
  const lay = (pipe) => {
    pipe.step = pipe.length < LONGEST ? plumbing.extend(pipe) : null;
    if (!pipe.step) {
      putBall(pipe, pipe.at, JOINT);
      return false;
    }
    if (pipe.length && pipe.step.turned) {
      putBall(pipe, pipe.step.from, Math.random() < 1 / 3 ? JOINT : RADIUS);
    }
    pipe.length += 1;
    pipe.tube = putTube(pipe, 0.001);
    return true;
  };

  const openPipe = () => {
    const start = opened < PIPES && plumbing.open();
    if (!start) return null;
    const pipe = { ...start, finish: finishes[opened % finishes.length], length: 0, grown: 0 };
    opened += 1;
    putBall(pipe, pipe.at, JOINT);
    pipe.tip = putBall(pipe, pipe.at, RADIUS);
    return lay(pipe) ? pipe : null;
  };

  const fade = (opacity) => {
    renderer.domElement.style.opacity = Math.min(Math.max(opacity, 0), 1);
  };

  const enter = (next) => {
    phase = next;
    phaseS = 0;
  };

  const restart = () => {
    lattice = latticeFor(aspect);
    plumbing = createPlumbing(lattice);
    finishes.forEach(({ tubes, balls }) => {
      tubes.clear();
      balls.clear();
    });
    pipes = [];
    opened = 0;
    aim();
    enter("laying");
    // Open on a room that already has some plumbing in it, not an empty one.
    for (let s = 0; s < HEAD_START_S; s += 1 / 30) step(1 / 30);
  };

  // Close enough that the lattice always runs past the edges of the window.
  const aim = () => {
    const slope = Math.tan(((camera.fov / 2) * Math.PI) / 180);
    const distance = Math.min(lattice[1], lattice[0] / aspect) / (2 * slope);
    camera.position.set(0, 0, distance);
    scene.fog = new Fog(GROUND, distance - 2, distance + DEPTH);
  };

  const grow = (pipe, seconds) => {
    pipe.grown += seconds * CELLS_PER_S;
    while (pipe.grown >= 1) {
      putTube(pipe, 1, pipe.tube);
      pipe.grown -= 1;
      if (!lay(pipe)) return false;
    }
    putTube(pipe, Math.max(pipe.grown, 0.001), pipe.tube);
    const { from, heading } = pipe.step;
    putBall(pipe, from.map((v, axis) => v + HEADINGS[heading][axis] * pipe.grown), RADIUS, pipe.tip);
    return true;
  };

  const phases = {
    laying(seconds) {
      fade(phaseS / FADE_S);
      pipes = pipes.filter((pipe) => grow(pipe, seconds));
      while (pipes.length < GROWING_AT_ONCE) {
        const pipe = openPipe();
        if (pipe) pipes.push(pipe);
        else if (opened >= PIPES || pipes.length === 0) break;
      }
      if (!pipes.length) enter("holding");
    },
    holding() {
      if (phaseS > HOLD_S) enter("fading");
    },
    fading() {
      fade(1 - phaseS / FADE_S);
      if (phaseS < FADE_S) return;
      restart();
      phaseS = 0;
      fade(0);
    },
  };

  const step = (seconds) => {
    phaseS += seconds;
    phases[phase](seconds);
  };

  return {
    scene,
    camera,
    step,
    fit(next) {
      aspect = next;
      if (lattice) aim();
      else restart();
    },
  };
}

export default (host) => mount(host, build);
