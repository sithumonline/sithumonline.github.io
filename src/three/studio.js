import {
  Color,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  NeutralToneMapping,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  WebGLRenderer,
} from "three";

export const GROUND = 0x0a0a0a;
export const LACQUER = {
  color: new Color(0.62, 0.006, 0.022),
  roughness: 0.34,
  clearcoat: 1,
  clearcoatRoughness: 0.05,
};

const MAX_PIXELS = 2_800_000;
const MAX_STEP_S = 0.05;

/** The softboxes that show up as long highlights in the lacquer. */
export function studioLight(renderer) {
  const room = new Scene();
  const card = new PlaneGeometry(1, 1);
  const hang = (color, power, position, width, height) => {
    const material = new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: DoubleSide });
    const panel = new Mesh(card, material);
    panel.position.set(...position);
    panel.scale.set(width, height, 1);
    panel.lookAt(0, 0, 0);
    room.add(panel);
  };
  hang(0xfff1ec, 16, [-5, 6, 5], 4, 3);
  hang(0xffb9b4, 9, [8, 1, 2], 1.2, 8);
  hang(0xff5a6e, 5, [-8, -1, 1], 1, 7);
  hang(0xff2f4c, 3, [0, -7, 3], 9, 1.6);
  hang(0xfff1ec, 5, [1.5, 1, 9], 0.8, 6);

  const generator = new PMREMGenerator(renderer);
  const { texture } = generator.fromScene(room, 0.01);
  generator.dispose();
  return texture;
}

/**
 * Hangs a canvas in `host` and drives a scene in it.
 * `build(renderer)` returns { scene, camera, fit(aspect), step(seconds) }.
 */
export function mount(host, build) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.toneMapping = NeutralToneMapping;
  const canvas = renderer.domElement;
  const { scene, camera, fit, step } = build(renderer);
  const render = () => renderer.render(scene, camera);

  const resize = () => {
    const { clientWidth: width, clientHeight: height } = host;
    if (!width || !height) return;
    const affordable = Math.sqrt(MAX_PIXELS / (width * height));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2, affordable));
    renderer.setSize(width, height);
    camera.aspect = width / height;
    fit(camera.aspect);
    camera.updateProjectionMatrix();
    render();
  };
  resize();
  host.append(canvas);
  const observer = new ResizeObserver(resize);
  observer.observe(host);

  return {
    play(on) {
      let last = performance.now();
      renderer.setAnimationLoop(
        on
          ? (now) => {
              step(Math.min(Math.max(now - last, 0) / 1000, MAX_STEP_S));
              last = now;
              render();
            }
          : null
      );
    },
    dispose() {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      canvas.remove();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
