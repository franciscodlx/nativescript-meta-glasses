import { Application } from '@nativescript/core';
import type { Bridge, BridgeCallback } from './native';

/** NSCMetaGlassesBridge from platforms/ios/src/MetaGlassesBridge.swift, as the runtime exposes it. */
interface NativeBridge {
  callArgsCallback(method: string, args: string, callback: BridgeCallback): void;
  setStatusListener(listener: ((status: string) => void) | null): void;
  setFrameListener(listener: ((frame: string) => void) | null): void;
  handleUrlCallback(url: string, callback: (handled: boolean) => void): void;
}

declare const NSCMetaGlassesBridge: { new (): NativeBridge };

const urlListeners = new Set<(url: string) => void>();
const pendingUrls: string[] = [];

// Registered when the module loads, before the app starts: a cold start through Meta AI's link
// delivers its URL during launch. NativeScript forwards scene URLs to this delegate method too.
Application.ios.addDelegateHandler(
  'applicationOpenURLOptions',
  (_app: UIApplication, url: NSURL) => {
    const value = url?.absoluteString;
    if (!value) return false;
    if (urlListeners.size === 0) pendingUrls.push(value);
    urlListeners.forEach((listener) => listener(value));
    return false;
  }
);

export function onOpenUrl(listener: (url: string) => void): void {
  urlListeners.add(listener);
  pendingUrls.splice(0).forEach(listener);
}

export function createBridge(): Bridge {
  // Created on first use, like on Android.
  let native: NativeBridge | null = null;
  const get = () => (native ??= new NSCMetaGlassesBridge());
  return {
    call: (method, args, callback) =>
      get().callArgsCallback(method, args, callback),
    setStatusListener: (listener) => get().setStatusListener(listener),
    setFrameListener: (listener) => get().setFrameListener(listener),
    handleUrl: (url) =>
      new Promise((resolve) => get().handleUrlCallback(url, resolve)),
  };
}
