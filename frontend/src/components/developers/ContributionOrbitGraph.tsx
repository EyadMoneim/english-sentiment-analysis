import { useState } from 'react';
import { motion } from 'motion/react';
import type { DeveloperProfile, OrbitContributionNode } from '../../data/developers';
import { DeveloperOrbMedia } from './DeveloperOrbMedia';
import type { OrbScreenOffset } from './OrbitalUniverseStage';

interface ContributionOrbitGraphProps {
  developer: DeveloperProfile;
  originOffset: OrbScreenOffset;
  reducedMotion: boolean;
}

interface ProjectedNode {
  node: OrbitContributionNode;
  x: number;
  y: number;
  pathD: string;
}

const VIEW_W = 540;
const VIEW_H = 360;
const CX = VIEW_W / 2;
const CY = VIEW_H / 2;
const ORBIT_RX = 166;
const ORBIT_RY = 112;

function projectNodes(nodes: readonly OrbitContributionNode[]): ProjectedNode[] {
  return nodes.map((node) => {
    const rad = (node.angleDeg * Math.PI) / 180;
    const x = CX + Math.cos(rad) * ORBIT_RX * node.radiusScale;
    const y = CY + Math.sin(rad) * ORBIT_RY * node.radiusScale;

    // Gentle quadratic curve perpendicular to radial axis for refined orbital tension
    const midX = (CX + x) / 2;
    const midY = (CY + y) / 2;
    const dx = x - CX;
    const dy = y - CY;
    const len = Math.hypot(dx, dy) || 1;
    const curveOffset = y < CY ? -18 : 18;
    const ctrlX = midX + (-dy / len) * curveOffset;
    const ctrlY = midY + (dx / len) * curveOffset;

    return {
      node,
      x,
      y,
      pathD: `M ${CX} ${CY} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`,
    };
  });
}

export function ContributionOrbitGraph({
  developer,
  originOffset,
  reducedMotion,
}: ContributionOrbitGraphProps) {
  const [activeNodeId, setActiveNodeId] = useState<string | null>(
    developer.orbitNodes[0]?.id ?? null,
  );
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

  const projected = projectNodes(developer.orbitNodes);
  const inspectedId = hoveredNodeId ?? activeNodeId ?? developer.orbitNodes[0]?.id ?? null;
  const inspectedNode =
    developer.orbitNodes.find((n) => n.id === inspectedId) ?? developer.orbitNodes[0] ?? null;

  // Clamp entry glide delta so the selected orb visibly flies in from its orbital direction without teleporting offscreen
  const clampedStartX = Math.max(-220, Math.min(220, originOffset.x * 0.65));
  const clampedStartY = Math.max(-160, Math.min(160, originOffset.y * 0.65));

  return (
    <div className={`orbit-graph${reducedMotion ? ' orbit-graph--reduced' : ''}`}>
      <div className="orbit-graph__canvas">
        {/* SVG Connections & Animated Purple Energy Pulses */}
        <svg
          className="orbit-graph__svg"
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          preserveAspectRatio="xMidYMid meet"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`beam-grad-${developer.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(var(--accent-purple-rgb), 0.15)" />
              <stop offset="50%" stopColor="rgba(var(--accent-purple-rgb), 0.92)" />
              <stop offset="100%" stopColor="rgba(var(--accent-purple-rgb), 0.25)" />
            </linearGradient>
          </defs>

          {/* Subtle reference halo rings */}
          <ellipse
            className="orbit-graph__guide-ring"
            cx={CX}
            cy={CY}
            rx={ORBIT_RX}
            ry={ORBIT_RY}
          />
          <ellipse
            className="orbit-graph__guide-ring orbit-graph__guide-ring--inner"
            cx={CX}
            cy={CY}
            rx={ORBIT_RX * 0.54}
            ry={ORBIT_RY * 0.54}
          />

          {projected.map(({ node, pathD }, idx) => {
            const isHighlighted = inspectedId === node.id;
            return (
              <g key={node.id} className="orbit-graph__connection">
                <path
                  d={pathD}
                  className={`orbit-graph__beam-base${isHighlighted ? ' orbit-graph__beam-base--active' : ''}`}
                />
                {!reducedMotion ? (
                  <path
                    d={pathD}
                    pathLength={100}
                    stroke={`url(#beam-grad-${developer.id})`}
                    className={`orbit-graph__beam-pulse${isHighlighted ? ' orbit-graph__beam-pulse--active' : ''}`}
                    style={{ animationDelay: `${idx * 0.55}s` }}
                  />
                ) : null}
              </g>
            );
          })}
        </svg>

        {/* Central Expanded Selected Developer Orb */}
        <motion.div
          key={`hero-orb-${developer.id}`}
          className="orbit-graph__center-orb"
          style={
            {
              '--dev-glow-rgb': developer.orbit.glowHue,
              '--dev-rim-tint': developer.orbit.rimTint,
            } as React.CSSProperties
          }
          initial={
            reducedMotion
              ? { opacity: 0.9 }
              : {
                  transform: `translate(-50%, -50%) translate3d(${clampedStartX}px, ${clampedStartY}px, 0) scale(0.62)`,
                  opacity: 0.72,
                }
          }
          animate={{
            transform: 'translate(-50%, -50%) translate3d(0px, 0px, 0) scale(1)',
            opacity: 1,
          }}
          transition={
            reducedMotion
              ? { duration: 0.16 }
              : { type: 'spring', duration: 0.58, bounce: 0.16 }
          }
        >
          <span className="profile-orb__aura" aria-hidden="true" />
          <span className="profile-orb__ring" aria-hidden="true">
            <span className="profile-orb__ring-dot" />
          </span>
          <span
            className={`profile-orb__sphere${developer.photoUrl ? ' profile-orb__sphere--photo' : ''}`}
            aria-hidden="true"
          >
            <DeveloperOrbMedia
              photoUrl={developer.photoUrl}
              initial={developer.initial}
              alt={developer.fullName}
              imgClassName="profile-orb__photo"
              initialClassName="profile-orb__initial"
            />
            <span className="profile-orb__specular" />
            <span className="profile-orb__core-glow" />
          </span>
        </motion.div>

        {/* Connected Contribution Satellite Nodes */}
        {projected.map(({ node, x, y }, index) => {
          const isHighlighted = inspectedId === node.id;
          const leftPct = (x / VIEW_W) * 100;
          const topPct = (y / VIEW_H) * 100;
          const alignClass =
            x < CX - 20
              ? 'orbit-node--left'
              : x > CX + 20
                ? 'orbit-node--right'
                : 'orbit-node--center';

          return (
            <motion.button
              key={node.id}
              type="button"
              className={`orbit-node ${alignClass}${isHighlighted ? ' orbit-node--active' : ''}`}
              style={{
                left: `${leftPct.toFixed(2)}%`,
                top: `${topPct.toFixed(2)}%`,
              }}
              initial={
                reducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, transform: 'translate(-50%, -50%) scale(0.84)' }
              }
              animate={{
                opacity: 1,
                transform: 'translate(-50%, -50%) scale(1)',
              }}
              whileHover={
                reducedMotion
                  ? undefined
                  : { transform: 'translate(-50%, -50%) scale(1.05)' }
              }
              transition={
                reducedMotion
                  ? { duration: 0.15 }
                  : {
                      duration: 0.34,
                      delay: 0.16 + index * 0.055,
                      ease: [0.23, 1, 0.32, 1],
                    }
              }
              aria-pressed={isHighlighted}
              onPointerEnter={(e) => {
                if (e.pointerType === 'touch') return;
                setHoveredNodeId(node.id);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === 'touch') return;
                setHoveredNodeId((prev) => (prev === node.id ? null : prev));
              }}
              onFocus={() => setActiveNodeId(node.id)}
              onClick={() => setActiveNodeId(node.id)}
            >
              <span className="orbit-node__dot" aria-hidden="true">
                <span className="orbit-node__pulse" />
              </span>
              <span className="orbit-node__label">{node.label}</span>
            </motion.button>
          );
        })}
      </div>

      {/* Live Connected Node Detail Readout */}
      {inspectedNode ? (
        <div className="orbit-graph__detail" role="region" aria-live="polite">
          <div className="orbit-graph__detail-top">
            <span className="orbit-graph__detail-category">{inspectedNode.category}</span>
            {inspectedNode.metric ? (
              <span className="orbit-graph__detail-metric mono">{inspectedNode.metric}</span>
            ) : null}
          </div>
          <h3 className="orbit-graph__detail-title">{inspectedNode.label}</h3>
          <p className="orbit-graph__detail-desc">{inspectedNode.description}</p>
        </div>
      ) : null}
    </div>
  );
}
