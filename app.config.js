const { dark } = require('./src/theme/screen-backgrounds.json');

const iosGoogleClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim();
const iosGooglePlugins = iosGoogleClientId ? [
  ['react-native-nitro-google-signin', { iosUrlScheme: iosGoogleClientId.split('.').reverse().join('.') }],
  './plugins/withGoogleSignInCallback',
] : [];

module.exports = ({ config }) => ({
  ...config,
  ios: {
    ...config.ios,
    bundleIdentifier: process.env.ROUNDX_IOS_BUNDLE_IDENTIFIER ?? config.ios?.bundleIdentifier ?? 'com.roundx.mmalive',
  },
  android: {
    ...config.android,
    ...(process.env.ROUNDX_ANDROID_PACKAGE && { package: process.env.ROUNDX_ANDROID_PACKAGE }),
    ...(process.env.ROUNDX_GOOGLE_SERVICES_FILE && { googleServicesFile: process.env.ROUNDX_GOOGLE_SERVICES_FILE }),
  },
  plugins: [
    ...config.plugins,
    ['expo-secure-store', { faceIDPermission: false }],
    ...iosGooglePlugins,
    './modules/roundx-live-activities/withLiveActivities',
  ].map((plugin) => {
    if (!Array.isArray(plugin) || plugin[0] !== 'expo-splash-screen') return plugin;
    const [name, options] = plugin;
    return [name, { ...options, dark: { image: options.image, backgroundColor: dark } }];
  }),
});
