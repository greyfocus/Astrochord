// TypeScript 6.0's DOM library lacks the Audio Session API (Safari 17 and later).
export {};

declare global {
  interface AudioSession {
    type: string;
  }

  interface Navigator {
    readonly audioSession?: AudioSession;
  }
}
