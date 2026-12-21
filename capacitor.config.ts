import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.zhuanpanwar.app',
  appName: '转盘战争',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#0b121c',
    allowMixedContent: false,
  },
};

export default config;
