import type { DriveCommands } from '../../domain/vehicle/drive-commands';

/** Port implemented by input adapters; the session samples it once per simulation step. */
export interface DriveCommandSource {
  read(): DriveCommands;
}
