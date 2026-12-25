import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.repform.reps',
  appName: 'REPFORM Reps',
  webDir: 'dist',
  backgroundColor: '#080909',
  android: { allowMixedContent: false },
  plugins: {
    SplashScreen: { launchShowDuration: 600, backgroundColor: '#080909', showSpinner: false, androidScaleType: 'CENTER_CROP' },
  },
};
export default config;
