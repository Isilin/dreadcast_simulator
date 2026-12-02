import type { Gender, RaceType } from '../../model/profile.types';

/** A point of a silhouette, as fractions of its image box (x, y). */
export type BodyPoint = readonly [number, number];

export type BodyPart =
  | 'head'
  | 'eyes'
  | 'neck'
  | 'chest'
  | 'shoulder'
  | 'waist'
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
 * Where each slot points on each silhouette. Computed once from the alpha
 * mask of every image, then checked on a contact sheet of the 22
 * silhouettes:
 * - head, eyes and chest: bands under the top of the body;
 * - neck: the narrowest row under the head; shoulder: the right end of the
 *   torso a little below it;
 * - waist: the torso between the chest and the knees;
 * - hands: the lowest point of each arm standing out of the torso;
 * - legs: the knee band; feet: the left foot;
 * - outline: the bounds of the opaque pixels.
 * The hands read as a mirror: the left hand is on the left of the screen.
 */
export const SILHOUETTE_ANCHORS: Record<
  RaceType,
  Record<Gender, SilhouetteAnchors>
> = {
  Androide: {
    male: {
      ratio: 0.5625,
      head: [0.483, 0.091],
      eyes: [0.456, 0.081],
      neck: [0.522, 0.119],
      chest: [0.53, 0.252],
      shoulder: [0.625, 0.175],
      waist: [0.439, 0.419],
      legs: [0.489, 0.616],
      feet: [0.39, 0.763],
      leftHand: [0.383, 0.531],
      rightHand: [0.717, 0.425],
      outline: [0.256, 0.038, 0.789, 0.844],
    },
    female: {
      ratio: 0.5625,
      head: [0.458, 0.063],
      eyes: [0.456, 0.063],
      neck: [0.456, 0.1],
      chest: [0.504, 0.244],
      shoulder: [0.597, 0.163],
      waist: [0.494, 0.413],
      legs: [0.567, 0.625],
      feet: [0.378, 0.782],
      leftHand: [0.311, 0.538],
      rightHand: [0.678, 0.419],
      outline: [0.244, 0.019, 0.744, 0.869],
    },
  },
  Elfe: {
    male: {
      ratio: 0.5625,
      head: [0.536, 0.063],
      eyes: [0.528, 0.056],
      neck: [0.539, 0.088],
      chest: [0.548, 0.236],
      shoulder: [0.656, 0.15],
      waist: [0.556, 0.406],
      legs: [0.522, 0.614],
      feet: [0.37, 0.761],
      leftHand: [0.333, 0.394],
      rightHand: [0.733, 0.419],
      outline: [0.244, 0.013, 0.756, 0.844],
    },
    female: {
      ratio: 0.5625,
      head: [0.488, 0.097],
      eyes: [0.483, 0.094],
      neck: [0.489, 0.138],
      chest: [0.503, 0.261],
      shoulder: [0.62, 0.194],
      waist: [0.478, 0.425],
      legs: [0.484, 0.627],
      feet: [0.35, 0.775],
      leftHand: [0.333, 0.406],
      rightHand: [0.628, 0.331],
      outline: [0.278, 0.05, 0.678, 0.85],
    },
  },
  Gnoll: {
    male: {
      ratio: 0.6875,
      head: [0.433, 0.162],
      eyes: [0.445, 0.156],
      neck: [0.414, 0.181],
      chest: [0.505, 0.312],
      shoulder: [0.725, 0.238],
      waist: [0.614, 0.469],
      legs: [0.591, 0.663],
      feet: [0.789, 0.805],
      leftHand: [0.377, 0.581],
      rightHand: [0.832, 0.563],
      outline: [0.082, 0.113, 0.909, 0.875],
    },
    female: {
      ratio: 0.6875,
      head: [0.433, 0.162],
      eyes: [0.445, 0.156],
      neck: [0.414, 0.181],
      chest: [0.505, 0.312],
      shoulder: [0.725, 0.238],
      waist: [0.614, 0.469],
      legs: [0.591, 0.663],
      feet: [0.789, 0.805],
      leftHand: [0.377, 0.581],
      rightHand: [0.832, 0.563],
      outline: [0.082, 0.113, 0.909, 0.875],
    },
  },
  Gobelin: {
    male: {
      ratio: 0.5625,
      head: [0.492, 0.277],
      eyes: [0.55, 0.263],
      neck: [0.494, 0.3],
      chest: [0.477, 0.395],
      shoulder: [0.645, 0.338],
      waist: [0.4, 0.519],
      legs: [0.6, 0.675],
      feet: [0.3, 0.784],
      leftHand: [0.256, 0.606],
      rightHand: [0.806, 0.569],
      outline: [0.156, 0.231, 0.856, 0.844],
    },
    female: {
      ratio: 0.5625,
      head: [0.537, 0.188],
      eyes: [0.556, 0.175],
      neck: [0.561, 0.2],
      chest: [0.525, 0.331],
      shoulder: [0.633, 0.256],
      waist: [0.511, 0.475],
      legs: [0.4, 0.649],
      feet: [0.304, 0.784],
      leftHand: [0.239, 0.569],
      rightHand: [0.639, 0.575],
      outline: [0.211, 0.138, 0.778, 0.856],
    },
  },
  Humain: {
    male: {
      ratio: 0.5625,
      head: [0.473, 0.07],
      eyes: [0.472, 0.069],
      neck: [0.483, 0.119],
      chest: [0.504, 0.242],
      shoulder: [0.635, 0.175],
      waist: [0.494, 0.406],
      legs: [0.511, 0.604],
      feet: [0.474, 0.757],
      leftHand: [0.333, 0.425],
      rightHand: [0.606, 0.519],
      outline: [0.278, 0.025, 0.733, 0.831],
    },
    female: {
      ratio: 0.5625,
      head: [0.566, 0.104],
      eyes: [0.572, 0.106],
      neck: [0.556, 0.156],
      chest: [0.529, 0.272],
      shoulder: [0.628, 0.206],
      waist: [0.528, 0.438],
      legs: [0.5, 0.634],
      feet: [0.391, 0.773],
      leftHand: [0.389, 0.319],
      rightHand: [0.667, 0.325],
      outline: [0.3, 0.063, 0.689, 0.856],
    },
  },
  Kobold: {
    male: {
      ratio: 0.5625,
      head: [0.514, 0.285],
      eyes: [0.517, 0.281],
      neck: [0.517, 0.313],
      chest: [0.417, 0.403],
      shoulder: [0.58, 0.356],
      waist: [0.428, 0.525],
      legs: [0.633, 0.68],
      feet: [0.141, 0.794],
      leftHand: [0.211, 0.563],
      rightHand: [0.589, 0.613],
      outline: [0.067, 0.25, 0.8, 0.844],
    },
    female: {
      ratio: 0.5625,
      head: [0.647, 0.317],
      eyes: [0.644, 0.313],
      neck: [0.622, 0.363],
      chest: [0.528, 0.438],
      shoulder: [0.644, 0.394],
      waist: [0.461, 0.556],
      legs: [0.4, 0.697],
      feet: [0.321, 0.809],
      leftHand: [0.422, 0.625],
      rightHand: [0.672, 0.638],
      outline: [0.156, 0.281, 0.778, 0.863],
    },
  },
  Nain: {
    male: {
      ratio: 0.5625,
      head: [0.537, 0.232],
      eyes: [0.533, 0.225],
      neck: [0.539, 0.244],
      chest: [0.572, 0.364],
      shoulder: [0.713, 0.294],
      waist: [0.533, 0.494],
      legs: [0.522, 0.655],
      feet: [0.433, 0.778],
      leftHand: [0.289, 0.588],
      rightHand: [0.794, 0.588],
      outline: [0.233, 0.188, 0.811, 0.844],
    },
    female: {
      ratio: 0.5625,
      head: [0.533, 0.311],
      eyes: [0.522, 0.306],
      neck: [0.511, 0.381],
      chest: [0.563, 0.433],
      shoulder: [0.669, 0.4],
      waist: [0.589, 0.55],
      legs: [0.644, 0.694],
      feet: [0.472, 0.807],
      leftHand: [0.272, 0.538],
      rightHand: [0.661, 0.631],
      outline: [0.244, 0.275, 0.8, 0.863],
    },
  },
  Orc: {
    male: {
      ratio: 0.5625,
      head: [0.45, 0.106],
      eyes: [0.4, 0.094],
      neck: [0.472, 0.119],
      chest: [0.493, 0.258],
      shoulder: [0.697, 0.181],
      waist: [0.367, 0.419],
      legs: [0.433, 0.622],
      feet: [0.305, 0.769],
      leftHand: [0.344, 0.538],
      rightHand: [0.672, 0.431],
      outline: [0.133, 0.05, 0.856, 0.844],
    },
    female: {
      ratio: 0.5625,
      head: [0.559, 0.153],
      eyes: [0.539, 0.144],
      neck: [0.606, 0.244],
      chest: [0.448, 0.309],
      shoulder: [0.611, 0.269],
      waist: [0.45, 0.463],
      legs: [0.378, 0.651],
      feet: [0.233, 0.795],
      leftHand: [0.133, 0.5],
      rightHand: [0.583, 0.569],
      outline: [0.078, 0.1, 0.844, 0.869],
    },
  },
  Outrilien: {
    male: {
      ratio: 0.5625,
      head: [0.36, 0.114],
      eyes: [0.344, 0.106],
      neck: [0.272, 0.156],
      chest: [0.453, 0.268],
      shoulder: [0.561, 0.206],
      waist: [0.5, 0.425],
      legs: [0.522, 0.622],
      feet: [0.258, 0.767],
      leftHand: [0.322, 0.538],
      rightHand: [0.722, 0.538],
      outline: [0.144, 0.063, 0.833, 0.838],
    },
    female: {
      ratio: 0.5625,
      head: [0.395, 0.136],
      eyes: [0.394, 0.131],
      neck: [0.422, 0.175],
      chest: [0.432, 0.291],
      shoulder: [0.528, 0.225],
      waist: [0.461, 0.45],
      legs: [0.533, 0.644],
      feet: [0.29, 0.793],
      leftHand: [0.311, 0.563],
      rightHand: [0.656, 0.563],
      outline: [0.156, 0.088, 0.722, 0.863],
    },
  },
  Troll: {
    male: {
      ratio: 0.5625,
      head: [0.482, 0.109],
      eyes: [0.483, 0.1],
      neck: [0.478, 0.125],
      chest: [0.487, 0.265],
      shoulder: [0.758, 0.188],
      waist: [0.494, 0.425],
      legs: [0.502, 0.62],
      feet: [0.268, 0.77],
      leftHand: [0.189, 0.488],
      rightHand: [0.828, 0.538],
      outline: [0.067, 0.056, 0.889, 0.844],
    },
    female: {
      ratio: 0.5625,
      head: [0.456, 0.119],
      eyes: [0.45, 0.106],
      neck: [0.456, 0.175],
      chest: [0.468, 0.278],
      shoulder: [0.61, 0.219],
      waist: [0.478, 0.438],
      legs: [0.322, 0.633],
      feet: [0.226, 0.789],
      leftHand: [0.122, 0.544],
      rightHand: [0.839, 0.55],
      outline: [0.089, 0.063, 0.867, 0.863],
    },
  },
  Vautour: {
    male: {
      ratio: 0.5625,
      head: [0.561, 0.23],
      eyes: [0.6, 0.219],
      neck: [0.55, 0.244],
      chest: [0.515, 0.357],
      shoulder: [0.709, 0.294],
      waist: [0.55, 0.494],
      legs: [0.711, 0.655],
      feet: [0.133, 0.781],
      leftHand: [0.294, 0.55],
      rightHand: [0.817, 0.588],
      outline: [0.078, 0.181, 0.978, 0.844],
    },
    female: {
      ratio: 0.5625,
      head: [0.627, 0.197],
      eyes: [0.633, 0.188],
      neck: [0.639, 0.213],
      chest: [0.517, 0.34],
      shoulder: [0.704, 0.269],
      waist: [0.506, 0.488],
      legs: [0.456, 0.665],
      feet: [0.347, 0.803],
      leftHand: [0.167, 0.481],
      rightHand: [0.683, 0.588],
      outline: [0.144, 0.15, 0.9, 0.869],
    },
  },
};

export const getSilhouetteAnchors = (
  race: RaceType,
  gender: Gender,
): SilhouetteAnchors =>
  SILHOUETTE_ANCHORS[race]?.[gender] ?? SILHOUETTE_ANCHORS.Humain.male;
