import { defineConfig } from '@apps-in-toss/web-framework';

export default defineConfig({
  brand: {
    appName: 'mart-sale',
    displayName: '동네 마트 타임세일',
  },
  navigationBar: {
    withBackButton: true,
    withHomeButton: true,
  },
});
