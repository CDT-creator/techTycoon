import type { CapacitorConfig } from '@capacitor/cli';

/** How the game becomes an Android app. Everything that is done by hand is in `android/app/src/main/java`. */
const config: CapacitorConfig = {
  appId: 'com.cdtstudios.techdynasty',
  appName: 'Tech Dynasty',
  webDir: 'dist-app',
  // Behind the game while it is being drawn for the first time.
  backgroundColor: '#1b211f',
  // `:has`, container sizes and `color-mix`. An older WebView is sent to a page that says how to renew it.
  android: { minWebViewVersion: 111 },
  server: { errorPath: 'old-webview.html' },
  plugins: {
    SystemBars: { hidden: true, style: 'DARK', initialViewportFitValueHint: 'cover' },
  },
};

export default config;
