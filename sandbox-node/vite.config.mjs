import { readFile, writeFile } from 'node:fs/promises';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

export default defineConfig(({ mode, command }) => {
    const abyss = mode === 'abyss';
    const layout = abyss ? './src/ui/abyss/AbyssLayout.vue' : './src/ui/index.js';
    const solar = createRequire(import.meta.url)('@iconify-json/solar/icons.json').icons;
    const icons = [
        'settings',
        'restart',
        'refresh',
        'eraser',
        'undo-left',
        'wind',
        'sun',
        'dice',
        'compass',
        'water',
        'stars',
        'close-circle',
        'gallery',
        'waterdrop',
        'pen',
        'trash-bin-trash',
    ];
    return {
        // The two layouts have different dependency graphs and may run side by side.
        cacheDir: abyss ? 'node_modules/.vite-abyss' : 'node_modules/.vite-card',
        resolve: { alias: { '@layout': fileURLToPath(new URL(layout, import.meta.url)) } },
        define: {
            // Library builds otherwise retain Reka UI's development checks and documentation URL.
            ...(command === 'build'
                ? { 'process.env.NODE_ENV': JSON.stringify('production') }
                : {}),
            __SOLAR__: JSON.stringify(
                Object.fromEntries(icons.map((name) => [name, solar[name + '-bold-duotone'].body])),
            ),
        },
        publicDir: false,
        plugins: [
            vue({
                template: { compilerOptions: { isCustomElement: (tag) => tag === 'character' } },
            }),
            {
                name: 'echois-frame-html',
                apply: 'build',
                async writeBundle(options, bundle) {
                    const entry = Object.values(bundle).find(
                        (file) => file.type === 'chunk' && file.isEntry,
                    );
                    const styles = Object.values(bundle).filter((file) =>
                        file.fileName.endsWith('.css'),
                    );
                    const links = styles
                        .map((file) => `<link rel="stylesheet" href="./${file.fileName}">`)
                        .join('\n');
                    const template = await readFile(
                        new URL('./index.html', import.meta.url),
                        'utf8',
                    );
                    const marker = '<script type="module" src="/src/main.ts"></script>';
                    if (!template.includes(marker)) this.error('index.html 缺少 src/main.ts 入口');
                    const source = template
                        .replace('1152x648', abyss ? '1600x900' : '1152x648')
                        .replace('</head>', () => links + '</head>')
                        .replace(marker, () => `<script src="./${entry.fileName}"></script>`);
                    await writeFile(options.dir + '/index.html', source);
                },
            },
        ],
        build: {
            outDir: abyss ? 'abyss/build' : 'build',
            lib: {
                entry: 'src/main.ts',
                name: 'EchoisFrame',
                formats: ['iife'],
                fileName: () => 'app.js',
            },
            rolldownOptions: { external: ['vue'], output: { globals: { vue: 'Vue' } } },
        },
    };
});
