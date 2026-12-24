import type { CapacitorConfig } from '@capacitor/cli';

const serverUrl =
  process.env.CAPACITOR_SERVER_URL?.trim() || 'https://udyogamitra.vercel.app';

const config: CapacitorConfig = {
  appId: 'com.udyogamitra.app',
  appName: 'UdyogaMitra',
  webDir: 'capacitor-assets-web',
  backgroundColor: '#FAF7F0',
  zoomEnabled: false,
  server: {
    url: serverUrl,
    cleartext: false,
    androidScheme: 'https',
    iosScheme: 'capacitor',
    errorPath: 'offline.html',
    allowNavigation: ['udyogamitra.vercel.app', '*.supabase.co'],
  },
  android: {
    backgroundColor: '#FAF7F0',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  ios: {
    backgroundColor: '#FAF7F0',
    contentInset: 'automatic',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1600,
      launchAutoHide: true,
      backgroundColor: '#0D4946',
      androidSplashResourceName: 'splash',
      showSpinner: false,
    },
    StatusBar: {
      overlaysWebView: false,
      backgroundColor: '#0D4946',
      style: 'DARK',
    },
  },
};

export default config;
