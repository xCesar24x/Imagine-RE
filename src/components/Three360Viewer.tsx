"use client";

import React, { Component, Suspense, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, useTexture, Html } from "@react-three/drei";
import * as THREE from "three";
import { Loader2 } from "lucide-react";
import { getAssetPath } from "@/utils/paths";

interface ErrorBoundaryState {
  hasError: boolean;
}

class PanoramaErrorBoundary extends Component<{ children: React.ReactNode; resetKey: string }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: { resetKey: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  componentDidCatch(error: Error) {
    console.warn("360 Panorama failed to load:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-[#02120e] text-[#d4af37] p-6 text-center">
          <span className="font-mono text-xs uppercase tracking-widest">Panorama 360° no disponible</span>
          <span className="text-[11px] text-gray-400 max-w-sm">
            No se pudo cargar la textura 360° (verifique la imagen o permisos CORS del archivo).
          </span>
        </div>
      );
    }
    return this.props.children;
  }
}

interface Sphere360Props {
  textureUrl: string;
}

function Sphere360({ textureUrl }: Sphere360Props) {
  const texture = useTexture(textureUrl);
  const meshRef = useRef<THREE.Mesh>(null);

  // Slowly rotate the sphere for a cinematic effect
  useFrame(() => {
    if (meshRef.current && !document.hidden) {
      meshRef.current.rotation.y += 0.001;
    }
  });

  return (
    <mesh ref={meshRef} scale={[-1, 1, 1]}>
      <sphereGeometry args={[500, 60, 40]} />
      <meshBasicMaterial map={texture} side={THREE.BackSide} />
    </mesh>
  );
}

function LoadingSpinner() {
  return (
    <Html center>
      <div className="flex flex-col items-center justify-center gap-4 text-[#d4af37]">
        <Loader2 size={48} className="animate-spin" />
        <span className="font-sans tracking-widest text-sm uppercase">Loading Reality</span>
      </div>
    </Html>
  );
}

interface Three360ViewerProps {
  panoramaUrl: string;
}

export default function Three360Viewer({ panoramaUrl }: Three360ViewerProps) {
  const resolvedUrl = getAssetPath(panoramaUrl || "/panoramas/default.jpg");

  return (
    <div className="w-full h-full absolute inset-0 cursor-grab active:cursor-grabbing bg-jungle">
      <PanoramaErrorBoundary resetKey={resolvedUrl}>
        <Canvas camera={{ position: [0, 0, 0.1], fov: 75 }} dpr={[1, 1.5]}>
          <Suspense fallback={<LoadingSpinner />}>
            <Sphere360 textureUrl={resolvedUrl} />
          </Suspense>
          <OrbitControls
            enableZoom={false}
            enablePan={false}
            enableDamping
            dampingFactor={0.05}
            rotateSpeed={0.5}
          />
        </Canvas>
      </PanoramaErrorBoundary>
    </div>
  );
}
