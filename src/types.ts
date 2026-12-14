export type ScreenMode =
  | 'title'
  | 'intro'
  | 'destination'
  | 'trivia'
  | 'warp'
  | 'final_challenge'
  | 'ending';

export type DocId =
  | 'magna_carta'
  | 'common_law'
  | 'va_charters'
  | 'va_declaration_rights'
  | 'declaration_independence'
  | 'articles_confederation'
  | 'va_statute_religion'
  | 'virginia_plan'
  | 'new_jersey_plan'
  | 'us_constitution'
  | 'federalist_papers'
  | 'bill_of_rights';

export interface HistoricalDocument {
  id: DocId;
  title: string;
  date: string;
  destinationId: number;
  authorshipLabel: string;
  authorshipDetail: string;
  background: string;
  excerpt: string;
  excerptSource: string;
  significance: string;
  constitutionalConnection: string;
}

export interface DialogueOption {
  label: string;
  response: string;
  speaker?: string;
  isCorrect?: boolean;
  feedback?: string;
  advances?: boolean;
}

export interface DialogueStep {
  speaker: string;
  role: string;
  avatarEmoji: string;
  avatarColor: string;
  isChrono?: boolean;
  text: string;
  authenticQuote?: {
    text: string;
    citation: string;
  };
  options?: DialogueOption[];
}

export interface QuizQuestion {
  prompt: string;
  context?: string;
  options: {
    label: string;
    isCorrect: boolean;
    feedback: string;
  }[];
}

export interface SequenceItem {
  id: string;
  label: string;
  detail: string;
  correctOrder: number; // 0-indexed
}

export interface MatchPair {
  id: string;
  leftLabel: string;
  leftSub?: string;
  rightId: string;
  rightLabel: string;
  explanation: string;
}

export interface InspectStatement {
  id: string;
  text: string;
  isTrueGrievance: boolean;
  explanation: string;
}

export interface CrisisScenario {
  title: string;
  year: string;
  situation: string;
  options: {
    label: string;
    isCorrect: boolean;
    outcome: string;
  }[];
}

export interface SortItem {
  id: string;
  label: string;
  correctBucket: string;
  explanation: string;
}

export type ChallengeData =
  | {
      type: 'dialogue';
      intro?: string;
      steps: DialogueStep[];
    }
  | {
      type: 'quiz';
      intro: string;
      questions: QuizQuestion[];
    }
  | {
      type: 'sequence';
      intro: string;
      instruction: string;
      items: SequenceItem[];
      successFeedback: string;
    }
  | {
      type: 'match';
      intro: string;
      instruction: string;
      pairs: MatchPair[];
      successFeedback: string;
    }
  | {
      type: 'grievance_inspect';
      intro: string;
      instruction: string;
      statements: InspectStatement[];
      successFeedback: string;
    }
  | {
      type: 'crisis_sim';
      intro: string;
      scenarios: CrisisScenario[];
      closingNote: string;
    }
  | {
      type: 'sort_buckets';
      intro: string;
      instruction: string;
      buckets: { id: string; label: string; sub?: string }[];
      items: SortItem[];
      successFeedback: string;
    };

export interface Hotspot {
  id: string;
  title: string;
  shortLabel: string;
  icon: string;
  xPercent: number; // 12..88
  yPercent: number; // 24..74
  speakerName: string;
  speakerRole: string;
  unlocksDocs?: DocId[];
  challenge: ChallengeData;
}

export interface Destination {
  id: number; // 1..6
  yearLabel: string;
  locationTitle: string;
  subtitle: string;
  backgroundPath: string;
  atmosphere: 'medieval' | 'harbor' | 'candlelight' | 'dusk' | 'sunbeams' | 'dawn';
  arrivalNarrative: string;
  chronoBlunder: {
    blunderText: string;
    correctionPrompt: string;
    options: {
      label: string;
      isCorrect: boolean;
      chronoReply: string;
    }[];
  };
  hotspots: Hotspot[];
  artifactName: string;
  artifactDescription: string;
  passwordClueWord: string;
  passwordClueReflection: string;
}

export interface TriviaQuestion {
  prompt: string;
  choices: string[];
  correctIndex: number;
  fact: string;
}

export interface EraTriviaSet {
  afterDestId: number;
  title: string;
  subtitle: string;
  durationSeconds: number;
  questions: TriviaQuestion[];
}

export interface SaveState {
  schemaVersion: number;
  currentDestination: number; // 1..6
  completedHotspots: string[];
  correctedBlunders: number[];
  collectedDocs: DocId[];
  earnedArtifacts: number[];
  score: number;
  gameCompleted: boolean;
  muted: boolean;
  voiceEnabled: boolean;
}

export interface GameHandle {
  state: {
    screen: string;
    score: number;
    lives: number;
    player: { destination: number; artifacts: number; docs: number };
    destination: number;
    artifacts: number;
    collectedDocs: number;
    activeHotspot: string | null;
    archiveOpen: boolean;
    mapOpen: boolean;
    voiceEnabled: boolean;
    triviaActive: boolean;
    lastFigureStinger?: string | null;
    confettiActive?: boolean;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  jumpToDestination?(destId: number): void;
  openFinalChallenge?(): void;
  openWorldMap?(): void;
  openTriviaBlitz?(destId: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
    pillowfort?: {
      storage?: {
        get<T = unknown>(key: string, defaultValue?: T): Promise<T | null>;
        set<T>(key: string, value: T): Promise<T>;
        delete(key: string): Promise<void>;
        onAutoSave?: (
          callback: (reason: string) => Record<string, unknown> | void,
          options?: { intervalMs?: number; key?: string }
        ) => () => void;
      };
      gamepad?: unknown;
    };
  }
}
