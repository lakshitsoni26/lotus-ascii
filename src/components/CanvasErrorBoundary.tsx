"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

interface CanvasErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface CanvasErrorBoundaryState {
  hasError: boolean;
}

/**
 * Isolates WebGL / Three.js initialization or shader errors so the rest
 * of the landing page remains interactive and accessible.
 */
export class CanvasErrorBoundary extends Component<
  CanvasErrorBoundaryProps,
  CanvasErrorBoundaryState
> {
  public override state: CanvasErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): CanvasErrorBoundaryState {
    return { hasError: true };
  }

  public override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("[CanvasErrorBoundary] 3D hero failed to render:", error, info);
  }

  public override render(): ReactNode {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <div
            role="img"
            aria-label="Lotus visual fallback"
            className="flex h-full w-full items-center justify-center bg-transparent text-xs text-neutral-500"
          >
            Interactive 3D view unavailable in this browser.
          </div>
        )
      );
    }

    return this.props.children;
  }
}
