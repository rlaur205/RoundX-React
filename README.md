# RoundX

Multiplatform MMA & UFC live scores, event cards, fight statistics, rankings, and fighter profiles built with React Native + Expo.

## Get started

1. Install dependencies

   ```bash
   pnpm install
   ```

2. Start the app

   ```bash
   pnpm start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **src/app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## MMA data

Set `EXPO_PUBLIC_ROUNDX_API_URL` to the HTTPS origin of the RoundX Worker. The checked-in `.env` points to production. To override it for local development, set the value in `.env.local` and restart Expo. The mobile app uses the public API and carries no provider credentials. [Worker contract](backend/README.md)

For mock data during development, set `EXPO_PUBLIC_ROUNDX_MOCK_DATA=1` in `.env.local`. Release builds use the HTTP provider. Cached copies are marked when refresh fails. Live labels and clock samples appear only while a feed snapshot is current. The app refreshes the live feed from the visible screen while active and inside the event window.

```sh
pnpm test
pnpm exec tsc --noEmit
pnpm run lint
pnpm exec expo export --platform android --platform ios
```

The export generates the production Hermes bundles for both targets. Signed native builds use the linked EAS project and platform identifiers. [Expo Build setup](https://docs.expo.dev/build/setup/)

## User accounts

The mobile app supports guest use and native Google Sign-In. Configure the Firebase project, OAuth clients and local account Worker using the [RoundX account setup guide](docs/authentication.md).

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
