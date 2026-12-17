import { NativeScriptConfig } from '@nativescript/core';

export default {
  // Its own app id and URL scheme (metaglassesnsvue), so it installs next to examples/demo.
  // Remember that only one app using the toolkit can use the glasses at a time.
  id: 'dev.franciscodlx.metaglasses.nsvuedemo',
  appPath: 'src',
  appResourcesPath: 'App_Resources',
  android: {
    v8Flags: '--expose_gc',
    markingMode: 'none',
  },
} as NativeScriptConfig;
