import type { GearSelector } from '@yamba/driving-engine';
import { MESSAGES } from './messages';
import { formatSpeedKilometersPerHour } from './speed-format';

export type CameraKind = 'chase' | 'driver';

export interface HudView {
  readonly speedMetersPerSecond: number;
  readonly gear: GearSelector;
  readonly camera: CameraKind;
  readonly paused: boolean;
}

function element(tag: string, className: string, parent: HTMLElement): HTMLElement {
  const created = document.createElement(tag);
  created.className = className;
  parent.appendChild(created);
  return created;
}

/** Dashboard overlay: speed, direction selector, active camera and the list of controls. */
export class Hud {
  private readonly speed: HTMLElement;
  private readonly gear: HTMLElement;
  private readonly camera: HTMLElement;
  private readonly status: HTMLElement;

  constructor(root: HTMLElement) {
    const dashboard = element('div', 'hud-dashboard', root);
    this.speed = element('span', 'hud-speed', dashboard);
    element('span', 'hud-unit', dashboard).textContent = MESSAGES.speedUnit;
    this.gear = element('span', 'hud-gear', dashboard);
    this.camera = element('div', 'hud-camera', root);
    this.status = element('div', 'hud-status', root);

    const controls = element('div', 'hud-controls', root);
    element('strong', 'hud-controls-title', controls).textContent = MESSAGES.controlsTitle;
    for (const line of MESSAGES.controls) {
      element('div', 'hud-controls-line', controls).textContent = line;
    }
  }

  update(view: HudView): void {
    this.speed.textContent = formatSpeedKilometersPerHour(view.speedMetersPerSecond);
    this.gear.textContent = view.gear === 'drive' ? MESSAGES.gearDrive : MESSAGES.gearReverse;
    this.camera.textContent =
      view.camera === 'chase' ? MESSAGES.cameraChase : MESSAGES.cameraDriver;
    if (view.paused) {
      this.status.textContent = MESSAGES.paused;
    } else if (this.status.textContent === MESSAGES.paused) {
      this.status.textContent = '';
    }
  }

  showNotice(text: string): void {
    this.status.textContent = text;
  }
}
