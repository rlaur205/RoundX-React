const { withAppDelegate } = require('expo/config-plugins');

module.exports = (config) => withAppDelegate(config, (mod) => {
  const callback = 'GIDSignIn.sharedInstance.handle(url)';
  const source = mod.modResults.contents;
  if (source.includes(callback)) return mod;

  const appDelegate = /^(class AppDelegate[^\n]*\{)$/m;
  if (mod.modResults.language !== 'swift' || !appDelegate.test(source)) {
    throw new Error('Unable to install the Google Sign-In callback in the Expo AppDelegate.');
  }
  // Expo SDK 58 forwards incoming scene URLs to the AppDelegate override.
  mod.modResults.contents = `import GoogleSignIn\n${source}`.replace(appDelegate, `$1
  public override func application(
    _ application: UIApplication,
    open url: URL,
    options: [UIApplication.OpenURLOptionsKey: Any] = [:]
  ) -> Bool {
    if ${callback} { return true }
    return super.application(application, open: url, options: options)
  }
`);
  return mod;
});
