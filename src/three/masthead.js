import {
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  Path,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  Shape,
  ShapePath,
  SRGBColorSpace,
  TextureLoader,
} from "three";
import portrait from "../assets/images/portrait.webp";
import letters from "./letters";
import { LACQUER, mount, studioLight } from "./studio";

// Lengths are in cap heights of the name.
const NAME_WIDTH = 3.26;
const PHOTO = 1.16;
const BORDER = 0.075;
const TILE = PHOTO + 2 * BORDER;
const GAP = 0.27;
const WIDTH = TILE + GAP + NAME_WIDTH;
// Room for both pieces at their widest and tallest while they rock.
const FRAME = { width: WIDTH + 0.36, height: 1.75 };
const DISTANCE = 9;
const LOOP_S = 9;

const PEN = { M: "moveTo", L: "lineTo", Q: "quadraticCurveTo" };

function outline(commands) {
  const path = new ShapePath();
  commands.match(/[MLQ][^MLQ]*/g).forEach((command) => {
    path[PEN[command[0]]](...command.slice(1).trim().split(" ").map(Number));
  });
  return path.toShapes();
}

function roundedSquare(path, size, radius) {
  const h = size / 2;
  const r = h - radius;
  path.moveTo(-r, -h);
  path.lineTo(r, -h).quadraticCurveTo(h, -h, h, -r);
  path.lineTo(h, r).quadraticCurveTo(h, h, r, h);
  path.lineTo(-r, h).quadraticCurveTo(-h, h, -h, r);
  path.lineTo(-h, -r).quadraticCurveTo(-h, -h, -r, -h);
  return path;
}

function carve(shapes, material) {
  const depth = 0.36;
  const geometry = new ExtrudeGeometry(shapes, {
    depth,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelOffset: -0.02,
    bevelSegments: 4,
    curveSegments: 10,
  });
  geometry.translate(0, 0, -depth / 2);
  return new Mesh(geometry, material);
}

const build = (photo) => (renderer) => {
  const scene = new Scene();
  scene.environment = studioLight(renderer);
  const key = new DirectionalLight(0xfff3ee, 2.4);
  key.position.set(-3, 4, 6);
  scene.add(key);

  const lacquer = new MeshPhysicalMaterial(LACQUER);

  const name = new Group();
  letters.forEach((commands) => name.add(carve(outline(commands), lacquer)));
  name.position.x = (WIDTH - NAME_WIDTH) / 2;

  const frame = roundedSquare(new Shape(), TILE, 0.12);
  frame.holes.push(roundedSquare(new Path(), PHOTO, 0.05));
  const print = new Mesh(
    new PlaneGeometry(PHOTO + 0.04, PHOTO + 0.04),
    new MeshBasicMaterial({ map: photo, toneMapped: false })
  );
  print.position.z = 0.1;
  const tile = new Group();
  tile.add(carve(frame, lacquer), print);
  tile.position.x = (TILE - WIDTH) / 2;

  scene.add(name, tile);

  const camera = new PerspectiveCamera(30, 1, 0.1, 30);
  camera.position.z = DISTANCE;
  let angle = 0.7;
  const rock = (piece, a, swing) =>
    piece.rotation.set(0.14 * Math.cos(a), swing * Math.sin(a), 0.03 * Math.sin(2 * a + 0.6));
  const pose = () => {
    rock(name, angle, 0.46);
    rock(tile, angle - 0.5, 0.36);
  };
  pose();

  return {
    scene,
    camera,
    step(seconds) {
      angle = (angle + (seconds * 2 * Math.PI) / LOOP_S) % (2 * Math.PI);
      pose();
    },
    fit(aspect) {
      const height = Math.max(FRAME.height, FRAME.width / aspect);
      camera.fov = (2 * Math.atan(height / 2 / DISTANCE) * 180) / Math.PI;
    },
  };
};

export default async (host) => {
  const photo = await new TextureLoader().loadAsync(portrait);
  photo.colorSpace = SRGBColorSpace;
  photo.anisotropy = 8;
  return mount(host, build(photo));
};
