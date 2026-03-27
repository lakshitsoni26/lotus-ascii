"use client";

import { type MutableRefObject, useEffect, useMemo, useRef, useState } from "react";
import { createPortal, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  ASCII_GLYPHS,
  CAMERA_CONFIG,
  PETAL_TIERS,
  SEMANTIC_IDS,
  STAMEN_COUNT,
  type PetalTierConfig,
  getResponsiveAsciiCellSize,
  getResponsiveLotusScale,
} from "./constants";
import {
  createAsciiAtlasTexture,
  createLotusPetalGeometry,
  createSemanticPartMaterial,
} from "./geometry";
import { ASCII_FRAGMENT_SHADER, ASCII_VERTEX_SHADER } from "./shaders";

export interface LotusAsciiProps {
  scrollProgressRef?: MutableRefObject<number>;
  alertsActive?: boolean;
}

interface PetalInstance {
  readonly angle: number;
  readonly material: THREE.ShaderMaterial;
}

function buildPetalInstances(tier: PetalTierConfig): PetalInstance[] {
  return Array.from({ length: tier.count }, (_, index) => ({
    angle: (index / tier.count) * Math.PI * 2 + tier.angleOffset,
    material: createSemanticPartMaterial(tier.idStart + index * tier.idStep, true),
  }));
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mediaQuery.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      setReduced(event.matches);
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  return reduced;
}

export default function LotusAscii({
  scrollProgressRef,
  alertsActive = true,
}: LotusAsciiProps) {
  const { gl, size } = useThree();
  const prefersReducedMotion = usePrefersReducedMotion();

  const offscreenScene = useMemo(() => new THREE.Scene(), []);
  const offscreenCamera = useMemo(() => {
    const camera = new THREE.PerspectiveCamera(
      CAMERA_CONFIG.fov,
      1,
      CAMERA_CONFIG.near,
      CAMERA_CONFIG.far
    );
    camera.position.set(
      CAMERA_CONFIG.basePosition.x,
      CAMERA_CONFIG.basePosition.y,
      CAMERA_CONFIG.basePosition.z
    );
    camera.lookAt(CAMERA_CONFIG.lookAt.x, CAMERA_CONFIG.lookAt.y, CAMERA_CONFIG.lookAt.z);
    return camera;
  }, []);

  const renderTarget = useMemo(
    () =>
      new THREE.WebGLRenderTarget(640, 400, {
        minFilter: THREE.NearestFilter,
        magFilter: THREE.NearestFilter,
        format: THREE.RGBAFormat,
        depthBuffer: true,
      }),
    []
  );

  const { texture: atlasTex, glyphCount } = useMemo(
    () => createAsciiAtlasTexture(ASCII_GLYPHS),
    []
  );

  const flowerRootRef = useRef<THREE.Group>(null);
  const innerGroupRefs = useRef<(THREE.Group | null)[]>([]);
  const midGroupRefs = useRef<(THREE.Group | null)[]>([]);
  const outerGroupRefs = useRef<(THREE.Group | null)[]>([]);
  const rippleRefs = useRef<(THREE.Mesh | null)[]>([]);

  const mouseTargetRef = useRef(new THREE.Vector2(-1, -1));
  const mouseSmoothRef = useRef(new THREE.Vector2(-1, -1));

  const geometries = useMemo(
    () => ({
      innerPetal: createLotusPetalGeometry(PETAL_TIERS.inner.geometry),
      midPetal: createLotusPetalGeometry(PETAL_TIERS.mid.geometry),
      outerPetal: createLotusPetalGeometry(PETAL_TIERS.outer.geometry),
      seedPod: new THREE.CylinderGeometry(0.38, 0.18, 0.36, 20),
      stamenStem: new THREE.CylinderGeometry(0.014, 0.018, 0.46, 6),
      stamenTip: new THREE.SphereGeometry(0.048, 8, 8),
      rippleInner: new THREE.RingGeometry(1.95, 2.12, 72),
      rippleOuter: new THREE.RingGeometry(2.62, 2.74, 72),
    }),
    []
  );

  const petals = useMemo(
    () => ({
      inner: buildPetalInstances(PETAL_TIERS.inner),
      mid: buildPetalInstances(PETAL_TIERS.mid),
      outer: buildPetalInstances(PETAL_TIERS.outer),
    }),
    []
  );

  const coreMaterial = useMemo(
    () => createSemanticPartMaterial(SEMANTIC_IDS.core, false),
    []
  );
  const waterMaterial = useMemo(
    () => createSemanticPartMaterial(SEMANTIC_IDS.water, false),
    []
  );

  const stamenAngles = useMemo(
    () => Array.from({ length: STAMEN_COUNT }, (_, i) => (i / STAMEN_COUNT) * Math.PI * 2),
    []
  );

  const asciiMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: ASCII_VERTEX_SHADER,
        fragmentShader: ASCII_FRAGMENT_SHADER,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          uSceneTex: { value: renderTarget.texture },
          uAtlasTex: { value: atlasTex },
          uGlyphCount: { value: glyphCount },
          uResolution: { value: new THREE.Vector2(1, 1) },
          uCellSize: { value: new THREE.Vector2(9.2, 12.7) },
          uMouse: { value: new THREE.Vector2(-1, -1) },
          uTime: { value: 0 },
          uAlertsActive: { value: 1 },
        },
      }),
    [renderTarget, atlasTex, glyphCount]
  );

  // Dispose every GPU resource deterministically on unmount.
  useEffect(() => {
    return () => {
      renderTarget.dispose();
      atlasTex.dispose();
      Object.values(geometries).forEach((geometry) => geometry.dispose());
      petals.inner.forEach((p) => p.material.dispose());
      petals.mid.forEach((p) => p.material.dispose());
      petals.outer.forEach((p) => p.material.dispose());
      coreMaterial.dispose();
      waterMaterial.dispose();
      asciiMaterial.dispose();
    };
  }, [renderTarget, atlasTex, geometries, petals, coreMaterial, waterMaterial, asciiMaterial]);

  // Sync offscreen render target & responsive ASCII cell grid on resize / DPR change.
  useEffect(() => {
    const dpr = Math.min(gl.getPixelRatio(), 2);
    const width = Math.max(1, Math.floor(size.width * dpr));
    const height = Math.max(1, Math.floor(size.height * dpr));

    renderTarget.setSize(width, height);
    offscreenCamera.aspect = size.width / Math.max(1, size.height);
    offscreenCamera.updateProjectionMatrix();

    const cellCss = getResponsiveAsciiCellSize(size.width);
    asciiMaterial.uniforms.uResolution.value.set(width, height);
    asciiMaterial.uniforms.uCellSize.value.set(cellCss * dpr, cellCss * 1.38 * dpr);
  }, [gl, size, renderTarget, offscreenCamera, asciiMaterial]);

  // Track pointer over the hero without blocking DOM interactions.
  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      const rect = gl.domElement.getBoundingClientRect();
      const nx = (event.clientX - rect.left) / Math.max(1, rect.width);
      const ny = 1 - (event.clientY - rect.top) / Math.max(1, rect.height);
      if (nx >= 0 && nx <= 1 && ny >= 0 && ny <= 1) {
        mouseTargetRef.current.set(nx, ny);
      } else {
        mouseTargetRef.current.set(-1, -1);
      }
    };

    const handlePointerLeave = () => {
      mouseTargetRef.current.set(-1, -1);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("mouseleave", handlePointerLeave);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("mouseleave", handlePointerLeave);
    };
  }, [gl]);

  useFrame((state, delta) => {
    const time = prefersReducedMotion ? 0 : state.clock.elapsedTime;
    const scrollProgress = scrollProgressRef ? scrollProgressRef.current : 0;

    mouseSmoothRef.current.lerp(mouseTargetRef.current, Math.min(1, delta * 9));

    const breathe = Math.sin(time * 0.85) * 0.05;
    const bloom = THREE.MathUtils.clamp(0.45 + scrollProgress * 0.55 + breathe, 0.2, 1.05);

    if (flowerRootRef.current) {
      flowerRootRef.current.rotation.y = Math.sin(time * 0.28) * 0.55 + scrollProgress * 0.9;
      flowerRootRef.current.position.y = Math.sin(time * 0.85) * 0.045 - 0.08;
      flowerRootRef.current.scale.setScalar(
        getResponsiveLotusScale(size.width) + scrollProgress * 0.08
      );
    }

    const mx = mouseSmoothRef.current.x >= 0 ? mouseSmoothRef.current.x - 0.5 : 0;
    const my = mouseSmoothRef.current.y >= 0 ? mouseSmoothRef.current.y - 0.5 : 0;

    offscreenCamera.position.x = THREE.MathUtils.lerp(
      offscreenCamera.position.x,
      mx * CAMERA_CONFIG.parallaxX,
      0.06
    );
    offscreenCamera.position.y = THREE.MathUtils.lerp(
      offscreenCamera.position.y,
      CAMERA_CONFIG.basePosition.y +
        scrollProgress * CAMERA_CONFIG.scrollLiftY +
        my * CAMERA_CONFIG.parallaxY,
      0.06
    );
    offscreenCamera.position.z = THREE.MathUtils.lerp(
      offscreenCamera.position.z,
      CAMERA_CONFIG.basePosition.z - scrollProgress * CAMERA_CONFIG.scrollZoomZ,
      0.06
    );
    offscreenCamera.lookAt(CAMERA_CONFIG.lookAt.x, CAMERA_CONFIG.lookAt.y, CAMERA_CONFIG.lookAt.z);

    const applyTierTilt = (
      refs: (THREE.Group | null)[],
      tier: PetalTierConfig
    ) => {
      refs.forEach((group, index) => {
        if (!group) return;
        const sway =
          Math.sin(time * tier.swayFreq + index * tier.swayPhaseStep + tier.swayPhaseOffset) *
          tier.swayAmp;
        group.rotation.x = -(tier.baseTilt + bloom * tier.bloomTilt + sway);
      });
    };

    applyTierTilt(innerGroupRefs.current, PETAL_TIERS.inner);
    applyTierTilt(midGroupRefs.current, PETAL_TIERS.mid);
    applyTierTilt(outerGroupRefs.current, PETAL_TIERS.outer);

    rippleRefs.current.forEach((mesh, index) => {
      if (!mesh) return;
      const wave = 1 + Math.sin(time * 1.1 - index * 1.4) * 0.04;
      mesh.scale.set(wave, wave, 1);
    });

    asciiMaterial.uniforms.uTime.value = time;
    asciiMaterial.uniforms.uMouse.value.copy(mouseSmoothRef.current);
    asciiMaterial.uniforms.uAlertsActive.value = THREE.MathUtils.lerp(
      asciiMaterial.uniforms.uAlertsActive.value,
      alertsActive ? 1 : 0,
      0.08
    );

    const previousTarget = gl.getRenderTarget();
    const previousClearAlpha = gl.getClearAlpha();

    gl.setRenderTarget(renderTarget);
    gl.setClearColor(0x000000, 0);
    gl.clear();
    gl.render(offscreenScene, offscreenCamera);

    gl.setRenderTarget(previousTarget);
    gl.setClearColor(0xffffff, previousClearAlpha);
  });

  return (
    <>
      {createPortal(
        <group ref={flowerRootRef}>
          <mesh geometry={geometries.seedPod} material={coreMaterial} position={[0, 0.34, 0]} />

          {stamenAngles.map((angle, index) => (
            <group key={`stamen-${index}`} rotation={[0, angle, 0]}>
              <group position={[0, 0.28, -0.32]} rotation={[-0.36, 0, 0]}>
                <mesh
                  geometry={geometries.stamenStem}
                  material={coreMaterial}
                  position={[0, 0.22, 0]}
                />
                <mesh
                  geometry={geometries.stamenTip}
                  material={coreMaterial}
                  position={[0, 0.45, 0]}
                />
              </group>
            </group>
          ))}

          {petals.inner.map((petal, index) => (
            <group key={`inner-${index}`} rotation={[0, petal.angle, 0]}>
              <group
                ref={(el) => {
                  innerGroupRefs.current[index] = el;
                }}
                position={[0, PETAL_TIERS.inner.heightOffset, -PETAL_TIERS.inner.radiusOffset]}
              >
                <mesh geometry={geometries.innerPetal} material={petal.material} />
              </group>
            </group>
          ))}

          {petals.mid.map((petal, index) => (
            <group key={`mid-${index}`} rotation={[0, petal.angle, 0]}>
              <group
                ref={(el) => {
                  midGroupRefs.current[index] = el;
                }}
                position={[0, PETAL_TIERS.mid.heightOffset, -PETAL_TIERS.mid.radiusOffset]}
              >
                <mesh geometry={geometries.midPetal} material={petal.material} />
              </group>
            </group>
          ))}

          {petals.outer.map((petal, index) => (
            <group key={`outer-${index}`} rotation={[0, petal.angle, 0]}>
              <group
                ref={(el) => {
                  outerGroupRefs.current[index] = el;
                }}
                position={[0, PETAL_TIERS.outer.heightOffset, -PETAL_TIERS.outer.radiusOffset]}
              >
                <mesh geometry={geometries.outerPetal} material={petal.material} />
              </group>
            </group>
          ))}

          {[geometries.rippleInner, geometries.rippleOuter].map((geometry, index) => (
            <mesh
              key={`ripple-${index}`}
              ref={(el) => {
                rippleRefs.current[index] = el;
              }}
              geometry={geometry}
              material={waterMaterial}
              rotation={[-Math.PI / 2, 0, 0]}
              position={[0, -0.14, 0]}
            />
          ))}
        </group>,
        offscreenScene
      )}

      <mesh material={asciiMaterial} frustumCulled={false}>
        <planeGeometry args={[2, 2]} />
      </mesh>
    </>
  );
}
