'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { AtlasNode, LayerId } from '@/types/atlas';
import { getNodeColor, getNodeSize, EARTH_TEXTURE_FALLBACK, EARTH_BUMP_FALLBACK } from '@/lib/atlas';

interface GlobeViewProps {
  nodes: AtlasNode[];
  activeLayers: LayerId[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

const TIMEOUT_MS = 6000;

interface GlobePoint {
  lat: number;
  lng: number;
  size: number;
  color: string;
  id: string;
  label: string;
}

export default function GlobeView({
  nodes,
  activeLayers,
  selectedId,
  onSelect,
}: GlobeViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const globeRef = useRef<any>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const autoRotateRef = useRef(true);
  const interactingRef = useRef(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Prepare globe data
  const points: GlobePoint[] = nodes.map((node) => ({
    lat: node.coordinates.lat,
    lng: node.coordinates.lng,
    size: selectedId === node.id ? getNodeSize(true) : getNodeSize(false),
    color: selectedId === node.id ? '#ffffff' : getNodeColor(node, activeLayers),
    id: node.id,
    label: node.name,
  }));

  const resumeAutoRotate = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      autoRotateRef.current = true;
      interactingRef.current = false;
      if (globeRef.current?.controls()) {
        globeRef.current.controls().autoRotate = true;
      }
    }, 3000);
  }, []);

  useEffect(() => {
    let mounted = true;
    let timeoutHandle: NodeJS.Timeout | null = null;
    let animationFrameId: number | null = null;

    // Set timeout for loading
    timeoutHandle = setTimeout(() => {
      if (!ready && mounted) {
        setError('Globe failed to initialise. Check browser console.');
      }
    }, TIMEOUT_MS);

    async function initGlobe() {
      try {
        // Dynamically import Globe.gl to avoid SSR issues
        const GlobeGL: any = (await import('globe.gl')).default;

        if (!mounted || !containerRef.current) return;

        const globe = GlobeGL()(containerRef.current);
        globeRef.current = globe;

        // Configure globe
        globe
          .width(containerRef.current.clientWidth)
          .height(containerRef.current.clientHeight)
          .backgroundColor('rgba(0,0,0,0)')
          .globeImageUrl(EARTH_TEXTURE_FALLBACK)
          .bumpImageUrl(EARTH_BUMP_FALLBACK)
          .atmosphereColor('#2E2EFF')
          .atmosphereAltitude(0.18);

        // Add points
        globe
          .pointsData(points)
          .pointLat('lat')
          .pointLng('lng')
          .pointColor('color')
          .pointSize('size')
          .pointResolution(12)
          .onPointClick((point: any) => {
            if (point?.id) {
              onSelect(point.id);
            }
          })
          .onPointHover((point: any) => {
            if (containerRef.current) {
              containerRef.current.style.cursor = point ? 'pointer' : 'grab';
            }
          });

        // Setup controls
        const controls = globe.controls();
        if (controls) {
          controls.autoRotate = true;
          controls.autoRotateSpeed = 0.4;
          controls.enableZoom = true;
          controls.minDistance = 200;
          controls.maxDistance = 600;
          controls.enableDamping = true;
          controls.dampingFactor = 0.08;

          controls.addEventListener('start', () => {
            interactingRef.current = true;
            autoRotateRef.current = false;
            controls.autoRotate = false;
          });

          controls.addEventListener('end', () => {
            resumeAutoRotate();
          });
        }

        // Animation loop
        function animate() {
          animationFrameId = requestAnimationFrame(animate);
          if (autoRotateRef.current && controls) {
            controls.autoRotate = true;
          }
        }
        animate();

        // Handle resize
        const handleResize = () => {
          if (!containerRef.current) return;
          globe
            .width(containerRef.current.clientWidth)
            .height(containerRef.current.clientHeight);
        };

        window.addEventListener('resize', handleResize);

        if (timeoutHandle) clearTimeout(timeoutHandle);
        if (mounted) {
          setReady(true);
          setError(null);
        }

        return () => {
          window.removeEventListener('resize', handleResize);
          if (animationFrameId !== null) {
            cancelAnimationFrame(animationFrameId);
          }
        };
      } catch (err) {
        console.error('Globe initialisation error:', err);
        if (mounted) {
          setError('Failed to load globe. Check console for details.');
        }
      }
    }

    initGlobe();

    return () => {
      mounted = false;
      if (timeoutHandle) clearTimeout(timeoutHandle);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [points, onSelect, resumeAutoRotate, ready]);

  // Update points when data changes
  useEffect(() => {
    if (!globeRef.current) return;
    globeRef.current.pointsData(points);
  }, [points]);

  // Fly to selected node
  useEffect(() => {
    if (!selectedId || !globeRef.current) return;
    const node = nodes.find((n) => n.id === selectedId);
    if (!node) return;
    globeRef.current.pointOfView(
      { lat: node.coordinates.lat, lng: node.coordinates.lng, altitude: 1.8 },
      800
    );
  }, [selectedId, nodes]);

  return (
    <div
      ref={containerRef}
      style={{
        position: 'absolute',
        inset: 0,
        cursor: 'grab',
        background: '#050505',
      }}
    >
      {!ready && !error && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '16px',
            zIndex: 5,
          }}
        >
          <div
            style={{
              width: '32px',
              height: '32px',
              border: '2px solid rgba(46,46,255,0.2)',
              borderTop: '2px solid #2E2EFF',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
            }}
          />
          <span
            style={{
              fontSize: '11px',
              letterSpacing: '0.14em',
              color: 'rgba(255,255,255,0.3)',
              textTransform: 'uppercase',
            }}
          >
            Initialising Atlas
          </span>
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      )}

      {error && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(5,5,5,0.95)',
            zIndex: 5,
          }}
        >
          <div
            style={{
              textAlign: 'center',
              maxWidth: '400px',
            }}
          >
            <p
              style={{
                fontSize: '12px',
                color: 'rgba(255,255,255,0.6)',
                lineHeight: '1.8',
                marginBottom: '16px',
              }}
            >
              {error}
            </p>
            <p
              style={{
                fontSize: '10px',
                color: 'rgba(255,255,255,0.3)',
              }}
            >
              Try reloading the page. WebGL must be enabled in your browser.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
