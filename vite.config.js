import { defineConfig } from 'vite';

export default defineConfig({
    publicDir: false,

    build: {
        outDir: 'public/dist',
        emptyOutDir: true,

        lib: {
            entry: 'client/main.js',
            formats: ['es'],
            fileName: () => 'main.js',
            cssFileName: 'main'
        }
    }
});
