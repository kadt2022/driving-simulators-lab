import {
  Color3,
  Color4,
  DirectionalLight,
  DynamicTexture,
  HemisphericLight,
  MeshBuilder,
  ReflectionProbe,
  RenderTargetTexture,
  Scene,
  StandardMaterial,
  Vector3,
  type AbstractMesh,
  type Mesh,
} from '@babylonjs/core';

const ROAD_START_Z = -300;
const ROAD_END_Z = 5500;
const ROAD_WIDTH = 8;

function flatColor(scene: Scene, name: string, color: Color3): StandardMaterial {
  const material = new StandardMaterial(name, scene);
  material.diffuseColor = color;
  material.specularColor = Color3.Black();
  return material;
}

function createSky(scene: Scene): Mesh {
  const texture = new DynamicTexture('sky-gradient', { width: 8, height: 512 }, scene, false);
  const context = texture.getContext();
  const gradient = context.createLinearGradient(0, 0, 0, 512);
  gradient.addColorStop(0, '#3a74c4');
  gradient.addColorStop(0.45, '#bfd9f0');
  gradient.addColorStop(1, '#bfd9f0');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 8, 512);
  texture.update();

  const material = new StandardMaterial('sky', scene);
  material.backFaceCulling = false;
  material.disableLighting = true;
  material.emissiveTexture = texture;
  material.fogEnabled = false;

  const sky = MeshBuilder.CreateSphere('sky', { diameter: 9000, segments: 16 }, scene);
  sky.material = material;
  sky.infiniteDistance = true;
  return sky;
}

/** Deterministic pseudo-random sequence so the roadside looks the same at every start. */
function createRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function createRoadMarkings(scene: Scene): void {
  const white = flatColor(scene, 'marking', new Color3(0.9, 0.9, 0.9));
  const dash = MeshBuilder.CreateBox('dash', { width: 0.2, height: 0.02, depth: 3 }, scene);
  dash.material = white;
  dash.isVisible = false;
  for (let z = ROAD_START_Z; z < ROAD_END_Z; z += 9) {
    const instance = dash.createInstance(`dash-${z}`);
    instance.position.set(0, 0.04, z);
  }
  for (const side of [-1, 1]) {
    const edge = MeshBuilder.CreateBox(
      `edge-${side}`,
      { width: 0.2, height: 0.02, depth: ROAD_END_Z - ROAD_START_Z },
      scene,
    );
    edge.material = white;
    edge.position.set(side * (ROAD_WIDTH / 2 - 0.2), 0.04, (ROAD_START_Z + ROAD_END_Z) / 2);
  }
}

function createRoadside(scene: Scene): void {
  const post = MeshBuilder.CreateBox('post', { width: 0.25, height: 1.2, depth: 0.25 }, scene);
  post.material = flatColor(scene, 'post', new Color3(0.85, 0.85, 0.85));
  post.isVisible = false;
  const trunk = MeshBuilder.CreateCylinder(
    'trunk',
    { diameter: 0.5, height: 3, tessellation: 8 },
    scene,
  );
  trunk.material = flatColor(scene, 'trunk', new Color3(0.35, 0.22, 0.12));
  trunk.isVisible = false;
  const crown = MeshBuilder.CreateCylinder(
    'crown',
    { diameterTop: 0, diameterBottom: 4, height: 7, tessellation: 8 },
    scene,
  );
  crown.material = flatColor(scene, 'crown', new Color3(0.12, 0.38, 0.16));
  crown.isVisible = false;

  const random = createRandom(7);
  for (let z = ROAD_START_Z; z < ROAD_END_Z; z += 50) {
    for (const side of [-1, 1]) {
      post.createInstance(`post-${z}-${side}`).position.set(side * (ROAD_WIDTH / 2 + 1), 0.6, z);
    }
  }
  for (let z = ROAD_START_Z; z < ROAD_END_Z; z += 28) {
    for (const side of [-1, 1]) {
      const x = side * (14 + random() * 40);
      const depth = z + random() * 20;
      trunk.createInstance(`trunk-${z}-${side}`).position.set(x, 1.5, depth);
      crown.createInstance(`crown-${z}-${side}`).position.set(x, 6.2, depth);
    }
  }
}

/**
 * Builds sky, ground, road, trees and lights. A one-time reflection probe of the sky
 * gives the car paint something to reflect without loading any external texture.
 */
export function createEnvironment(scene: Scene): void {
  scene.clearColor = new Color4(0.75, 0.85, 0.94, 1);
  scene.fogMode = Scene.FOGMODE_EXP2;
  scene.fogDensity = 0.0007;
  scene.fogColor = new Color3(0.75, 0.85, 0.94);

  const sky = createSky(scene);

  const ground = MeshBuilder.CreateGround('ground', { width: 8000, height: 12000 }, scene);
  ground.material = flatColor(scene, 'grass', new Color3(0.27, 0.45, 0.2));
  ground.position.set(0, 0, 3000);

  const road = MeshBuilder.CreateGround(
    'road',
    { width: ROAD_WIDTH, height: ROAD_END_Z - ROAD_START_Z },
    scene,
  );
  road.material = flatColor(scene, 'asphalt', new Color3(0.13, 0.13, 0.14));
  road.position.set(0, 0.02, (ROAD_START_Z + ROAD_END_Z) / 2);

  createRoadMarkings(scene);
  createRoadside(scene);

  const skyLight = new HemisphericLight('sky-light', new Vector3(0, 1, 0), scene);
  skyLight.intensity = 0.75;
  skyLight.groundColor = new Color3(0.3, 0.36, 0.3);
  const sun = new DirectionalLight('sun', new Vector3(-0.4, -0.8, 0.5), scene);
  sun.intensity = 2.2;

  const probe = new ReflectionProbe('environment-probe', 256, scene);
  probe.position = new Vector3(0, 1.2, 0);
  probe.refreshRate = RenderTargetTexture.REFRESHRATE_RENDER_ONCE;
  for (const mesh of [sky, ground, road] as AbstractMesh[]) {
    probe.renderList?.push(mesh);
  }
  scene.environmentTexture = probe.cubeTexture;
  scene.environmentIntensity = 1;
}
