import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';

export interface ScenePerformanceSnapshot {
  sampledAt: number;
  sampleCount: number;
  averageFps: number;
  averageFrameTimeMs: number;
  p95FrameTimeMs: number;
  drawCalls: number;
  triangles: number;
  points: number;
  geometries: number;
  textures: number;
}

declare global {
  interface Window {
    __NEON_DRIVE_PERF__?: ScenePerformanceSnapshot;
  }
}

interface PerformanceProbeProps {
  enabled: boolean;
}

/**
 * Opt-in renderer/frame instrumentation for QA.
 * Enable with ?debugPerf=1. Metrics are observational and are not a GPU timer.
 */
export function PerformanceProbe({ enabled }: PerformanceProbeProps) {
  const { gl } = useThree();
  const samples = useRef<number[]>([]);
  const lastPublishedAt = useRef(0);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;
    return () => {
      delete window.__NEON_DRIVE_PERF__;
    };
  }, [enabled]);

  useFrame((state, delta) => {
    if (!enabled || typeof window === 'undefined') return;

    const frameTime = Math.max(0, delta * 1000);
    const values = samples.current;
    values.push(frameTime);
    if (values.length > 120) values.shift();

    const now = performance.now();
    if (now - lastPublishedAt.current < 500 || values.length < 5) return;
    lastPublishedAt.current = now;

    const sorted = [...values].sort((a, b) => a - b);
    const total = values.reduce((sum, value) => sum + value, 0);
    const averageFrameTimeMs = total / values.length;
    const p95Index = Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1);
    const averageFps = averageFrameTimeMs > 0 ? 1000 / averageFrameTimeMs : 0;

    window.__NEON_DRIVE_PERF__ = {
      sampledAt: now,
      sampleCount: values.length,
      averageFps,
      averageFrameTimeMs,
      p95FrameTimeMs: sorted[p95Index] ?? 0,
      drawCalls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
      points: gl.info.render.points,
      geometries: gl.info.memory.geometries,
      textures: gl.info.memory.textures,
    };
  });

  return null;
}
