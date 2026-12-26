import { imageAssets } from '../scripts/assets.mjs';
import { readFile, writeFile } from 'node:fs/promises';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

export default defineConfig(({ mode, command }) => {
    const dream = mode === 'dream';
    const abyss = mode === 'abyss';
    // 开发预览和 CLI 打包共用尺寸策略。简版按节点实际宽度触发媒体查询。
    const withDesignSize = (html) =>
        abyss
            ? html.replace('<head>', '<head>\n    <meta name="ei-design-size" content="1600x900">')
            : html;
    const layout = dream
        ? './src/ui/dream/Desktop.vue'
        : abyss
          ? './src/ui/abyss/AbyssLayout.vue'
          : './src/ui/card/CardLayout.vue';
    const solar = createRequire(import.meta.url)('@iconify-json/solar/icons.json').icons;
    const icons = [
        'settings',
        'refresh',
        'undo-left',
        'wind',
        'sun',
        'dice',
        'compass',
        'water',
        'stars',
        'close-circle',
    ];
    const bodies = Object.fromEntries(
        icons.map((name) => [name, solar[name + '-bold-duotone'].body]),
    );
    if (dream) {
        const pixels = createRequire(import.meta.url)(
            '@iconify-json/pixelarticons/icons.json',
        ).icons;
        const mapping = {
            settings: 'settings-cog',
            'undo-left': 'undo',
            water: 'drop',
            stars: 'star',
            'close-circle': 'close',
            monitor: 'monitor',
            terminal: 'terminal',
            folder: 'folder',
            book: 'book',
            moon: 'moon-stars',
            clock: 'clock',
            portrait: 'user',
        };
        for (const key of new Set([...icons, ...Object.keys(mapping)]))
            bodies[key] = pixels[mapping[key] ?? key].body;
    }
    return {
        // The layouts have different dependency graphs and may run side by side.
        cacheDir: dream
            ? 'node_modules/.vite-dream'
            : abyss
              ? 'node_modules/.vite-abyss'
              : 'node_modules/.vite-card',
        resolve: { alias: { '@layout': fileURLToPath(new URL(layout, import.meta.url)) } },
        define: {
            ...(command === 'build'
                ? { 'process.env.NODE_ENV': JSON.stringify('production') }
                : {}),
            __SOLAR__: JSON.stringify(bodies),
        },
        publicDir: false,
        plugins: [
            imageAssets(),
            vue({
                template: { compilerOptions: { isCustomElement: (tag) => tag === 'character' } },
            }),
            {
                name: 'echois-frame-html',
                transformIndexHtml: withDesignSize,
                async writeBundle(options, bundle) {
                    const entry = Object.values(bundle).find(
                        (file) => file.type === 'chunk' && file.isEntry,
                    );
                    const styles = Object.values(bundle).filter((file) =>
                        file.fileName.endsWith('.css'),
                    );
                    // CLI 会重新打包外链样式并展开空白，直接内联 Vite 已压缩的 CSS。
                    const inlineStyles = styles
                        .map((file) => {
                            const css = Buffer.from(file.source).toString('utf8');
                            return `<style>${css.replace(/<\/style/gi, '<\\/style')}</style>`;
                        })
                        .join('\n');
                    const template = await readFile(
                        new URL('./index.html', import.meta.url),
                        'utf8',
                    );
                    const marker = '<script type="module" src="/src/main.ts"></script>';
                    if (!template.includes(marker)) this.error('index.html 缺少 src/main.ts 入口');
                    const source = withDesignSize(template)
                        .replace('</head>', () => inlineStyles + '</head>')
                        .replace(marker, () => `<script src="./${entry.fileName}"></script>`);
                    await writeFile(options.dir + '/index.html', source);
                },
            },
        ],
        build: {
            cssMinify: true,
            outDir: dream
                ? '../dist/.build/dream'
                : abyss
                  ? '../dist/.build/abyss'
                  : '../dist/.build/card',
            emptyOutDir: false,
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
