#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform sampler2D beforePic, afterPic, sea, grain;
uniform vec2 size, beforeCrop, afterCrop, offset;
uniform float progress, motion;

// 随机纹理的三个通道分别控制水平、垂直位移和显影。
vec3 noiseAt(vec2 p) {
    vec2 t = smoothstep(vec2(0.), vec2(1.), fract(p));
    return texture(grain, (floor(p)+t+.5)/256.).rgb;
}
vec3 picture(vec2 p) {
    float shortSide = min(size.x, size.y);
    float left = min(.046875*size.x, .083333*size.y);
    vec2 span = vec2(size.x-min(.10375*size.x,.184444*size.y),size.y);
    vec2 q = ((p*size-vec2(left,0.))/span-.5-offset)/1.03;
    if (progress >= 1.) return texture(afterPic,.5+q*afterCrop).rgb;
    float swell = sin(progress*3.14159265);
    q /= 1.+swell*.18;
    vec2 f = (q+.5)*span*2.6/shortSide;
    vec3 n = .5 + .55*(noiseAt(f)-.5)+.275*(noiseAt(f*2.)-.5)+.1375*(noiseAt(f*4.)-.5);
    vec2 shift = (n.xy-.5)*shortSide*.31*swell/span;
    vec3 a = texture(beforePic,.5+(q+shift)*beforeCrop).rgb;
    vec3 b = texture(afterPic,.5+(q-shift)*afterCrop).rgb;
    return mix(a,b,clamp(5.*n.z + 6.*progress-5.,0.,1.));
}
float dots(vec2 p) {
    vec2 point = p*1600./max(size.x,size.y);
    float row = floor(point.y/8.+.5);
    float x = mod(row,2.)*.5;
    vec2 c = vec2((floor(point.x/11.3-x+.5)+x)*11.3,row*8.);
    float v = .62*noiseAt(c/vec2(220,165)+motion*vec2(.093,.046)).r
            + .28*noiseAt(c/vec2(93,84)-motion*vec2(.065,.12)).r
            + .10*noiseAt(c/vec2(38,42)-motion*vec2(0,.1)).r;
    float r = 1.86*smoothstep(.362,.642,v);
    return .58*smoothstep(0.,.5,r)*(1.-smoothstep(r-.45,r+.45,length(point-c)));
}
void main(){
    vec4 water=texture(sea,uv);
    vec3 rgb=water.rgb+(1.-water.a)*picture(uv);
    color=vec4(mix(rgb,vec3(225.,244.,255.)/255.,water.a*dots(uv*size)),1.);
}
