/**
 * User-facing texts. No internationalisation mechanism has been chosen yet, so this
 * typed dictionary keeps every text out of the code until that decision is made.
 */
export const MESSAGES = {
  speedUnit: 'km/h',
  gearDrive: 'D',
  gearReverse: 'R',
  cameraChase: 'Caméra extérieure',
  cameraDriver: 'Caméra conducteur',
  paused: 'Pause',
  modelMissing: 'Modèle Vela S introuvable : véhicule de remplacement affiché.',
  controlsTitle: 'Commandes',
  controls: [
    'Accélérer : flèche haut ou W',
    'Freiner : flèche bas ou S',
    'Direction : flèches gauche et droite ou A et D',
    'Marche arrière : E (bascule D / R)',
    'Changer de caméra : C',
    'Réinitialiser : R',
  ],
} as const;
