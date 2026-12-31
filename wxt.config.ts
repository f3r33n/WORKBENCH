import { defineConfig } from 'wxt';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  vite: () => ({
    plugins: [tailwindcss()],
  }),
  manifest: {
    name: 'WORKBENCH',
    short_name: 'WORKBENCH',
    description:
      'Privacy-focused productivity tools for CSV, JSON, text, developer utilities, converters, and calculators.',
    version: '0.1.0',
    permissions: ['sidePanel', 'storage'],
    action: {
      default_title: 'Open WORKBENCH Sidebar',
    },
    icons: {
      16: 'icon/16.png',
      32: 'icon/32.png',
      48: 'icon/48.png',
      128: 'icon/128.png',
    },
  },
});
