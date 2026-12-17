import { createBridge, onOpenUrl } from './bridge';
import { createMetaGlasses, type LinkingLike } from './glasses';
import { fromBridge } from './native';

// iOS: Meta AI returns through the app's URL scheme; the API forwards it to the SDK.
const linking: LinkingLike = {
  getInitialURL: async () => null,
  addEventListener: (_type, handler) => {
    onOpenUrl((url) => handler({ url }));
    return { remove: () => undefined };
  },
};

const bridge = createBridge();

/** The Ray-Ban Meta glasses, through the Meta Wearables Device Access Toolkit. */
export const MetaGlasses = createMetaGlasses(
  bridge === null ? null : fromBridge(bridge),
  linking
);

export {
  createMetaGlasses,
  type MetaGlasses as MetaGlassesApi,
} from './glasses';
export { fromBridge, type Bridge } from './native';
export { MetaGlassesError, type MetaGlassesErrorCode } from './errors';
export type * from './types';
