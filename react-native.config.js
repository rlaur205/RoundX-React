module.exports = {
  dependencies: {
    'react-native-nitro-google-signin': {
      platforms: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim() ? {} : { ios: null },
    },
  },
};
