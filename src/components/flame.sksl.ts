import { FLAME } from '@/constants/theme';
import { LIGHT_MOTION } from '@/content/flame';

/*
 * The Light your flame candle light as a Skia runtime shader (SkSL). Pure
 * text, with no Skia import, so tests can read it and web never loads Skia.
 *
 * Uniforms, all lengths in shares of the canvas width:
 *   size          the canvas size (canvas units)
 *   origin        the flame image's centre (canvas units), where the light starts
 *   haloRadius, haloStrength, rayStrength, rayReach, fill, extent
 *                 lightParams(progress) from src/content/flame.ts; each only grows
 *   core          coreRadius(): the light stays thin over the flame itself
 *   time          seconds; only turns the rays, drifts the shimmer and swells
 *                 the halo, at the speeds in LIGHT_MOTION
 *
 * Brightness is the halo plus the rays, faded out before `extent`, then mixed
 * towards full by `fill`. Each part grows with its uniform, so the light only
 * gets brighter while the hold goes on.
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

/** Turn rate in radians a second for a ray layer: a full turn takes 1 / revPerSec seconds. */
const TAU = 6.2831853;

export function flameShaderSource(): string {
  const M = LIGHT_MOTION;
  const rays = M.rays
    .map(
      (r, i) =>
        `  float ray${i} = pow(0.5 + 0.5 * cos(${glsl(r.count)} * (ang - ${glsl(TAU * r.revPerSec)} * time)), ${glsl(M.raySharpness)});`
    )
    .join('\n');
  const raySum = M.rays.map((r, i) => `${glsl(r.weight)} * ray${i}`).join(' + ');
  const sh = M.shimmer;

  return `
uniform float2 size;
uniform float2 origin;
uniform float haloRadius;
uniform float haloStrength;
uniform float rayStrength;
uniform float rayReach;
uniform float fill;
uniform float extent;
uniform float core;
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

half4 main(float2 pos) {
  float2 d = (pos - origin) / size.x;
  float r = length(d);
  float ang = atan(d.y, d.x);

  // The warm halo, swelling gently.
  float breathe = 1.0 + ${glsl(M.breathing.amount)} * sin(${glsl(TAU)} * ${glsl(M.breathing.hz)} * time);
  float halo = haloStrength * exp(-(r * r) / (haloRadius * haloRadius)) * breathe;

  // Soft rays turning slowly, with a shimmer drifting over them.
${rays}
  float shimmer = ${glsl(1 - sh.amount / 2)} + ${glsl(sh.amount)} * noise(d * ${glsl(sh.scale)} + float2(${glsl(sh.velocity.x)}, ${glsl(sh.velocity.y)}) * time);
  float rays = (${raySum}) * shimmer * rayStrength * exp(-r / max(rayReach, 0.0001));
  // The rays start a little way out, not in a point on the flame.
  rays *= smoothstep(0.0, 0.03, r);

  float light = halo + rays;
  // Thin over the flame, so it stays visible until the screen fills.
  light *= mix(0.55, 1.0, smoothstep(0.5 * core, 1.5 * core, r));
  // Nothing beyond the extent, so the drawn box never shows an edge.
  light *= 1.0 - smoothstep(0.75 * extent, extent, r);
  light = clamp(mix(light, 1.0, fill), 0.0, 1.0);

  // Soft gold near the flame, peach towards the edges.
  half3 warm = mix(${glslColor(FLAME.gold)}, ${glslColor(FLAME.peach)}, half(smoothstep(0.05, 0.9, r)));
  half a = half(light);
  return half4(warm * a, a);
}
`;
}
