import { GoogleAuthProvider } from 'firebase/auth';

import { googleIosClientId, googleWebClientId } from './config';
import { AccountFailure } from './errors';

let googleModule: Promise<typeof import('react-native-nitro-google-signin')> | undefined;

function googleSignIn() {
  googleModule ??= import('react-native-nitro-google-signin').then((google) => {
    google.GoogleOneTapSignIn.configure({ webClientId: googleWebClientId!, iosClientId: googleIosClientId });
    return google;
  });
  return googleModule;
}

export async function getGoogleCredential() {
  const { GoogleOneTapSignIn, isSuccessResponse, statusCodes } = await googleSignIn();
  try {
    await GoogleOneTapSignIn.checkPlayServices();
    const result = await GoogleOneTapSignIn.presentExplicitSignIn();
    if (result.type === 'cancelled') return null;
    if (!isSuccessResponse(result) || !result.data.idToken) throw new AccountFailure('generic');
    return GoogleAuthProvider.credential(result.data.idToken);
  } catch (error) {
    if ((error as { code?: string } | null)?.code === statusCodes.SIGN_IN_CANCELLED) return null;
    throw error;
  }
}

export async function clearGoogleSession() {
  const { GoogleOneTapSignIn } = await googleSignIn();
  await GoogleOneTapSignIn.signOut();
}
