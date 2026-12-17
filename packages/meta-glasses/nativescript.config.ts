// Read by the NativeScript CLI from the plugin's folder: the Swift package of Meta Wearables DAT
// is added to the app's Xcode project, so the Swift sources in platforms/ios/src can import it.
export default {
  ios: {
    SPMPackages: [
      {
        name: 'meta-wearables-dat-ios',
        repositoryURL: 'https://github.com/meta/meta-wearables-dat-ios.git',
        version: '1.1.0',
        libs: ['MWDATCore', 'MWDATCamera', 'MWDATMockDevice'],
      },
    ],
  },
};
