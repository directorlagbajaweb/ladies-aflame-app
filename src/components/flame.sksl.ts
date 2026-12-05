import { FLAME } from '@/constants/theme';
import { FLAME_NOISE, FLAME_SHAPE } from '@/content/flame';

/*
 * The Light your flame fire as a Skia runtime shader (SkSL). Pure text, with
 * no Skia import, so tests can read it and web never loads Skia.
 *
 * Uniforms, all in the canvas's own units:
 *   size       the canvas size
 *   origin     the button's centre, where the fire starts
 *   progress   0 to 1 (holding raises it over 3 s)
 *   intensity  flameIntensity(progress): only rises with progress
 *   time       seconds; only moves the noise, at the speeds in FLAME_NOISE
 *
 * The numbers that shape and move the fire come from FLAME_SHAPE and
 * FLAME_NOISE in src/content/flame.ts, where flame.test.ts checks them.
 */

/** A float literal SkSL accepts ("2.0", never "2"). */
export const glsl = (n: number) => {
  const s = String(Number(n.toFixed(5)));
  return s.includes('.') || s.includes('e') ? s : `${s}.0`;
};

/** '#RRGGBB' as an SkSL half3. */
export const glslColor = (hex: string) => {
  const v = hex.replace('#', '');
  const c = [0, 2, 4].map((i) => glsl(parseInt(v.slice(i, i + 2), 16) / 255));
  return `half3(${c.join(', ')})`;
};

export function flameShaderSource(): string {
  const layers = FLAME_NOISE.layers;
  const total = layers.reduce((sum, l) => sum + l.weight, 0);
  const fbm = layers
    .map(
      (l) =>
        `  n += ${glsl(l.weight)} * noise(uv * ${glsl(l.scale)} + float2(${glsl(l.velocity.x)}, ${glsl(l.velocity.y)}) * time);`
    )
    .join('\n');
  const [c0, c1, c2, c3] = FLAME.colors.map(glslColor);
  const S = FLAME_SHAPE;
  const { hz, amount } = FLAME_NOISE.flicker;

  return `
uniform float2 size;
uniform float2 origin;
uniform float progress;
uniform float intensity;
uniform float time;

float hash(float2 p) {
  p = fract(p * float2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(float2 p) {
  float2 i = floor(p);
  float2 f = fract(p);
  float2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + float2(1.0, 0.0)), u.x),
             mix(hash(i + float2(0.0, 1.0)), hash(i + float2(1.0, 1.0)), u.x), u.y);
}

float fbm(float2 uv) {
  float n = 0.0;
${fbm}
  return n / ${glsl(total)};
}

half4 main(float2 pos) {
  float2 uv = pos / size.x;
  float2 o = origin / size.x;
  float dx = uv.x - o.x;
  float dy = o.y - uv.y;
  // Stretched upward, so the noise makes tall tongues rather than blobs.
  float2 st = float2(uv.x, uv.y * ${glsl(S.stretch)});
  float n = fbm(st);
  float nl = noise(st * ${glsl(layers[0].scale)} + float2(${glsl(layers[0].velocity.x)}, ${glsl(layers[0].velocity.y)}) * time);

  float reach = progress * (o.y + ${glsl(S.reachBeyondTop)});
  float halfW = mix(${glsl(S.halfWidthStart)}, ${glsl(S.halfWidthFull)}, smoothstep(0.0, 0.85, progress));
  float hb = max(dy, 0.0) / max(reach, 0.0001);
  // Narrower higher up, with wavy sides.
  float lat = abs(dx) / (halfW * (1.0 - 0.45 * min(hb, 1.0))) + (n - 0.5) * 0.45;
  // Each tongue's height varies, up to ${S.tipMax} times the reach.
  float tip = reach * (1.0 - 0.6 * min(lat * lat, 1.0)) * (${glsl(S.tipMax - S.tipVariation)} + ${glsl(S.tipVariation)} * nl);
  float h = max(dy, 0.0) / max(tip, 0.0001);

  // Hot at the base, broken up by the noise more and more towards the tips.
  float ns = smoothstep(0.15, 0.85, n);
  float heat = (1.0 - h) * 1.15 + (ns - 0.5) * (0.5 + 1.2 * h);
  heat *= 1.0 - smoothstep(0.8, 1.0, h);
  heat *= 1.0 - smoothstep(0.6, 1.0, lat);
  // Below the button only a soft glow, until the fire fills the screen.
  float under = smoothstep(-${glsl(S.below)}, 0.0, dy);
  heat *= mix(under * under, 1.0, smoothstep(0.5, 1.0, progress));
  heat *= 1.0 + ${glsl(amount)} * sin(6.2831853 * ${glsl(hz)} * time + uv.x * 9.0);
  heat = clamp(heat, 0.0, 1.0) * intensity;
  float fill = smoothstep(${glsl(S.fillFrom)}, 1.0, progress);
  heat = max(heat, fill * (0.45 + 0.55 * ns));

  half3 c = mix(${c0}, ${c1}, half(smoothstep(0.05, 0.4, heat)));
  c = mix(c, ${c2}, half(smoothstep(0.4, 0.75, heat)));
  c = mix(c, ${c3}, half(smoothstep(0.75, 1.0, heat)));
  half a = half(smoothstep(0.0, 0.3, heat));
  return half4(c * a, a);
}
`;
}
