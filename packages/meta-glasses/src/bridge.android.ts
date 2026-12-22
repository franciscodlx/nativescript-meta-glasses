import { Application } from '@nativescript/core';
import type { Bridge } from './native';

// dev.franciscodlx.nsmetaglasses.MetaGlassesBridge from platforms/android/java (Kotlin).
declare const dev: {
  franciscodlx: {
    nsmetaglasses: {
      MetaGlassesBridge: {
        new (activity: android.app.Activity | null): {
          call(method: string, args: string, callback: object): void;
          setStatusListener(listener: object | null): void;
          setFrameListener(listener: object | null): void;
        };
        Callback: new (impl: {
          done(result: string | null, code: string | null, message: string | null): void;
        }) => object;
        Listener: new (impl: { onStatus(status: string): void }) => object;
        FrameListener: new (impl: { onFrame(frame: string): void }) => object;
      };
    };
  };
};

/** On Android the SDK reads Meta AI's callback itself: nothing to forward. */
export const onOpenUrl = (_listener: (url: string) => void): void => undefined;

export function createBridge(): Bridge {
  const { MetaGlassesBridge } = dev.franciscodlx.nsmetaglasses;
  // Created on first use: the module may load before the first activity exists.
  let native: InstanceType<typeof MetaGlassesBridge> | null = null;
  const get = () =>
    (native ??= new MetaGlassesBridge(
      Application.android.foregroundActivity ??
        Application.android.startActivity ??
        null
    ));
  return {
    call: (method, args, callback) =>
      get().call(
        method,
        args,
        new MetaGlassesBridge.Callback({
          done: (result, code, message) => callback(result, code, message),
        })
      ),
    setStatusListener: (listener) =>
      get().setStatusListener(
        listener
          ? new MetaGlassesBridge.Listener({ onStatus: (s) => listener(s) })
          : null
      ),
    setFrameListener: (listener) =>
      get().setFrameListener(
        listener
          ? new MetaGlassesBridge.FrameListener({ onFrame: (f) => listener(f) })
          : null
      ),
    handleUrl: async () => false,
  };
}
