import * as THREE from "three";
import { ATLAS_CELL_SIZE } from "./constants";
import {
  LOTUS_PART_FRAGMENT_SHADER,
  LOTUS_PART_VERTEX_SHADER,
} from "./shaders";

export interface AsciiAtlasResult {
  texture: THREE.CanvasTexture;
  glyphCount: number;
}

export interface PetalGeometryOptions {
  length: number;
  maxWidth: number;
  cupDepth: number;
  bellyOut: number;
  tipCurveIn: number;
  widthSegments?: number;
  lengthSegments?: number;
}

/**
 * Generates a high-DPI monospace glyph atlas texture for the ASCII shader.
 * Uses system monospace fonts so glyphs render immediately on frame 1 without webfont pop-in.
 */
export function createAsciiAtlasTexture(glyphs: string): AsciiAtlasResult {
  const glyphCount = glyphs.length;
  const { width: cellW, height: cellH } = ATLAS_CELL_SIZE;

  const canvas = document.createElement("canvas");
  canvas.width = cellW * glyphCount;
  canvas.height = cellH;

  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#ffffff";
    ctx.font =
      '700 66px "SF Mono", "JetBrains Mono", Menlo, Monaco, Consolas, ui-monospace, monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (let i = 0; i < glyphCount; i++) {
      const ch = glyphs[i];
      if (!ch || ch === " ") continue;
      ctx.fillText(ch, i * cellW + cellW / 2, cellH / 2 + 2);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;

  return { texture, glyphCount };
}

/**
 * Builds a parametrically sculpted 3D lotus petal geometry.
 * Base sits at (0, 0, 0), grows along +Y, with local +Z facing inward toward the center.
 */
export function createLotusPetalGeometry({
  length,
  maxWidth,
  cupDepth,
  bellyOut,
  tipCurveIn,
  widthSegments = 16,
  lengthSegments = 28,
}: PetalGeometryOptions): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= lengthSegments; iy++) {
    const v = iy / lengthSegments;

    const widthProfile =
      Math.pow(Math.sin(Math.pow(v, 0.78) * Math.PI), 0.92) *
      (1.0 - 0.08 * Math.pow(v, 3.0));
    const halfW = maxWidth * 0.5 * Math.max(0.015, widthProfile);

    const y = v * length;
    const spineZ =
      -Math.sin(v * Math.PI * 0.92) * bellyOut +
      Math.pow(Math.max(0, v - 0.55) / 0.45, 2.0) * tipCurveIn;

    const cupAmount = Math.sin(v * Math.PI) * cupDepth;

    for (let ix = 0; ix <= widthSegments; ix++) {
      const u = (ix / widthSegments) * 2 - 1;
      const x = u * halfW;
      const z = spineZ - (1.0 - u * u) * cupAmount;

      positions.push(x, y, z);
      uvs.push(ix / widthSegments, v);
    }
  }

  const rowStride = widthSegments + 1;
  for (let iy = 0; iy < lengthSegments; iy++) {
    for (let ix = 0; ix < widthSegments; ix++) {
      const a = iy * rowStride + ix;
      const b = a + 1;
      const c = a + rowStride;
      const d = c + 1;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Creates a double-sided semantic shader material for offscreen lotus rendering. */
export function createSemanticPartMaterial(
  id: number,
  isPetal = true
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: LOTUS_PART_VERTEX_SHADER,
    fragmentShader: LOTUS_PART_FRAGMENT_SHADER,
    side: THREE.DoubleSide,
    uniforms: {
      uId: { value: id },
      uIsPetal: { value: isPetal ? 1.0 : 0.0 },
      uKeyLight: { value: new THREE.Vector3(1.5, 2.8, 3.6) },
    },
  });
}
