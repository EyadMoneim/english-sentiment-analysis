export interface SampleReview {
  id: string;
  label: string;
  tag: string;
  text: string;
}

export const SAMPLE_REVIEWS: readonly SampleReview[] = [
  {
    id: 'acclaimed-drama',
    label: 'Acclaimed drama',
    tag: 'Positive',
    text: 'An extraordinary film with brilliant acting, heartfelt writing, and unforgettable cinematography. Every scene felt purposeful and earned, building toward a finale that stayed with me long after the credits rolled.',
  },
  {
    id: 'panned-sequel',
    label: 'Panned sequel',
    tag: 'Negative',
    text: 'A painfully dull waste of two hours with wooden performances, clumsy pacing, and a completely broken plot that never went anywhere. Even the visual effects looked unfinished.',
  },
  {
    id: 'mixed-critique',
    label: 'Mixed critique',
    tag: 'Nuanced',
    text: 'The cinematography and score are undeniably lush, and the lead gives a committed performance, yet the middle act drags terribly and the script abandons its most interesting questions in favor of a rushed, predictable twist.',
  },
  {
    id: 'long-cut',
    label: 'Long review (>128 tokens)',
    tag: 'Truncation test',
    text: 'From the opening tracking shot through the quiet final conversation on the train platform, the director demonstrates remarkable restraint and control over tone. Each supporting character feels lived-in rather than written to deliver exposition, and the production design captures the texture of the late seventies without turning the film into a museum piece. While a few viewers may find the deliberate rhythm demanding during the first forty minutes, the patience pays off handsomely once the central conflict surfaces. The dialogue snaps with dry humor, the sound mix rewards careful listening, and the two leads share an effortless chemistry that makes every silence register. Even when the third act takes an unexpected detour into darker territory, the screenplay earns every emotional beat and leaves a lingering impression of genuine craft that very few contemporary studio dramas manage to sustain.',
  },
] as const;
