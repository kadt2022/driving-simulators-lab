const KILOMETERS_PER_HOUR_PER_METER_PER_SECOND = 3.6;

/** Speed shown on the dashboard, in whole km/h, from the engine speed in m/s. */
export function formatSpeedKilometersPerHour(speedMetersPerSecond: number): string {
  const kilometersPerHour =
    Math.abs(speedMetersPerSecond) * KILOMETERS_PER_HOUR_PER_METER_PER_SECOND;
  return String(Math.round(kilometersPerHour));
}
