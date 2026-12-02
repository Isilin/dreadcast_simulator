import type { Gender, RaceType } from '../../model/profile.types';

/** A point of a silhouette, as fractions of its image box (x, y). */
export type BodyPoint = readonly [number, number];

export type BodyPart =
  | 'head'
  | 'chest'
  | 'legs'
  | 'feet'
  | 'leftHand'
  | 'rightHand';

export interface SilhouetteAnchors extends Record<BodyPart, BodyPoint> {
  /** Width over height of the image, to place its contained box. */
  ratio: number;
  /** The body's bounds in its image box: left, top, right, bottom. */
  outline: readonly [number, number, number, number];
}

/**
 * Where each slot points on each silhouette, and the bounds of the body (the
 * frames of the drug and the secondary). First computed from the alpha mask
 * of every image, then placed by hand in the anchor editor
 * (`src/dev/anchor-editor`, open `/src/dev/anchor-editor/` on the dev
 * server). The hands are the character's own: facing us, its left hand is on
 * the right of the screen.
 */
export const SILHOUETTE_ANCHORS: Record<
  RaceType,
  Record<Gender, SilhouetteAnchors>
> = {
  Androide: {
    male: {
      ratio: 0.5625,
      head: [0.467, 0.08],
      chest: [0.47, 0.21],
      legs: [0.477, 0.578],
      feet: [0.617, 0.745],
      leftHand: [0.682, 0.406],
      rightHand: [0.304, 0.418],
      outline: [0.256, 0.038, 0.789, 0.844],
    },
    female: {
      ratio: 0.5625,
      head: [0.474, 0.06],
      chest: [0.458, 0.22],
      legs: [0.587, 0.572],
      feet: [0.383, 0.757],
      leftHand: [0.711, 0.41],
      rightHand: [0.306, 0.374],
      outline: [0.244, 0.019, 0.744, 0.869],
    },
  },
  Elfe: {
    male: {
      ratio: 0.5625,
      head: [0.536, 0.063],
      chest: [0.548, 0.236],
      legs: [0.521, 0.564],
      feet: [0.371, 0.738],
      leftHand: [0.734, 0.415],
      rightHand: [0.35, 0.393],
      outline: [0.244, 0.013, 0.756, 0.844],
    },
    female: {
      ratio: 0.5625,
      head: [0.488, 0.097],
      chest: [0.505, 0.235],
      legs: [0.502, 0.593],
      feet: [0.35, 0.775],
      leftHand: [0.619, 0.37],
      rightHand: [0.348, 0.428],
      outline: [0.278, 0.05, 0.678, 0.85],
    },
  },
  Gnoll: {
    male: {
      ratio: 0.6875,
      head: [0.156, 0.244],
      chest: [0.505, 0.312],
      legs: [0.55, 0.539],
      feet: [0.789, 0.805],
      leftHand: [0.837, 0.548],
      rightHand: [0.251, 0.486],
      outline: [0.082, 0.113, 0.909, 0.875],
    },
    female: {
      ratio: 0.6875,
      head: [0.157, 0.257],
      chest: [0.505, 0.312],
      legs: [0.552, 0.532],
      feet: [0.797, 0.819],
      leftHand: [0.841, 0.524],
      rightHand: [0.236, 0.493],
      outline: [0.082, 0.113, 0.909, 0.875],
    },
  },
  Gobelin: {
    male: {
      ratio: 0.5625,
      head: [0.492, 0.277],
      chest: [0.477, 0.395],
      legs: [0.626, 0.616],
      feet: [0.296, 0.744],
      leftHand: [0.79, 0.559],
      rightHand: [0.219, 0.524],
      outline: [0.156, 0.231, 0.856, 0.844],
    },
    female: {
      ratio: 0.5625,
      head: [0.568, 0.249],
      chest: [0.507, 0.373],
      legs: [0.659, 0.615],
      feet: [0.301, 0.77],
      leftHand: [0.601, 0.461],
      rightHand: [0.266, 0.557],
      outline: [0.211, 0.138, 0.778, 0.856],
    },
  },
  Humain: {
    male: {
      ratio: 0.5625,
      head: [0.473, 0.07],
      chest: [0.504, 0.242],
      legs: [0.535, 0.559],
      feet: [0.528, 0.734],
      leftHand: [0.682, 0.418],
      rightHand: [0.329, 0.416],
      outline: [0.278, 0.025, 0.733, 0.831],
    },
    female: {
      ratio: 0.5625,
      head: [0.57, 0.103],
      chest: [0.584, 0.243],
      legs: [0.54, 0.615],
      feet: [0.391, 0.773],
      leftHand: [0.664, 0.341],
      rightHand: [0.446, 0.324],
      outline: [0.3, 0.063, 0.689, 0.856],
    },
  },
  Kobold: {
    male: {
      ratio: 0.5625,
      head: [0.514, 0.285],
      chest: [0.417, 0.403],
      legs: [0.589, 0.622],
      feet: [0.158, 0.748],
      leftHand: [0.75, 0.495],
      rightHand: [0.196, 0.495],
      outline: [0.067, 0.25, 0.8, 0.844],
    },
    female: {
      ratio: 0.5625,
      head: [0.675, 0.328],
      chest: [0.619, 0.445],
      legs: [0.4, 0.697],
      feet: [0.661, 0.772],
      leftHand: [0.732, 0.585],
      rightHand: [0.472, 0.524],
      outline: [0.156, 0.281, 0.778, 0.863],
    },
  },
  Nain: {
    male: {
      ratio: 0.5625,
      head: [0.537, 0.232],
      chest: [0.591, 0.393],
      legs: [0.587, 0.622],
      feet: [0.433, 0.778],
      leftHand: [0.764, 0.589],
      rightHand: [0.313, 0.57],
      outline: [0.233, 0.188, 0.811, 0.844],
    },
    female: {
      ratio: 0.5625,
      head: [0.523, 0.344],
      chest: [0.563, 0.433],
      legs: [0.654, 0.668],
      feet: [0.456, 0.774],
      leftHand: [0.795, 0.58],
      rightHand: [0.299, 0.531],
      outline: [0.244, 0.275, 0.8, 0.863],
    },
  },
  Orc: {
    male: {
      ratio: 0.5625,
      head: [0.406, 0.097],
      chest: [0.493, 0.258],
      legs: [0.64, 0.62],
      feet: [0.32, 0.744],
      leftHand: [0.664, 0.495],
      rightHand: [0.229, 0.486],
      outline: [0.133, 0.05, 0.856, 0.844],
    },
    female: {
      ratio: 0.5625,
      head: [0.624, 0.214],
      chest: [0.486, 0.343],
      legs: [0.479, 0.548],
      feet: [0.252, 0.785],
      leftHand: [0.718, 0.49],
      rightHand: [0.147, 0.481],
      outline: [0.078, 0.1, 0.844, 0.869],
    },
  },
  Outrilien: {
    male: {
      ratio: 0.5625,
      head: [0.36, 0.114],
      chest: [0.456, 0.241],
      legs: [0.5, 0.526],
      feet: [0.258, 0.767],
      leftHand: [0.781, 0.416],
      rightHand: [0.226, 0.46],
      outline: [0.144, 0.063, 0.833, 0.838],
    },
    female: {
      ratio: 0.5625,
      head: [0.395, 0.136],
      chest: [0.432, 0.265],
      legs: [0.512, 0.584],
      feet: [0.29, 0.793],
      leftHand: [0.706, 0.466],
      rightHand: [0.208, 0.465],
      outline: [0.156, 0.088, 0.722, 0.863],
    },
  },
  Troll: {
    male: {
      ratio: 0.5625,
      head: [0.482, 0.109],
      chest: [0.487, 0.265],
      legs: [0.5, 0.52],
      feet: [0.268, 0.77],
      leftHand: [0.851, 0.586],
      rightHand: [0.177, 0.548],
      outline: [0.067, 0.056, 0.889, 0.844],
    },
    female: {
      ratio: 0.5625,
      head: [0.463, 0.141],
      chest: [0.468, 0.278],
      legs: [0.472, 0.568],
      feet: [0.226, 0.789],
      leftHand: [0.823, 0.544],
      rightHand: [0.149, 0.519],
      outline: [0.089, 0.063, 0.867, 0.863],
    },
  },
  Vautour: {
    male: {
      ratio: 0.5625,
      head: [0.619, 0.224],
      chest: [0.542, 0.348],
      legs: [0.75, 0.616],
      feet: [0.133, 0.781],
      leftHand: [0.947, 0.534],
      rightHand: [0.233, 0.449],
      outline: [0.078, 0.181, 0.978, 0.844],
    },
    female: {
      ratio: 0.5625,
      head: [0.627, 0.197],
      chest: [0.638, 0.289],
      legs: [0.484, 0.623],
      feet: [0.347, 0.803],
      leftHand: [0.86, 0.456],
      rightHand: [0.196, 0.464],
      outline: [0.144, 0.15, 0.9, 0.869],
    },
  },
};

export const getSilhouetteAnchors = (
  race: RaceType,
  gender: Gender,
): SilhouetteAnchors =>
  SILHOUETTE_ANCHORS[race]?.[gender] ?? SILHOUETTE_ANCHORS.Humain.male;
