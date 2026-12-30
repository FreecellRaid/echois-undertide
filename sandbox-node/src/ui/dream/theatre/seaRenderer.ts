import seaFragment from "./sea.frag?raw";
import { origins, slope, wave } from "./school.ts";
import { sceneLabels, sceneFont } from "./sceneLabels.ts";

const vertex = `#version 300 es
out vec2 uv;
void main(){
    uv=vec2(gl_VertexID&1,gl_VertexID>>1);
    gl_Position=vec4(uv*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}`;

const spriteVertex = `#version 300 es
uniform vec4 pose[24];
uniform vec2 size, extent, grid;
uniform float drop;
out vec2 uv;
void main(){
    int i=gl_InstanceID;
    vec4 p=pose[i];
    vec2 local=vec2(gl_VertexID&1,gl_VertexID>>1);
    vec2 xy=p.xy+mat2(p.z,p.w,-p.w,p.z)*((local-.5)*extent);
    xy.y+=drop;
    gl_Position=vec4(xy/size*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
    uv=(local+vec2(mod(float(i),grid.x),floor(float(i)/grid.x)))/grid;
}`;
const spriteFragment = `#version 300 es
precision highp float;
uniform sampler2D sheet;
uniform float drop;
in vec2 uv;
out vec4 color;
void main(){
    vec4 c=texture(sheet,uv);
    color=drop>0.?vec4(0.,0.,0.,c.a/3.):c;
}`;

export function seaRenderer(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false });
    if (!gl) throw Error("WebGL 2 不可用");
    const g = gl;
    function program(v: string, f: string) {
        const p = g.createProgram()!;
        for (const [type, source] of [
            [g.VERTEX_SHADER, v],
            [g.FRAGMENT_SHADER, f],
        ] as const) {
            const sh = g.createShader(type)!;
            g.shaderSource(sh, source);
            g.compileShader(sh);
            if (!g.getShaderParameter(sh, g.COMPILE_STATUS))
                throw Error(g.getShaderInfoLog(sh) ?? "编译失败");
            g.attachShader(p, sh);
            g.deleteShader(sh);
        }
        g.linkProgram(p);
        if (!g.getProgramParameter(p, g.LINK_STATUS))
            throw Error(g.getProgramInfoLog(p) ?? "链接失败");
        return p;
    }
    const sea = program(vertex, seaFragment),
        sprites = program(spriteVertex, spriteFragment);
    // 0、1 轮换保存底图，2 为海水蒙版，3 为噪声，4 为鱼群，5 为文字。
    const textures = Array.from({ length: 6 }, (_, i) => {
        const tex = g.createTexture()!;
        g.activeTexture(g.TEXTURE0 + i);
        g.bindTexture(g.TEXTURE_2D, tex);
        for (const key of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T])
            g.texParameteri(g.TEXTURE_2D, key, i === 3 ? g.REPEAT : g.CLAMP_TO_EDGE);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
        return tex;
    });
    g.activeTexture(g.TEXTURE3);
    g.texImage2D(
        g.TEXTURE_2D,
        0,
        g.RGBA,
        256,
        256,
        0,
        g.RGBA,
        g.UNSIGNED_BYTE,
        Uint8Array.from({ length: 256 * 256 * 4 }, () => Math.random() * 256),
    );
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1);
    const locations = new Map<string, WebGLUniformLocation | null>();
    function uniform(p: WebGLProgram, name: string) {
        const key = (p === sea ? "sea" : "sprite") + name;
        if (!locations.has(key)) locations.set(key, g.getUniformLocation(p, name));
        return locations.get(key)!;
    }
    const u = (name: string) => uniform(sea, name),
        s = (name: string) => uniform(sprites, name);
    const aspect = [1, 1];
    let current = 0,
        start = -Infinity,
        labelTime = -Infinity;
    const atlas = document.createElement("canvas");
    atlas.width = 768;
    atlas.height = 512;
    const ctx = atlas.getContext("2d")!;
    const labelFont = sceneFont(document.fonts);
    let previousText = "";
    const poses = new Float32Array(origins.length * 4);
    const labels = new Float32Array(16);
    const corners = [
        [0.023, 0.05],
        [0.23, 0.76],
        [0.67, 0.07],
        [0.653, 0.85],
    ];
    function upload(slot: number, img: HTMLCanvasElement | HTMLImageElement) {
        g.activeTexture(g.TEXTURE0 + slot);
        g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, img);
        const error = g.getError();
        if (error) throw Error("纹理上传失败 " + error);
    }
    let loaded = false;
    function picture(img: HTMLImageElement, reduce: boolean) {
        const slot = 1 - current;
        upload(slot, img);
        aspect[slot] = img.naturalWidth / img.naturalHeight;
        start = loaded && !reduce ? performance.now() : -Infinity;
        if (!loaded) {
            upload(current, img);
            aspect[current] = aspect[slot];
        }
        loaded = true;
        current = slot;
    }
    function draw(now: number, name: string, x: number, y: number) {
        const { width: w, height: h } = canvas;
        if (!loaded || !w || !h) return;
        const t = now / 1000,
            ratio = (w - Math.min(w * 0.10375, h * 0.184444)) / h;
        const p = Math.min(1, Math.max(0, (now - start) / 1100));
        g.viewport(0, 0, w, h);
        g.disable(g.BLEND);
        g.useProgram(sea);
        for (const [key, index] of [
            ["afterPic", current],
            ["beforePic", 1 - current],
        ] as const) {
            const r = ratio / aspect[index];
            g.uniform1i(u(key), index);
            g.uniform2f(
                u(key === "afterPic" ? "afterCrop" : "beforeCrop"),
                Math.min(1, r),
                Math.min(1, 1 / r),
            );
        }
        g.uniform1i(u("sea"), 2);
        g.uniform1i(u("grain"), 3);
        g.uniform2f(u("size"), w, h);
        g.uniform2f(u("offset"), x, y);
        g.uniform1f(u("progress"), p * p * (3 - 2 * p));
        g.uniform1f(u("motion"), 4 * Math.sin(t * 0.14));
        g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
        g.enable(g.BLEND);
        g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
        g.useProgram(sprites);
        g.uniform2f(s("size"), w, h);
        const font = Math.min(w * 0.0275, h * 0.05);
        const lh = font * 1.4,
            lw = Math.min(w * 0.31, lh * 6);
        if (now - labelTime >= 120) {
            labelTime = now;
            const text = sceneLabels(name, t);
            const typeface = labelFont(
                name,
                document.documentElement.style.getPropertyValue("--pixel"),
            );
            const signature = JSON.stringify([typeface, ...text]);
            if (signature !== previousText) {
                previousText = signature;
                ctx.clearRect(0, 0, 768, 512);
                ctx.font = typeface;
                ctx.fillStyle = "white";
                ctx.shadowColor = "#07093c99";
                ctx.shadowBlur = 4;
                ctx.shadowOffsetY = 2;
                text.forEach((label, i) => {
                    let value = "■" + label;
                    if (ctx.measureText(value).width > 760) {
                        const letters = Array.from(value).slice(0, 18);
                        while (
                            letters.length &&
                            ctx.measureText(letters.join("") + "…").width > 760
                        )
                            letters.pop();
                        value = letters.join("") + "…";
                    }
                    ctx.fillText(value, 0, i * 128 + 94, 760);
                });
                upload(5, atlas);
            }
        }
        corners.forEach(([a, b], i) => labels.set([a * w + lw / 2, b * h + lh / 2, 1, 0], 4 * i));
        g.uniform4fv(s("pose[0]"), labels);
        g.uniform2f(s("extent"), lw, lh);
        g.uniform2f(s("grid"), 1, 4);
        g.uniform1i(s("sheet"), 5);
        g.uniform1f(s("drop"), 0);
        g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, 4);
        const scale = 0.85 * Math.min(w / 1600, h / 900);
        origins.forEach(([a, b], i) => {
            const x = ((a + 59 * t + 140) % 1880) - 140,
                y = wave(x) + b - wave(a) + 2.5 * Math.sin(2.2 * t + a);
            const angle = slope(x) - slope(a) + 0.022 * Math.sin(3 * t + a);
            poses.set([(x * w) / 1600, (y * h) / 900, Math.cos(angle), Math.sin(angle)], 4 * i);
        });
        g.uniform4fv(s("pose[0]"), poses);
        g.uniform2f(s("extent"), 240 * scale, 120 * scale);
        g.uniform2f(s("grid"), 6, 4);
        g.uniform1i(s("sheet"), 4);
        for (const drop of [h * 0.022, 0]) {
            g.uniform1f(s("drop"), drop);
            g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, origins.length);
        }
    }
    return {
        picture,
        transitioning: (now: number) => now - start < 1100,
        draw,
        mask: (img: HTMLCanvasElement) => upload(2, img),
        fish: (img: HTMLImageElement) => upload(4, img),
        dispose() {
            textures.forEach((tex) => g.deleteTexture(tex));
            g.deleteProgram(sea);
            g.deleteProgram(sprites);
        },
    };
}
