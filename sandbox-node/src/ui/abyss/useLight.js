import { 光照 } from './scene.config.js';
import { ref, onMounted, onBeforeUnmount } from 'vue';

export function useLight(canvas) {
    const orientation = window.DeviceOrientationEvent;
    const policy = document.permissionsPolicy ?? document.featurePolicy;
    const available =
        !!orientation &&
        matchMedia('(any-pointer: coarse)').matches &&
        ['accelerometer', 'gyroscope'].every((key) => policy?.allowsFeature(key) ?? true);
    const tilt = ref(false),
        failed = ref(false);
    let target = 710,
        x = 710,
        baseline,
        timer,
        disposed = false;
    const aim = (ratio) => {
        target = 710 + (Math.max(0, Math.min(1, ratio)) * 2 - 1) * 光照.横移范围;
    };
    function point(e) {
        if (tilt.value || !canvas.value) return;
        const rect = canvas.value.getBoundingClientRect();
        aim((e.clientX - rect.left) / rect.width);
    }
    function lean(e) {
        const angle = ((screen.orientation?.angle ?? window.orientation ?? 0) * Math.PI) / 180;
        if (e.beta == null || e.gamma == null) return;
        clearTimeout(timer);
        const roll = e.gamma * Math.cos(angle) + e.beta * Math.sin(angle);
        baseline ??= roll;
        aim(0.5 + (roll - baseline) / 55);
    }
    function stop() {
        clearTimeout(timer);
        window.removeEventListener('deviceorientation', lean);
        tilt.value = false;
        baseline = undefined;
    }
    async function toggle() {
        if (tilt.value) return stop();
        try {
            if (
                orientation.requestPermission &&
                (await orientation.requestPermission()) !== 'granted'
            ) {
                failed.value = true;
                return;
            }
            if (disposed) return;
            tilt.value = true;
            window.addEventListener('deviceorientation', lean);
            timer = setTimeout(() => {
                stop();
                failed.value = true;
            }, 2500);
        } catch {
            stop();
            failed.value = true;
        }
    }
    onMounted(() => {
        window.addEventListener('pointermove', point);
        window.addEventListener('pointerdown', point);
    });
    onBeforeUnmount(() => {
        disposed = true;
        stop();
        window.removeEventListener('pointermove', point);
        window.removeEventListener('pointerdown', point);
    });
    return {
        available,
        tilt,
        toggle,
        failed,
        step(dt) {
            x += (target - x) * (1 - Math.exp(-dt * 光照.跟随速度));
            return x;
        },
    };
}
