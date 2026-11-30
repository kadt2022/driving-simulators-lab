import {
  Color3,
  Color4,
  DirectionalLight,
  DynamicTexture,
  HemisphericLight,
  ImageProcessingConfiguration,
  MeshBuilder,
  ReflectionProbe,
  RenderTargetTexture,
  Scene,
  ShadowGenerator,
  StandardMaterial,
  Vector3,
  type AbstractMesh,
  type Mesh,
} from '@babylonjs/core';
import { SUN_DIRECTION as SUN_DIRECTION_CONFIG } from '../config/vela-s';

const SUN_DIRECTION = new Vector3(
  SUN_DIRECTION_CONFIG.x,
  SUN_DIRECTION_CONFIG.y,
  SUN_DIRECTION_CONFIG.z,
).normalize();

const ROAD_START_Z = -300;
const ROAD_END_Z = 3500;
const ROAD_LENGTH = ROAD_END_Z - ROAD_START_Z;
const ROAD_CENTER_Z = (ROAD_START_Z + ROAD_END_Z) / 2;
const ROAD_WIDTH = 8;
const SIDEWALK_WIDTH = 4;

export interface Environment {
  readonly sun: DirectionalLight;
  readonly shadows: ShadowGenerator;
  /** Meshes that must receive shadows from the vehicle. */
  readonly receivers: readonly AbstractMesh[];
}

function flatColor(scene: Scene, name: string, color: Color3): StandardMaterial {
  const material = new StandardMaterial(name, scene);
  material.diffuseColor = color;
  material.specularColor = Color3.Black();
  return material;
}

/** Deterministic pseudo-random sequence so the street looks the same at every start. */
function createRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function createSky(scene: Scene): Mesh {
  const width = 1024;
  const height = 512;
  const texture = new DynamicTexture('sky-gradient', { width, height }, scene, false);
  const context = texture.getContext();
  const gradient = context.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, '#2f6fc0');
  gradient.addColorStop(0.35, '#6fa8e0');
  gradient.addColorStop(0.5, '#cfe3f5');
  gradient.addColorStop(1, '#cfe3f5');
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);

  // Soft clouds: overlapping translucent ellipses in the upper half.
  const random = createRandom(11);
  for (let cloud = 0; cloud < 26; cloud += 1) {
    const centerX = random() * width;
    const centerY = height * (0.12 + random() * 0.3);
    for (let puff = 0; puff < 7; puff += 1) {
      const radiusX = 26 + random() * 46;
      const radiusY = 9 + random() * 14;
      const offsetX = (random() - 0.5) * 90;
      const offsetY = (random() - 0.5) * 12;
      const puffGradient = context.createRadialGradient(
        centerX + offsetX,
        centerY + offsetY,
        0,
        centerX + offsetX,
        centerY + offsetY,
        radiusX,
      );
      puffGradient.addColorStop(0, 'rgba(255,255,255,0.55)');
      puffGradient.addColorStop(1, 'rgba(255,255,255,0)');
      context.save();
      context.translate(centerX + offsetX, centerY + offsetY);
      context.scale(1, radiusY / radiusX);
      context.translate(-(centerX + offsetX), -(centerY + offsetY));
      context.fillStyle = puffGradient;
      context.beginPath();
      context.arc(centerX + offsetX, centerY + offsetY, radiusX, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
  }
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

function createSunDisc(scene: Scene): void {
  const size = 256;
  const texture = new DynamicTexture('sun-glow', { width: size, height: size }, scene, true);
  const context = texture.getContext();
  const glow = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  glow.addColorStop(0, 'rgba(255,255,255,1)');
  glow.addColorStop(0.12, 'rgba(255,252,235,1)');
  glow.addColorStop(0.3, 'rgba(255,240,200,0.45)');
  glow.addColorStop(1, 'rgba(255,230,180,0)');
  context.fillStyle = glow;
  context.fillRect(0, 0, size, size);
  texture.update();
  texture.hasAlpha = true;

  const material = new StandardMaterial('sun-disc', scene);
  material.disableLighting = true;
  material.emissiveTexture = texture;
  material.opacityTexture = texture;
  material.fogEnabled = false;
  material.backFaceCulling = false;

  const disc = MeshBuilder.CreatePlane('sun-disc', { size: 1500 }, scene);
  disc.material = material;
  disc.billboardMode = 7;
  disc.infiniteDistance = true;
  disc.position = SUN_DIRECTION.scale(-4000);
  disc.isPickable = false;
}

function createRoad(scene: Scene): AbstractMesh[] {
  const receivers: AbstractMesh[] = [];

  const ground = MeshBuilder.CreateGround('ground', { width: 6000, height: 8000 }, scene);
  ground.material = flatColor(scene, 'ground', new Color3(0.36, 0.38, 0.33));
  ground.position.set(0, 0, ROAD_CENTER_Z);
  receivers.push(ground);

  const road = MeshBuilder.CreateGround('road', { width: ROAD_WIDTH, height: ROAD_LENGTH }, scene);
  road.material = flatColor(scene, 'asphalt', new Color3(0.2, 0.2, 0.21));
  road.position.set(0, 0.03, ROAD_CENTER_Z);
  receivers.push(road);

  const pavement = flatColor(scene, 'pavement', new Color3(0.62, 0.61, 0.58));
  for (const side of [-1, 1]) {
    const sidewalk = MeshBuilder.CreateBox(
      `sidewalk-${side}`,
      { width: SIDEWALK_WIDTH, height: 0.16, depth: ROAD_LENGTH },
      scene,
    );
    sidewalk.material = pavement;
    sidewalk.position.set(side * (ROAD_WIDTH / 2 + SIDEWALK_WIDTH / 2), 0.08, ROAD_CENTER_Z);
    receivers.push(sidewalk);
  }
  return receivers;
}

function createRoadMarkings(scene: Scene): void {
  const white = flatColor(scene, 'marking', new Color3(0.92, 0.92, 0.92));
  white.emissiveColor = new Color3(0.25, 0.25, 0.25);
  const dash = MeshBuilder.CreateBox('dash', { width: 0.18, height: 0.02, depth: 3 }, scene);
  dash.material = white;
  dash.isVisible = false;
  for (let z = ROAD_START_Z; z < ROAD_END_Z; z += 9) {
    dash.createInstance(`dash-${z}`).position.set(0, 0.06, z);
  }
  for (const side of [-1, 1]) {
    const edge = MeshBuilder.CreateBox(
      `edge-${side}`,
      { width: 0.18, height: 0.02, depth: ROAD_LENGTH },
      scene,
    );
    edge.material = white;
    edge.position.set(side * (ROAD_WIDTH / 2 - 0.25), 0.06, ROAD_CENTER_Z);
  }
}

interface BuildingStyle {
  readonly width: number;
  readonly height: number;
  readonly depth: number;
  readonly wall: string;
  readonly window: string;
}

const BUILDING_STYLES: readonly BuildingStyle[] = [
  { width: 16, height: 22, depth: 14, wall: '#8a8d92', window: '#2a3a52' },
  { width: 18, height: 30, depth: 16, wall: '#a79c8d', window: '#26344a' },
  { width: 14, height: 16, depth: 12, wall: '#b3b6ba', window: '#34506e' },
  { width: 20, height: 38, depth: 18, wall: '#6f7a86', window: '#1f2b3d' },
];

function createBuildingTemplate(scene: Scene, style: BuildingStyle, index: number): Mesh {
  const columns = Math.round(style.width / 3);
  const rows = Math.round(style.height / 3.4);
  const width = 64 * columns;
  const height = 64 * rows;
  const texture = new DynamicTexture(`facade-${index}`, { width, height }, scene, true);
  const context = texture.getContext();
  context.fillStyle = style.wall;
  context.fillRect(0, 0, width, height);
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      context.fillStyle = style.window;
      context.fillRect(column * 64 + 10, row * 64 + 12, 44, 38);
      context.fillStyle = 'rgba(255,255,255,0.12)';
      context.fillRect(column * 64 + 10, row * 64 + 12, 44, 8);
    }
  }
  texture.update();

  const material = new StandardMaterial(`facade-${index}`, scene);
  material.diffuseTexture = texture;
  material.emissiveColor = new Color3(0.32, 0.32, 0.34);
  material.specularColor = Color3.Black();
  const template = MeshBuilder.CreateBox(
    `building-${index}`,
    { width: style.width, height: style.height, depth: style.depth },
    scene,
  );
  template.material = material;
  template.isVisible = false;
  return template;
}

function createStreet(scene: Scene): void {
  const templates = BUILDING_STYLES.map((style, index) =>
    createBuildingTemplate(scene, style, index),
  );
  const random = createRandom(23);
  const setback = ROAD_WIDTH / 2 + SIDEWALK_WIDTH + 7;
  for (const side of [-1, 1]) {
    let z = ROAD_START_Z;
    let count = 0;
    while (z < ROAD_END_Z) {
      const styleIndex = Math.floor(random() * templates.length);
      const style = BUILDING_STYLES[styleIndex];
      const template = templates[styleIndex];
      if (style === undefined || template === undefined) {
        break;
      }
      const instance = template.createInstance(`building-${side}-${count}`);
      instance.position.set(
        side * (setback + style.depth / 2),
        style.height / 2,
        z + style.width / 2,
      );
      z += style.width + 2 + random() * 6;
      count += 1;
    }
  }

  const trunk = MeshBuilder.CreateCylinder(
    'trunk',
    { diameter: 0.4, height: 2.6, tessellation: 8 },
    scene,
  );
  trunk.material = flatColor(scene, 'trunk', new Color3(0.32, 0.21, 0.12));
  trunk.isVisible = false;
  const crown = MeshBuilder.CreateCylinder(
    'crown',
    { diameterTop: 0, diameterBottom: 3.4, height: 6, tessellation: 8 },
    scene,
  );
  crown.material = flatColor(scene, 'crown', new Color3(0.2, 0.5, 0.24));
  crown.isVisible = false;
  const treeX = ROAD_WIDTH / 2 + 2.6;
  for (let z = ROAD_START_Z; z < ROAD_END_Z; z += 24) {
    for (const side of [-1, 1]) {
      const depth = z + random() * 6;
      trunk.createInstance(`trunk-${z}-${side}`).position.set(side * treeX, 1.3, depth);
      crown.createInstance(`crown-${z}-${side}`).position.set(side * treeX, 5.3, depth);
    }
  }
}

/**
 * Builds sky with a sun and clouds, a city street, lights, soft sun shadows, tone mapping
 * and a one-time reflection probe of the sky and road so the car paint has believable
 * reflections without any external texture.
 */
export function createEnvironment(scene: Scene): Environment {
  scene.clearColor = new Color4(0.78, 0.87, 0.95, 1);
  scene.fogMode = Scene.FOGMODE_EXP2;
  scene.fogDensity = 0.0005;
  scene.fogColor = new Color3(0.8, 0.88, 0.96);

  const tone = scene.imageProcessingConfiguration;
  tone.toneMappingEnabled = true;
  tone.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
  tone.exposure = 1.05;
  tone.contrast = 1.15;

  const sky = createSky(scene);
  createSunDisc(scene);
  const receivers = createRoad(scene);
  createRoadMarkings(scene);
  createStreet(scene);

  const skyLight = new HemisphericLight('sky-light', new Vector3(0, 1, 0), scene);
  skyLight.intensity = 0.85;
  skyLight.diffuse = new Color3(0.82, 0.9, 1);
  skyLight.groundColor = new Color3(0.28, 0.28, 0.3);

  const sun = new DirectionalLight('sun', SUN_DIRECTION, scene);
  sun.intensity = 3;
  sun.diffuse = new Color3(1, 0.96, 0.88);
  sun.position = SUN_DIRECTION.scale(-60);

  const shadows = new ShadowGenerator(2048, sun);
  shadows.usePercentageCloserFiltering = true;
  shadows.filteringQuality = ShadowGenerator.QUALITY_MEDIUM;
  shadows.bias = 0.0004;
  shadows.normalBias = 0.02;
  for (const mesh of receivers) {
    mesh.receiveShadows = true;
  }

  const probe = new ReflectionProbe('environment-probe', 256, scene);
  probe.position = new Vector3(0, 1.2, 0);
  probe.refreshRate = RenderTargetTexture.REFRESHRATE_RENDER_ONCE;
  probe.renderList?.push(sky);
  for (const mesh of receivers) {
    probe.renderList?.push(mesh);
  }
  scene.environmentTexture = probe.cubeTexture;
  scene.environmentIntensity = 0.9;

  return { sun, shadows, receivers };
}
