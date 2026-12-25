import { margin, refract, slices } from './refraction.ts';
import { useTemplateRef, computed, watch, onMounted, onBeforeUnmount, type Ref } from 'vue';
import { fishConfig, orbit, bottomTrack } from '../config.ts';
import { fishShape, position, bottomPoint, observationPoint } from './geometry.ts';
import { beamTexture, paintSea, lightWater, paintDust, swim } from './ocean.ts';
import type { Card } from '../../../types/models.ts';
import type { PanelView } from '../../../composables/panel.ts';
import { frameMonitor, paintMotion, type Quality } from './waterMotion.ts';
import { useLight } from './useLight.ts';
export function useOcean(
    props: {
        extension: number;
        quality: Quality;
        height: number;
        speed: number;
        light: number;
        dreaming: boolean;
    },
    card: Ref<Card | null>,
    sourceX: Ref<number>,
    hover: Ref<string | null>,
    observing: Ref<boolean>,
    { host, progress }: PanelView,
    onSlow: () => void,
) {
    const sea = useTemplateRef<HTMLCanvasElement>('sea'),
        motion = useTemplateRef<HTMLCanvasElement>('motion'),
        rays = useTemplateRef<HTMLCanvasElement>('rays'),
        foreground = useTemplateRef<HTMLCanvasElement>('foreground');
    const { available, tilt, toggle, failed, step, shadow } = useLight(rays, sourceX);
    const fish = computed(() =>
        (card.value?.moods ?? [])
            .filter((m) => m.region === 'pool')
            .map((m) => ({ ...m, ...fishShape(m.text || m.alias) })),
    );
    const restingCount = computed(() => fish.value.filter((m) => m.state === 2).length);
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let frame: number,
        off: (() => void) | undefined,
        time = 0,
        phase = 0.009,
        floorTime = 0,
        last = 0,
        lastFrame = 0,
        nextFrame = 0,
        nextMotion = 0,
        active = false,
        pendingPaint = true;
    const original = document.createElement('canvas');
    const texture = beamTexture();
    const beams = document.createElement('canvas');
    beams.width = 1600 + margin * 2;
    let bands = slices(0);
    let refractionTime = 0;
    const portraitBands = slices(375);
    const strips = new Map<number, SVGRectElement>();
    const monitor = frameMonitor();
    watch(
        () => props.quality,
        () => {
            monitor(0);
            nextMotion = 0;
        },
    );
    const nodes = new Map<string, HTMLElement>(),
        locations = new Map<string, { x: number; y: number }>();
    function tick(now: number) {
        frame = requestAnimationFrame(tick);
        const quality = props.quality;
        if (quality !== 'still' && monitor(lastFrame ? now - lastFrame : 0)) onSlow();
        lastFrame = now;
        // 同一条 rAF 循环分配绘制频率，不在慢帧之后补画过期帧。
        if (now >= nextMotion) {
            const canvas = motion.value!;
            paintMotion(
                canvas.getContext('2d')!,
                time,
                quality,
                Number(progress.value.dreamDepth) || 0,
                props.light,
            );
            const ctx = sea.value!.getContext('2d')!;
            if (quality === 'still') {
                ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
                ctx.drawImage(original, -margin, 0);
            } else {
                refractionTime = time;
                refract(ctx, original, bands, refractionTime, quality === 'fine');
                if (quality === 'fine') {
                    for (const band of portraitBands) {
                        const red = Math.round(128 - band.offset(time) * 6);
                        strips.get(band.y)?.setAttribute('fill', 'rgb(' + red + ',128,0)');
                    }
                }
            }
            nextMotion =
                quality === 'still' ? Infinity : now + 1000 / (quality === 'fine' ? 20 : 15) - 1;
        }
        if (now < nextFrame) return;
        nextFrame = now + 1000 / 30 - 1;
        const dt = last ? Math.max(0, Math.min(0.05, (now - last) / 1000)) : 0;
        last = now;
        time += dt;
        if (!hover.value && !observing.value) {
            phase += (dt * props.speed) / orbit.period;
            floorTime += dt * props.speed;
        }

        const extra = props.height - 900;
        let floor = 0;
        fish.value.forEach((m, i) => {
            const node = nodes.get(m.alias);
            if (!node) return;
            const sinking = m.state === 2;
            const index = sinking ? floor++ : i - floor;
            const point = observing.value
                ? observationPoint(
                      index,
                      sinking ? restingCount.value : fish.value.length - restingCount.value,
                      sinking,
                  )
                : sinking
                  ? bottomPoint(
                        0.13 + floorTime / bottomTrack.period + index / restingCount.value,
                        floorTime,
                        m.speed,
                    )
                  : position(phase + i / fish.value.length, fish.value.length);
            const previous = locations.get(m.alias) ?? point;
            const ease = reducedMotion.matches ? 1 : 1 - Math.exp(-dt * (observing.value ? 6 : 3));
            const x = previous.x + (point.x - previous.x) * ease,
                y = previous.y + (point.y - previous.y) * ease;
            locations.set(m.alias, { x, y });
            const bob =
                sinking || observing.value || reducedMotion.matches
                    ? 0
                    : Math.sin(time * m.speed * 0.56 + i) * fishConfig.bob;
            node.style.transform =
                'translate(' +
                (x - 73) +
                'px,' +
                (y - 40 + bob + (sinking ? extra : extra / 2)) +
                'px) scale(' +
                m.size +
                ')';
            node.style.setProperty('--dir', String(point.direction));
            node.classList.toggle(
                'near',
                observing.value || ('front' in point && Boolean(point.front)),
            );
        });
        const ctx = rays.value!.getContext('2d')!;
        const angle = props.dreaming ? 0 : step(dt);
        const lightTime = quality === 'still' ? 0 : time;
        // 光束跟随指针刷新，横向位移沿用最近一次海水绘制的时间。
        const ripple = quality !== 'still' && props.light > 0 && ctx.canvas.height === original.height;
        if (ripple && beams.height !== original.height) beams.height = original.height;
        lightWater(
            ripple ? beams.getContext('2d')! : ctx,
            texture,
            sourceX.value,
            angle,
            lightTime,
            props.light,
            ripple ? margin : 0,
            props.dreaming ? undefined : shadow,
        );
        if (ripple) refract(ctx, beams, bands, refractionTime, quality === 'fine');
        paintDust(ctx, lightTime, Number(progress.value.dreamPointer) || 0, quality);
        if (!props.dreaming)
            swim(
                ctx,
                foreground.value!.getContext('2d')!,
                phase,
                observing.value ? 0 : fish.value.length,
                time,
            );
    }
    function repaint() {
        pendingPaint = !active;
        if (!active || !sea.value) return;
        const width = 1600 + props.extension;
        if (sea.value.width !== width) sea.value.width = width;
        if (sea.value.height !== props.height) sea.value.height = props.height;
        original.width = sea.value.width + margin * 2;
        original.height = sea.value.height;
        bands = slices(original.height);
        nextMotion = 0;
        paintSea(original, Number(progress.value.dreamDepth) || 0, margin);
    }
    watch(() => progress.value.dreamDepth, repaint);
    // Keep the existing wash visible during resize, then regenerate the grain once.
    watch([() => props.height, () => props.extension], (_, __, onCleanup) => {
        const timer = setTimeout(repaint, 120);
        onCleanup(() => clearTimeout(timer));
    });
    watch(
        () => card.value?.name,
        () => {
            hover.value = null;
            locations.clear();
        },
    );
    onMounted(() => {
        function visible(show: boolean) {
            active = show;
            cancelAnimationFrame(frame);
            if (show) {
                if (pendingPaint) repaint();
                last = lastFrame = nextFrame = nextMotion = 0;
                frame = requestAnimationFrame(tick);
            }
        }
        off = host.onVisible(visible);
        visible(host.visible !== false);
    });
    onBeforeUnmount(() => {
        cancelAnimationFrame(frame);
        off?.();
    });
    return { portraitBands, strips, fish, nodes, available, tilt, toggle, failed };
}
