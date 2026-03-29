"use client";

import { type MutableRefObject, useCallback, useState } from "react";
import { Canvas, type RootState } from "@react-three/fiber";
import { CanvasErrorBoundary } from "./CanvasErrorBoundary";
import LotusAscii from "./lotus/LotusAscii";

export interface Header3DProps {
  scrollProgressRef?: MutableRefObject<number>;
  alertsActive?: boolean;
}

export default function Header3D({
  scrollProgressRef,
  alertsActive = true,
}: Header3DProps) {
  const [contextLost, setContextLost] = useState(false);

  const handleCreated = useCallback((state: RootState) => {
    const canvas = state.gl.domElement;
    const onContextLost = (event: Event) => {
      event.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };

    canvas.addEventListener("webglcontextlost", onContextLost, false);
    canvas.addEventListener("webglcontextrestored", onContextRestored, false);
  }, []);

  return (
    <div className="absolute inset-0 z-0 h-full w-full bg-transparent pointer-events-none">
      <CanvasErrorBoundary>
        {contextLost ? (
          <div
            role="status"
            className="flex h-full w-full items-center justify-center text-xs text-neutral-500"
          >
            Restoring graphics context…
          </div>
        ) : (
          <Canvas
            dpr={[1, 2]}
            orthographic
            camera={{ zoom: 1, position: [0, 0, 1], near: 0.1, far: 10 }}
            gl={{ alpha: true, antialias: false, powerPreference: "high-performance" }}
            onCreated={handleCreated}
            aria-label="Interactive ASCII 3D lotus animation"
          >
            <LotusAscii
              scrollProgressRef={scrollProgressRef}
              alertsActive={alertsActive}
            />
          </Canvas>
        )}
      </CanvasErrorBoundary>
    </div>
  );
}
