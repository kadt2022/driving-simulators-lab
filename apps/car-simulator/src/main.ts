import '@babylonjs/loaders/glTF';
import { Engine, Scene } from '@babylonjs/core';
import { createStandingState, DrivingSession } from '@yamba/driving-engine';
import './style.css';
import { SIMULATION_TIMING, START_POSE, VELA_S_SPEC } from './config/vela-s';
import { KeyboardDriveCommandSource } from './input/keyboard-command-source';
import type { DriveAction } from './input/key-bindings';
import { CameraRig } from './rendering/camera-rig';
import { createEnvironment } from './rendering/scene-environment';
import { createVehicleRig } from './rendering/vehicle-model';
import { VehicleView } from './rendering/vehicle-view';
import { Hud } from './ui/hud';
import { MESSAGES } from './ui/messages';

function requireElement<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (found === null) {
    throw new Error(`Missing element #${id}`);
  }
  return found as T;
}

async function start(): Promise<void> {
  const canvas = requireElement<HTMLCanvasElement>('scene');
  const hud = new Hud(requireElement('hud'));

  const engine = new Engine(canvas, true);
  // Render at the screen's pixel density (capped) so the image is sharp, not stretched.
  engine.setHardwareScalingLevel(1 / Math.min(window.devicePixelRatio, 2));
  engine.resize();
  const scene = new Scene(engine);
  const environment = createEnvironment(scene);
  const rig = await createVehicleRig(scene);
  for (const mesh of rig.meshes) {
    mesh.receiveShadows = true;
    if (!mesh.material?.name.includes('glazing')) {
      environment.shadows.addShadowCaster(mesh);
    }
  }
  if (rig.isPlaceholder) {
    hud.showNotice(MESSAGES.modelMissing);
  }

  const view = new VehicleView(rig);
  const cameras = new CameraRig(scene, rig.root, rig.driverEye);

  const initialState = createStandingState(START_POSE);
  const keyboard = new KeyboardDriveCommandSource((action: DriveAction) => {
    if (action === 'toggleReverse') {
      keyboard.toggleGear();
    } else if (action === 'toggleCamera') {
      cameras.toggle();
    } else {
      keyboard.releaseAll();
      const snapshot = session.reset();
      view.apply(snapshot.rendered);
      cameras.snap(snapshot.rendered);
    }
  });
  const session = new DrivingSession({
    spec: VELA_S_SPEC,
    initialState,
    commandSource: keyboard,
    timing: SIMULATION_TIMING,
  });
  keyboard.attach(window);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      session.pause();
    } else {
      session.resume();
    }
  });
  window.addEventListener('resize', () => engine.resize());

  view.apply(initialState);
  cameras.snap(initialState);

  engine.runRenderLoop(() => {
    const elapsedSeconds = engine.getDeltaTime() / 1000;
    keyboard.update(elapsedSeconds);
    const snapshot = session.update(elapsedSeconds);
    view.apply(snapshot.rendered);
    cameras.update(snapshot.rendered, elapsedSeconds);
    hud.update({
      speedMetersPerSecond: snapshot.current.speedMetersPerSecond,
      gear: keyboard.selectedGear,
      camera: cameras.kind,
      paused: snapshot.isPaused,
    });
    scene.render();
  });
}

start().catch((error: unknown) => {
  console.error(error);
});
