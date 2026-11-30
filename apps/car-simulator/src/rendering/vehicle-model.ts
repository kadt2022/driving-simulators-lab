import {
  Color3,
  ImportMeshAsync,
  MeshBuilder,
  PBRMaterial,
  StandardMaterial,
  TransformNode,
  Vector3,
  type AbstractMesh,
  type Scene,
} from '@babylonjs/core';
import {
  GLASS_ALPHA,
  INTERIOR_THEME,
  PLACEHOLDER_BODY,
  STEERING_WHEEL,
  VELA_S_MODEL,
  VELA_S_MODEL_URL,
  VELA_S_SPEC,
} from '../config/vela-s';
import { blenderModelPointToVehicleFrame } from './coordinate-mapping';
import { classifyWheelPart, isSteeringWheelPart, WHEEL_IDS, type WheelId } from './wheel-parts';

export interface WheelNodes {
  /** Rotates about the vertical axis to steer; parent of the rolling node. */
  readonly steer: TransformNode;
  /** Rotates about the axle (vehicle X axis) to roll. */
  readonly spin: TransformNode;
}

/**
 * The vehicle as the renderer sees it. Its root sits at the centre of the rear axle with
 * X right, Y up and Z forward, matching the frame used by the view and the cameras.
 */
export interface VehicleRig {
  readonly root: TransformNode;
  readonly wheels: Readonly<Record<WheelId, WheelNodes>>;
  readonly driverEye: Vector3;
  readonly isPlaceholder: boolean;
  /** Parts of the driver seat around the camera, hidden while looking from the driver seat. */
  readonly driverSeat: readonly AbstractMesh[];
  /** Turns with the steering; null when the vehicle has no recognisable steering wheel. */
  readonly steeringWheel: TransformNode | null;
}

type WheelCenters = Record<WheelId, Vector3>;
type WheelPartsByWheel = Record<WheelId, { spin: AbstractMesh[]; steerOnly: AbstractMesh[] }>;

function emptyParts(): WheelPartsByWheel {
  return {
    'front-left': { spin: [], steerOnly: [] },
    'front-right': { spin: [], steerOnly: [] },
    'rear-left': { spin: [], steerOnly: [] },
    'rear-right': { spin: [], steerOnly: [] },
  };
}

/** Creates the steer and spin nodes of each wheel and moves the wheel parts under them. */
/** Back, headrest and trim of the driver seat: the camera sits where they are. */
const DRIVER_SEAT_PART =
  /front seat back|Integrated headrest|Headrest support|Seat contrast piping/;

function findDriverSeat(meshes: readonly AbstractMesh[]): AbstractMesh[] {
  return meshes.filter((mesh) => {
    if (!DRIVER_SEAT_PART.test(mesh.name)) {
      return false;
    }
    mesh.computeWorldMatrix(true);
    mesh.refreshBoundingInfo({});
    const center = mesh.getBoundingInfo().boundingBox.centerWorld;
    // Driver side (right of the vehicle axis) and front row only.
    return center.x > 0.1 && center.z > 1 && center.z < 1.8;
  });
}

/**
 * Replaces the saddle-brown interior with black leather and blue accents. Materials are shared
 * between meshes, so each one is recoloured once. The model file is untouched.
 */
function applyInteriorTheme(meshes: readonly AbstractMesh[]): void {
  const recolored = new Set<string>();
  for (const mesh of meshes) {
    const material = mesh.material;
    if (!(material instanceof PBRMaterial) || recolored.has(material.name)) {
      continue;
    }
    const color = (INTERIOR_THEME.recolor as Record<string, readonly number[]>)[material.name];
    if (color !== undefined) {
      material.albedoColor = new Color3(color[0], color[1], color[2]);
      recolored.add(material.name);
    }
  }
}

/** Stands the flat steering wheel up in front of the driver and returns its turning node. */
function buildSteeringWheel(
  scene: Scene,
  root: TransformNode,
  meshes: readonly AbstractMesh[],
): TransformNode | null {
  const parts = meshes.filter((mesh) => isSteeringWheelPart(mesh.name));
  const hub = parts.find((mesh) => mesh.name === 'Steering wheel hub');
  if (hub === undefined) {
    return null;
  }
  hub.computeWorldMatrix(true);
  hub.refreshBoundingInfo({});
  const tilt = new TransformNode('steering-tilt', scene);
  tilt.parent = root;
  tilt.position.copyFrom(hub.getBoundingInfo().boundingBox.centerWorld);
  const turn = new TransformNode('steering-turn', scene);
  turn.parent = tilt;
  const trim = new PBRMaterial('steering-trim', scene);
  trim.albedoColor = new Color3(...INTERIOR_THEME.steeringTrim);
  trim.metallic = 0.5;
  trim.roughness = 0.4;
  for (const part of parts) {
    part.computeWorldMatrix(true);
    part.setParent(turn);
    if (part.material?.name === 'Forged turbine alloy') {
      part.material = trim;
    }
  }
  tilt.rotation.x = STEERING_WHEEL.tiltRadians;
  tilt.scaling.setAll(STEERING_WHEEL.scale);
  return turn;
}

function buildWheelNodes(
  scene: Scene,
  root: TransformNode,
  centers: WheelCenters,
  parts: WheelPartsByWheel,
): Record<WheelId, WheelNodes> {
  const wheels = {} as Record<WheelId, WheelNodes>;
  for (const id of WHEEL_IDS) {
    const steer = new TransformNode(`steer-${id}`, scene);
    steer.parent = root;
    steer.position.copyFrom(centers[id]);
    const spin = new TransformNode(`spin-${id}`, scene);
    spin.parent = steer;
    // setParent keeps each part exactly where it is in the world.
    for (const mesh of parts[id].spin) {
      mesh.setParent(spin);
    }
    for (const mesh of parts[id].steerOnly) {
      mesh.setParent(steer);
    }
    wheels[id] = { steer, spin };
  }
  return wheels;
}

/**
 * The model's glazing uses physical transmission, which renders almost opaque here. Showing it
 * as plain translucent glass keeps the road visible from the driver seat. The file is untouched.
 */
function makeGlazingTranslucent(meshes: readonly AbstractMesh[]): void {
  for (const mesh of meshes) {
    const material = mesh.material;
    if (material instanceof PBRMaterial && material.name.includes('glazing')) {
      material.subSurface.isRefractionEnabled = false;
      material.alpha = GLASS_ALPHA;
      material.transparencyMode = PBRMaterial.PBRMATERIAL_ALPHABLEND;
    }
  }
}

async function loadVelaS(scene: Scene, root: TransformNode): Promise<VehicleRig> {
  const result = await ImportMeshAsync(VELA_S_MODEL_URL, scene);

  // The loader maps Blender (x, y, z) to (-x, z, -y): the front faces +X. Turn it to +Z and
  // put the rear axle at the origin.
  const model = new TransformNode('vela-s-model', scene);
  model.parent = root;
  model.rotation.y = -Math.PI / 2;
  model.position.z = VELA_S_MODEL.rearAxleBlenderX;
  for (const mesh of result.meshes) {
    if (mesh.parent === null) {
      mesh.parent = model;
    }
  }
  makeGlazingTranslucent(result.meshes);
  applyInteriorTheme(result.meshes);
  root.computeWorldMatrix(true);

  const parts = emptyParts();
  const centers = {} as WheelCenters;
  for (const mesh of result.meshes) {
    const wheelPart = classifyWheelPart(mesh.name);
    if (wheelPart === null) {
      continue;
    }
    mesh.computeWorldMatrix(true);
    mesh.refreshBoundingInfo({});
    if (mesh.name.startsWith('Performance tire')) {
      centers[wheelPart.wheel] = mesh.getBoundingInfo().boundingBox.centerWorld.clone();
    }
    parts[wheelPart.wheel][wheelPart.role === 'spin' ? 'spin' : 'steerOnly'].push(mesh);
  }
  for (const id of WHEEL_IDS) {
    if (!(id in centers)) {
      throw new Error(`Vela S model: tire of wheel ${id} not found`);
    }
  }

  const eye = VELA_S_MODEL.driverEyeBlender;
  const point = blenderModelPointToVehicleFrame(eye.x, eye.y, eye.z, VELA_S_MODEL.rearAxleBlenderX);
  return {
    root,
    wheels: buildWheelNodes(scene, root, centers, parts),
    driverEye: new Vector3(point.x, point.y, point.z),
    isPlaceholder: false,
    driverSeat: findDriverSeat(result.meshes),
    steeringWheel: buildSteeringWheel(scene, root, result.meshes),
  };
}

function flatColor(scene: Scene, name: string, color: Color3): StandardMaterial {
  const material = new StandardMaterial(name, scene);
  material.diffuseColor = color;
  return material;
}

/** Simple box-and-cylinder vehicle used when the official model cannot be loaded. */
function buildPlaceholder(scene: Scene, root: TransformNode): VehicleRig {
  const body = PLACEHOLDER_BODY;
  const shell = MeshBuilder.CreateBox(
    'placeholder-body',
    { width: body.widthMeters, height: body.heightMeters, depth: body.lengthMeters },
    scene,
  );
  shell.material = flatColor(scene, 'placeholder-paint', new Color3(0.1, 0.25, 0.6));
  shell.parent = root;
  shell.position.set(
    0,
    body.groundClearanceMeters + body.heightMeters / 2,
    body.lengthMeters / 2 - body.rearOverhangMeters,
  );

  const tireMaterial = flatColor(scene, 'placeholder-tire', new Color3(0.05, 0.05, 0.05));
  const markMaterial = flatColor(scene, 'placeholder-mark', new Color3(0.9, 0.9, 0.9));
  const radius = VELA_S_SPEC.wheelRadiusMeters;
  const centers = {} as WheelCenters;
  const parts = emptyParts();
  for (const id of WHEEL_IDS) {
    const side = id.endsWith('left') ? -1 : 1;
    const z = id.startsWith('front') ? VELA_S_SPEC.wheelbaseMeters : 0;
    const center = new Vector3(side * body.wheelTrackHalfMeters, radius, z);
    centers[id] = center;
    const tire = MeshBuilder.CreateCylinder(
      `placeholder-tire-${id}`,
      { diameter: radius * 2, height: body.wheelWidthMeters, tessellation: 24 },
      scene,
    );
    tire.material = tireMaterial;
    tire.rotation.z = Math.PI / 2;
    tire.position.copyFrom(center);
    tire.parent = root;
    const mark = MeshBuilder.CreateBox(
      `placeholder-mark-${id}`,
      { width: body.wheelWidthMeters * 1.02, height: 0.06, depth: radius * 1.6 },
      scene,
    );
    mark.material = markMaterial;
    mark.position.copyFrom(center);
    mark.parent = root;
    parts[id].spin.push(tire, mark);
  }
  return {
    root,
    wheels: buildWheelNodes(scene, root, centers, parts),
    driverEye: new Vector3(0.34, 1.2, 1.5),
    isPlaceholder: true,
    driverSeat: [],
    steeringWheel: null,
  };
}

/** Loads the official Vela S; falls back to a placeholder vehicle if it is unavailable. */
export async function createVehicleRig(scene: Scene): Promise<VehicleRig> {
  const root = new TransformNode('vehicle', scene);
  try {
    return await loadVelaS(scene, root);
  } catch (error) {
    console.warn('Vela S model unavailable, using the placeholder vehicle.', error);
    root.getChildren().forEach((child) => child.dispose());
    return buildPlaceholder(scene, root);
  }
}
