import type { Ref } from 'vue';
import { lightConfig } from '../config.ts';
import { ref, onMounted, onBeforeUnmount } from 'vue';

export function lightAngle(x: number, origin: number, width: number, limit = lightConfig.maxTilt) {
    const extent = x < origin ? origin : width - origin;
    const ratio = Math.max(-1, Math.min(1, (x - origin) / Math.max(1, extent)));
    return (-ratio * limit * Math.PI) / 180;
}

export function useLight(canvas: Ref<HTMLCanvasElement | null>, origin: Ref<number>) {
    const orientation = window.DeviceOrientationEvent as typeof DeviceOrientationEvent & {
        requestPermission?: () => Promise<string>;
    };
    type Policy = { allowsFeature: (key: string) => boolean };
    const doc = document as Document & { permissionsPolicy?: Policy; featurePolicy?: Policy };
    const policy = doc.permissionsPolicy ?? doc.featurePolicy;
    const available =
        !!orientation &&
        matchMedia('(any-pointer: coarse)').matches &&
        ['accelerometer', 'gyroscope'].every((key) => policy?.allowsFeature(key) ?? true);
    const tilt = ref(false),
        failed = ref(false);
    let target = 0,
        angle = 0,
        baseline: number | undefined,
        timer: number | undefined,
        disposed = false;
    const shadow = { x: 0, y: 0, strength: 0 };
    let inside = false;
    function leave() {
        inside = false;
        if (!tilt.value) target = 0;
    }
    function point(e: PointerEvent) {
        if (tilt.value || !canvas.value) return;
        const rect = canvas.value.getBoundingClientRect();
        if (!rect.width || !rect.height) return leave();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;
        if (x < 0 || x > 1 || y < 0 || y > 1) return leave();
        shadow.x = x * canvas.value.width;
        shadow.y = y * canvas.value.height;
        inside = e.pointerType !== 'touch';
        target = lightAngle(shadow.x, origin.value, canvas.value.width);
    }
    function lean(e: DeviceOrientationEvent) {
        const angle = ((screen.orientation?.angle ?? window.orientation ?? 0) * Math.PI) / 180;
        if (e.beta == null || e.gamma == null) return;
        clearTimeout(timer);
        const roll = e.gamma * Math.cos(angle) + e.beta * Math.sin(angle);
        baseline ??= roll;
        target = lightAngle(0.5 + (roll - baseline) / 55, 0.5, 1, lightConfig.sensorTilt);
    }
    function stop() {
        clearTimeout(timer);
        window.removeEventListener('deviceorientation', lean);
        tilt.value = false;
        leave();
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
            leave();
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
        document.documentElement.addEventListener('pointerleave', leave);
        window.addEventListener('pointercancel', leave);
        window.addEventListener('blur', leave);
    });
    onBeforeUnmount(() => {
        disposed = true;
        stop();
        window.removeEventListener('pointermove', point);
        window.removeEventListener('pointerdown', point);
        document.documentElement.removeEventListener('pointerleave', leave);
        window.removeEventListener('pointercancel', leave);
        window.removeEventListener('blur', leave);
    });
    return {
        available,
        tilt,
        toggle,
        failed,
        shadow,
        step(dt: number) {
            shadow.strength += (Number(inside) - shadow.strength) * (1 - Math.exp(-dt * 12));
            angle += (target - angle) * (1 - Math.exp(-dt * lightConfig.response));
            return angle;
        },
    };
}
