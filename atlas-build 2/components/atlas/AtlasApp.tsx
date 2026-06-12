'use client';

import { useState, useCallback, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { ATLAS_NODES } from '@/data/atlas/nodes';
import { ATLAS_LAYERS } from '@/data/atlas/layers';
import { ATLAS_MISSIONS } from '@/data/atlas/missions';
import { ATLAS_PARTNERS } from '@/data/atlas/partners';
import { ATLAS_SOURCES } from '@/data/atlas/sources';
import { ATLAS_CLAIMS } from '@/data/atlas/claims';
import { ATLAS_IMPACT_UNITS } from '@/data/atlas/impact-units';
import { ATLAS_FUNDING_GAPS } from '@/data/atlas/funding-gaps';
import { ATLAS_LIVING_SYSTEMS_CHAINS } from '@/data/atlas/living-systems-chains';
import { AtlasLayer, LayerId, AtlasNode } from '@/types/atlas';
import { filterNodesByLayers } from '@/lib/atlas';
import AtlasHeader from './AtlasHeader';
import LayerControls from './LayerControls';
import IntelligencePanel from './IntelligencePanel';
import AtlasLegend from './AtlasLegend';

const GlobeView = dynamic(() => import('./GlobeView'), {
  ssr: false,
  loading: () => null,
});

interface AtlasAppProps {
  embed?: boolean;
}

export default function AtlasApp({ embed = false }: AtlasAppProps) {
  const [layers, setLayers] = useState<AtlasLayer[]>(ATLAS_LAYERS);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Computed values
  const activeLayers = useMemo(
    () => layers.filter((l) => l.active).map((l) => l.id as LayerId),
    [layers]
  );

  const visibleNodes = useMemo(
    () => filterNodesByLayers(ATLAS_NODES, activeLayers),
    [activeLayers]
  );

  const selectedNode: AtlasNode | null = useMemo(
    () => visibleNodes.find((n) => n.id === selectedId) ?? null,
    [selectedId, visibleNodes]
  );

  // Get related data for selected node
  const selectedMissions = useMemo(() => {
    if (!selectedNode) return [];
    return selectedNode.missionIds
      .map((id) => {
        // Search in ATLAS_MISSIONS and MISSION_STUBS
        let mission = ATLAS_MISSIONS.find((m) => m.id === id);
        if (!mission) {
          // Dynamically get from MISSION_STUBS
          const stubs = require('@/data/atlas/missions').MISSION_STUBS || [];
          mission = stubs.find((m: any) => m.id === id);
        }
        return mission;
      })
      .filter(Boolean);
  }, [selectedNode]);

  const selectedPartners = useMemo(() => {
    if (!selectedNode) return [];
    return selectedNode.partnerIds
      ?.map((id) => ATLAS_PARTNERS.find((p) => p.id === id))
      .filter(Boolean) || [];
  }, [selectedNode]);

  const selectedSources = useMemo(() => {
    if (!selectedNode) return [];
    return selectedNode.sourceIds
      .map((id) => ATLAS_SOURCES.find((s) => s.id === id))
      .filter(Boolean);
  }, [selectedNode]);

  const selectedClaims = useMemo(() => {
    if (!selectedNode) return [];
    return selectedNode.claimIds
      .map((id) => ATLAS_CLAIMS.find((c) => c.id === id))
      .filter(Boolean);
  }, [selectedNode]);

  const selectedChains = useMemo(() => {
    if (!selectedNode) return [];
    return ATLAS_LIVING_SYSTEMS_CHAINS.filter((c) => c.nodeId === selectedNode.id);
  }, [selectedNode]);

  // Handlers
  const handleLayerToggle = useCallback((id: LayerId) => {
    setLayers((prev) =>
      prev.map((l) => (l.id === id ? { ...l, active: !l.active } : l))
    );
  }, []);

  const handleSelect = useCallback((id: string) => {
    setSelectedId((prev) => (prev === id ? null : id));
  }, []);

  const handleClose = useCallback(() => {
    setSelectedId(null);
  }, []);

  const panelOpen = !!selectedNode;

  return (
    <div
      className="atlas-grid-bg"
      style={{
        position: 'relative',
        width: '100vw',
        height: '100vh',
        overflow: 'hidden',
        background: '#050505',
      }}
    >
      {/* Radial vignette */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at center, transparent 40%, rgba(5,5,5,0.7) 100%)',
          pointerEvents: 'none',
          zIndex: 1,
        }}
      />

      {/* Header */}
      {!embed && (
        <AtlasHeader
          locationCount={visibleNodes.length}
          selectedName={selectedNode?.name}
        />
      )}

      {/* Globe — adjust right if panel open */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          right: panelOpen ? '340px' : 0,
          transition: 'right 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
          zIndex: 0,
        }}
      >
        <GlobeView
          nodes={visibleNodes}
          activeLayers={activeLayers}
          selectedId={selectedId}
          onSelect={handleSelect}
        />
      </div>

      {/* Layer controls */}
      <LayerControls layers={layers} onToggle={handleLayerToggle} />

      {/* Intelligence panel */}
      <IntelligencePanel
        node={selectedNode}
        missions={selectedMissions}
        partners={selectedPartners}
        sources={selectedSources}
        claims={selectedClaims}
        chains={selectedChains}
        onClose={handleClose}
      />

      {/* Bottom legend */}
      {!embed && (
        <AtlasLegend
          activeLayerCount={activeLayers.length}
          nodeCount={visibleNodes.length}
          totalNodeCount={ATLAS_NODES.length}
        />
      )}

      {/* Intro copy — top right, hide when panel open */}
      {!embed && !panelOpen && (
        <div
          style={{
            position: 'absolute',
            top: '72px',
            right: '24px',
            textAlign: 'right',
            zIndex: 10,
            pointerEvents: 'none',
          }}
        >
          <p
            style={{
              fontSize: '11px',
              color: 'rgba(255,255,255,0.25)',
              letterSpacing: '0.04em',
              lineHeight: 1.8,
            }}
          >
            Spatial intelligence interface for<br />
            living systems, threats, solutions,<br />
            missions and impact across Earth.
          </p>
        </div>
      )}

      {/* Empty state */}
      {activeLayers.length === 0 && !panelOpen && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 8,
            background: 'rgba(5,5,5,0.6)',
            backdropFilter: 'blur(4px)',
          }}
        >
          <div style={{ textAlign: 'center', maxWidth: '380px' }}>
            <p
              style={{
                fontSize: '13px',
                color: 'rgba(255,255,255,0.5)',
                lineHeight: '1.8',
                marginBottom: '16px',
              }}
            >
              No layers active. Select a layer on the left to explore the atlas.
            </p>
            <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.3)' }}>
              Try: Living Systems or Missions
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
