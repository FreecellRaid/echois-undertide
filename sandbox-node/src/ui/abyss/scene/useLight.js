import { lightConfig } from '../config.ts';
import { ref, onMounted, onBeforeUnmount } from 'vue';

export function lightAngle(x, origin, width) {
    const extent = x < origin ? origin : width - origin;
    const ratio = Math.max(-1, Math.min(1, (x - origin) / Math.max(1, extent)));
    return (-ratio * lightConfig.maxTilt * Math.PI) / 180;
}

export function useLight(canvas, origin) {
    const orientation = window.DeviceOrientationEvent;
    const policy = document.permissionsPolicy ?? document.featurePolicy;
    const available =
        !!orientation &&
        matchMedia('(any-pointer: coarse)').matches &&
        ['accelerometer', 'gyroscope'].every((key) => policy?.allowsFeature(key) ?? true);
    const tilt = ref(false),
        failed = ref(false);
    let target = 0,
        angle = 0,
        baseline,
        timer,
        disposed = false;
    function point(e) {
        if (tilt.value || !canvas.value) return;
        const rect = canvas.value.getBoundingClientRect();
        target = lightAngle(
            ((e.clientX - rect.left) * canvas.value.width) / rect.width,
            origin.value,
            canvas.value.width,
        );
    }
    function lean(e) {
        const angle = ((screen.orientation?.angle ?? window.orientation ?? 0) * Math.PI) / 180;
        if (e.beta == null || e.gamma == null) return;
        clearTimeout(timer);
        const roll = e.gamma * Math.cos(angle) + e.beta * Math.sin(angle);
        baseline ??= roll;
        target = lightAngle(0.5 + (roll - baseline) / 55, 0.5, 1);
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
            angle += (target - angle) * (1 - Math.exp(-dt * lightConfig.response));
            return angle;
        },
    };
}
