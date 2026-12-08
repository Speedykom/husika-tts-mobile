/**
 * Fine-tuned Toposa and Pokot voices, streamed from a Husika TTS server.
 *
 * The checkpoints are Coqui VITS models that live in private Hugging Face
 * repositories. The server pulls the one that is asked for (and nothing else)
 * the first time it is used, then the app streams the audio. Only one model is
 * recommended for a first test; the others are optional and only work when the
 * server has them enabled (TOPOSA_MODELS / POKOT_MODELS).
 *
 * The numbers are validation-set results from the Husika TTS publication
 * (docs.husika.de). They come from automatic metrics, not from native
 * speakers, and absolute error rates cannot be compared across languages.
 */

export interface ModelMetrics {
  /** Character error rate of a related-language recogniser, 0..1. Lower is clearer. */
  cer: number;
  /** Same measure on the real recordings of the same sentences. */
  realCer: number;
  /** Predicted naturalness (UTMOS, 1..5). Higher is more natural. */
  utmos: number;
  /** UTMOS of the real recordings, when it was measured. */
  realUtmos: number | null;
  /** How much the voice sounds like the real speaker, 0..1. */
  similarity: number;
  /** Same measure between real recordings of that speaker. */
  realSimilarity: number;
  /** Generated length divided by real length. Below 1 means faster than the speaker. */
  pace: number;
  /** What the numbers were measured on. */
  evalSet: string;
}

export interface FinetunedModel {
  /** Language code understood by the server's /tts endpoint. */
  code: string;
  language: 'Toposa' | 'Pokot' | 'Turkana' | 'Karamojong';
  iso: string;
  nativeName: string;
  /** Short name shown in the app. */
  name: string;
  /** What the model is for, in one plain sentence. */
  role: string;
  /** Hugging Face repository the server pulls from. */
  repo: string;
  /** Released checkpoint step. */
  step: number;
  /** Size of the weights the server downloads, in MB, when known. */
  downloadMb: number | null;
  /** The model to try first. */
  recommended: boolean;
  /** What the server needs before this model can be played, when it is not just a setting. */
  serverHint?: string;
  samples: string[];
  metrics: ModelMetrics;
}

const TOPOSA_REAL = { realCer: 0.1315, realUtmos: 2.3085, realSimilarity: 0.8621 };
const TOPOSA_SET = '36 held-out validation sentences, speaker LA';
// Real-speech references for Pokot are derived from the published gaps to real speech.
const POKOT_REAL = { realCer: 0.2723, realUtmos: null, realSimilarity: 0.9174 };
const POKOT_SET = '80 held-out validation sentences, speaker PK03';

// Turkana numbers come from the Turkana benchmark (Karamojong recogniser, collected test set).
const TURKANA_REAL = { realCer: 0.17, realUtmos: 2.16, realSimilarity: 0.912 };
const TURKANA_SET = '70 held-out collected sentences, ten speakers';
const TURKANA_HINT =
  'It needs a server with the Turkana engine (husika-tts PR #25) and a TURKANA_MODELS setting.';
// Karamojong K05 numbers come from the model repo's eval/metrics.json (validation split).
const KDJ_SET = '84 held-out validation sentences, speaker K05';

const TURKANA_SAMPLES = [
  'abu tama itemokino imorikinakae alotoma ngirotin lu igirere ka akipotun ngakiro kidiama nginyas ekuwom ka ngakiro akolong akamu ka akiporo',
  'natar aiye kristoit iyong itwaniarei kristoit nyejeikin aisubiongakur naikotenguna ka inyo',
];
const KDJ_SAMPLES = ['Ejok, bo iyong?', 'Akweet Husika.', 'Eyalama noi.'];

const TOPOSA_SAMPLES = [
  'tana joko tau nacik daan kisiemeto ngibaren kalo wukor koni edakasi',
  'eringa nabo ngiketemo ngadison ebasi epote ngakalesinei nakaalak karamong ka nyewae loka mandera',
];
const POKOT_SAMPLES = [
  'poru rop nyo mining kikoroto pekat',
  'mi kikonoto nyo po puser ompo wolo witoy puser cho mukoykimas pich akunyar nyar tikwin lachim cho po ngala tililin',
];

export const FINETUNED_MODELS: FinetunedModel[] = [
  {
    code: 'toq-clear',
    language: 'Toposa',
    iso: 'ss',
    nativeName: 'Toposa',
    name: 'Clear Speech',
    role: 'The clearest Toposa voice. Best for a message you hear once.',
    repo: 'speedykom-group/toposa-mms-vits-clear-v1',
    step: 8000,
    downloadMb: 145,
    recommended: true,
    samples: TOPOSA_SAMPLES,
    metrics: {
      cer: 0.1565, utmos: 2.235, similarity: 0.859, pace: 0.905,
      ...TOPOSA_REAL, evalSet: TOPOSA_SET,
    },
  },
  {
    code: 'toq-natural',
    language: 'Toposa',
    iso: 'ss',
    nativeName: 'Toposa',
    name: 'Natural Voice',
    role: 'Sounds the most natural and closest to the speaker, slightly less clear.',
    repo: 'speedykom-group/toposa-mms-vits-natural-v1',
    step: 8000,
    downloadMb: 145,
    recommended: false,
    samples: TOPOSA_SAMPLES,
    metrics: {
      cer: 0.1742, utmos: 2.292, similarity: 0.887, pace: 0.9,
      ...TOPOSA_REAL, evalSet: TOPOSA_SET,
    },
  },
  {
    code: 'toq-5spk',
    language: 'Toposa',
    iso: 'ss',
    nativeName: 'Toposa',
    name: 'Five Voices',
    role: 'One model, five speakers. Covers more voices, at a cost in clarity.',
    repo: 'speedykom-group/toposa-mms-vits-5speakers-v1',
    step: 7000,
    downloadMb: null,
    recommended: false,
    samples: TOPOSA_SAMPLES,
    metrics: {
      cer: 0.2273, utmos: 2.239, similarity: 0.86, pace: 0.797,
      ...TOPOSA_REAL, evalSet: TOPOSA_SET,
    },
  },
  {
    code: 'pko-p1',
    language: 'Pokot',
    iso: 'ke',
    nativeName: 'Pökoot',
    name: 'P1 Community Voice',
    role: 'The clearest Pokot voice, in the voice of one speaker.',
    repo: 'speedykom-group/pokot-tts-p1-kdj-pk03-s8000',
    step: 8000,
    downloadMb: null,
    recommended: false,
    samples: POKOT_SAMPLES,
    metrics: {
      cer: 0.3086, utmos: 1.663, similarity: 0.93, pace: 0.893,
      ...POKOT_REAL, evalSet: POKOT_SET,
    },
  },
  {
    code: 'pko-p2',
    language: 'Pokot',
    iso: 'ke',
    nativeName: 'Pökoot',
    name: 'P2 Kupsabiny Bridge',
    role: 'Built from a closer related language. Slightly more natural, slightly less clear.',
    repo: 'speedykom-group/pokot-tts-p2-kpz-pk03-s8000',
    step: 8000,
    downloadMb: null,
    recommended: false,
    samples: POKOT_SAMPLES,
    metrics: {
      cer: 0.3173, utmos: 1.695, similarity: 0.93, pace: 0.877,
      ...POKOT_REAL, evalSet: POKOT_SET,
    },
  },
  {
    code: 'pko-p3',
    language: 'Pokot',
    iso: 'ke',
    nativeName: 'Pökoot',
    name: 'P3 Five Voices',
    role: 'One model, five speakers. Covers more voices, at a cost in clarity.',
    repo: 'speedykom-group/pokot-tts-p3-kdj-all-s6000',
    step: 6000,
    downloadMb: null,
    recommended: false,
    samples: POKOT_SAMPLES,
    metrics: {
      cer: 0.3811, utmos: 1.63, similarity: 0.905, pace: 0.871,
      ...POKOT_REAL, evalSet: POKOT_SET,
    },
  },
  {
    code: 'tuv-col',
    language: 'Turkana',
    iso: 'ke',
    nativeName: "Ng'aturkana",
    name: 'Collected data (14 voices)',
    role: 'Trained on recordings collected by the team. Keeps the real speakers’ voices and pace.',
    repo: 'speedykom-group/turkana-mms-vits-collected-v1',
    step: 10000,
    downloadMb: null,
    recommended: false,
    serverHint: TURKANA_HINT,
    samples: TURKANA_SAMPLES,
    metrics: {
      cer: 0.335, utmos: 1.88, similarity: 0.893, pace: 1.0,
      ...TURKANA_REAL, evalSet: TURKANA_SET,
    },
  },
  {
    code: 'tuv-open',
    language: 'Turkana',
    iso: 'ke',
    nativeName: "Ng'aturkana",
    name: 'Open data (one voice)',
    role: 'Trained on the open dataset. As clear on the test sentences, but a different, much faster voice.',
    repo: 'speedykom-group/turkana-mms-vits-open-v1',
    step: 10000,
    downloadMb: null,
    recommended: false,
    serverHint: TURKANA_HINT,
    samples: TURKANA_SAMPLES,
    metrics: {
      cer: 0.33, utmos: 1.74, similarity: 0.637, pace: 0.57,
      ...TURKANA_REAL, evalSet: TURKANA_SET,
    },
  },
  {
    code: 'kdj-k05',
    language: 'Karamojong',
    iso: 'ug',
    nativeName: 'Ngakarimojong',
    name: 'K05 Voice',
    role: 'The Karamojong model, in the voice of one speaker. The closest to real speech of all the models.',
    repo: 'speedykom-group/karamojong-mms-vits-k05-v1',
    step: 8000,
    downloadMb: null,
    recommended: false,
    serverHint: 'No server engine for this model exists yet.',
    samples: KDJ_SAMPLES,
    metrics: {
      cer: 0.1017, utmos: 1.871, similarity: 0.9347, pace: 0.9643,
      realCer: 0.0779, realUtmos: 2.13, realSimilarity: 0.9185, evalSet: KDJ_SET,
    },
  },
];

export const getFinetunedModel = (code: string) =>
  FINETUNED_MODELS.find((m) => m.code === code);
