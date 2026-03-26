/**
 * Offscreen semantic shader for each lotus part.
 * Channels:
 *   R = shading density (0..1), high contrast from petal base to bright tip
 *   G = unique petal ID / tier value for crisp neighbor edge detection
 *   B = UV border contour mask (1.0 along petal rim, 0.0 inside)
 *   A = coverage alpha (1.0)
 */
export const LOTUS_PART_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormalView;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const LOTUS_PART_FRAGMENT_SHADER = /* glsl */ `
  uniform float uId;
  uniform float uIsPetal;
  uniform vec3 uKeyLight;

  varying vec3 vNormalView;
  varying vec2 vUv;

  void main() {
    vec3 n = normalize(vNormalView);
    if (!gl_FrontFacing) n = -n;

    float diffuse = max(0.0, dot(n, normalize(uKeyLight)));

    float shade;
    float edgeMask = 0.0;

    if (uIsPetal > 0.5) {
      float baseDepth = pow(1.0 - vUv.y, 1.35);
      float midRib = exp(-pow((vUv.x - 0.5) * 7.5, 2.0)) * 0.25 * (1.0 - vUv.y * 0.5);
      float veins = (sin((vUv.x - 0.5) * 28.0) * 0.5 + 0.5) * (1.0 - vUv.y) * 0.08;

      shade = 0.14 + baseDepth * 0.58 + (1.0 - diffuse) * 0.22 + midRib + veins;

      float sideDist = min(vUv.x, 1.0 - vUv.x);
      float tipDist = 1.0 - vUv.y;
      float borderDist = min(sideDist * 2.2, tipDist);
      edgeMask = 1.0 - smoothstep(0.04, 0.11, borderDist);
    } else {
      shade = 0.28 + (1.0 - diffuse) * 0.55;
    }

    gl_FragColor = vec4(clamp(shade, 0.06, 1.0), uId, clamp(edgeMask, 0.0, 1.0), 1.0);
  }
`;

/** Fullscreen ASCII composite pass with overlapping petal contour detection. */
export const ASCII_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const ASCII_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uSceneTex;
  uniform sampler2D uAtlasTex;
  uniform float uGlyphCount;
  uniform vec2 uResolution;
  uniform vec2 uCellSize;
  uniform vec2 uMouse;
  uniform float uTime;
  uniform float uAlertsActive;

  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  void main() {
    vec2 fragPx = vUv * uResolution;
    vec2 cellIndex = floor(fragPx / uCellSize);
    vec2 cellLocal = fract(fragPx / uCellSize);

    vec2 cellStep = uCellSize / uResolution;
    vec2 sampleUv = clamp((cellIndex + 0.5) * cellStep, 0.0, 1.0);

    vec4 center = texture2D(uSceneTex, sampleUv);
    if (center.a < 0.1) {
      discard;
    }

    float density = center.r;
    float id = center.g;
    float uvEdge = center.b;

    vec4 sL = texture2D(uSceneTex, sampleUv - vec2(cellStep.x, 0.0));
    vec4 sR = texture2D(uSceneTex, sampleUv + vec2(cellStep.x, 0.0));
    vec4 sU = texture2D(uSceneTex, sampleUv + vec2(0.0, cellStep.y));
    vec4 sD = texture2D(uSceneTex, sampleUv - vec2(0.0, cellStep.y));

    float idDiff = max(
      max(abs(id - sL.g), abs(id - sR.g)),
      max(abs(id - sU.g), abs(id - sD.g))
    );
    float outerEdge = step(sL.a * sR.a * sU.a * sD.a, 0.5);
    float petalContour = max(step(0.025, idDiff), max(outerEdge, step(0.45, uvEdge)));

    bool isWater = id < 0.12;
    bool isCore = id > 0.88;

    vec2 mousePx = uMouse * uResolution;
    vec2 cellCenterPx = (cellIndex + 0.5) * uCellSize;
    float distToMouse = length(cellCenterPx - mousePx);
    float rippleRadius = min(uResolution.x, uResolution.y) * 0.24;
    float mouseWave = smoothstep(rippleRadius, 0.0, distToMouse);
    float shimmer = sin(distToMouse * 0.07 - uTime * 6.5) * 0.5 + 0.5;
    float interact = mouseWave * (0.45 + 0.55 * shimmer);

    float dither = (hash21(cellIndex) - 0.5) * 0.06;

    float finalDensity;
    if (isWater) {
      finalDensity = 0.12 + 0.20 * (sin(cellIndex.x * 0.25 + uTime * 1.4) * 0.5 + 0.5);
    } else if (isCore) {
      finalDensity = clamp(0.62 + density * 0.35 + dither, 0.52, 0.99);
    } else if (petalContour > 0.5) {
      finalDensity = clamp(0.76 + interact * 0.22, 0.72, 0.99);
    } else {
      finalDensity = clamp(0.09 + density * 0.56 + dither + interact * 0.28, 0.08, 0.70);
    }

    float glyphIdx = floor(finalDensity * (uGlyphCount - 0.001));
    if (glyphIdx < 0.5) {
      discard;
    }

    if (interact > 0.35 && hash21(cellIndex + floor(uTime * 12.0)) > 0.45) {
      float offset = floor(hash21(cellIndex * 1.7 + floor(uTime * 9.0)) * 3.0 - 1.0);
      glyphIdx = clamp(glyphIdx + offset, 1.0, uGlyphCount - 1.0);
    }

    vec2 atlasUv = vec2((glyphIdx + cellLocal.x) / uGlyphCount, cellLocal.y);
    float mask = texture2D(uAtlasTex, atlasUv).a;
    if (mask < 0.15) {
      discard;
    }

    vec3 colWater   = vec3(0.55, 0.58, 0.74);
    vec3 colOuter   = vec3(0.32, 0.21, 0.80);
    vec3 colMid     = vec3(0.54, 0.24, 0.88);
    vec3 colInner   = vec3(0.80, 0.22, 0.64);
    vec3 colContour = vec3(0.22, 0.10, 0.56);
    vec3 colCore    = vec3(0.88, 0.48, 0.06);

    vec3 ink;
    if (isWater) {
      ink = colWater;
    } else if (isCore) {
      ink = colCore;
      if (uAlertsActive > 0.5) {
        float pulse = 0.5 + 0.5 * sin(uTime * 3.2);
        ink = mix(ink, vec3(0.96, 0.60, 0.08), pulse * 0.4);
      }
    } else if (petalContour > 0.5) {
      ink = mix(colContour, colInner, smoothstep(0.45, 0.85, id) * 0.35);
    } else if (id < 0.40) {
      ink = colOuter;
    } else if (id < 0.66) {
      ink = mix(colOuter, colMid, smoothstep(0.40, 0.66, id));
    } else {
      ink = mix(colMid, colInner, smoothstep(0.66, 0.86, id));
    }

    vec3 flareCol = mix(vec3(0.90, 0.14, 0.52), vec3(0.14, 0.72, 0.42), uAlertsActive * 0.35);
    ink = mix(ink, flareCol, interact * 0.65);

    float alpha = clamp(mask * (isWater ? 0.62 : 1.0), 0.0, 1.0);
    gl_FragColor = vec4(ink, alpha);
  }
`;
