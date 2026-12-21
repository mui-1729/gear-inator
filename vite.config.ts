import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'lucide-react'],
          'vendor-supabase': ['@supabase/supabase-js'],
          'gear-data-guitars': [
            './src/data/guitars.ts',
            './src/data/guitarsExtra.ts',
            './src/data/guitarsExpansion.ts',
            './src/data/guitarsBoutiqueJp.ts',
          ],
          'gear-data-effectors': [
            './src/data/effectors.ts',
            './src/data/effectorsExtra.ts',
            './src/data/effectorsJapan.ts',
            './src/data/effectorsExpansion.ts',
            './src/data/effectorsBoutiqueJp.ts',
          ],
        },
      },
    },
  },
});
