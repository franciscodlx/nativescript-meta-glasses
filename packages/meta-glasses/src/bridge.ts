import type { Bridge } from './native';

// Resolved only outside iOS and Android (unit tests, a web build): the bundler
// picks bridge.ios.ts / bridge.android.ts on devices.
export const createBridge = (): Bridge | null => null;

/** Meta AI's callback URLs, as they reach the app. */
export const onOpenUrl = (_listener: (url: string) => void): void => undefined;
