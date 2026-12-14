import { ArrowLeft, ArrowUpRight, Cpu, Layers, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { DEVELOPER_PROFILES, TA_MENTOR, type DeveloperProfile } from '../../data/developers';
import { ContributionOrbitGraph } from './ContributionOrbitGraph';
import { DeveloperOrbMedia } from './DeveloperOrbMedia';
import type { OrbScreenOffset } from './OrbitalUniverseStage';

interface DeveloperProfileStageProps {
  developer: DeveloperProfile;
  originOffset: OrbScreenOffset;
  reducedMotion: boolean;
  onBackToUniverse: () => void;
  onSwitchDeveloper: (developerId: string) => void;
}

const EASE_OUT_STUDIO = [0.23, 1, 0.32, 1] as const;

export function DeveloperProfileStage({
  developer,
  originOffset,
  reducedMotion,
  onBackToUniverse,
  onSwitchDeveloper,
}: DeveloperProfileStageProps) {
  return (
    <motion.section
      key={developer.id}
      className="dev-profile"
      aria-label={`${developer.fullName} developer profile`}
      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, transform: 'translateY(14px)' }}
      animate={{ opacity: 1, transform: 'translateY(0px)' }}
      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, transform: 'translateY(10px)' }}
      transition={{ duration: reducedMotion ? 0.16 : 0.34, ease: EASE_OUT_STUDIO }}
    >
      <div className="dev-profile__inner">
        {/* Top contextual back bar */}
        <div className="dev-profile__nav">
          <button
            type="button"
            className="dev-pill-btn"
            onClick={onBackToUniverse}
          >
            <ArrowLeft size={14} strokeWidth={1.9} aria-hidden="true" />
            <span>Back to Orbital Universe</span>
          </button>

          <div className="dev-profile__model-pill mono">
            <Cpu size={13} strokeWidth={1.8} aria-hidden="true" />
            <span>{developer.modelName}</span>
            <span className="dev-profile__model-sep" aria-hidden="true">
              ·
            </span>
            <span>{developer.modelSummary}</span>
          </div>
        </div>

        {/* Hero Split: Identity + Interactive Orbit Connections */}
        <div className="dev-profile__hero">
          <motion.div
            className="dev-profile__identity"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, transform: 'translateY(14px)' }}
            animate={{ opacity: 1, transform: 'translateY(0px)' }}
            transition={{
              duration: reducedMotion ? 0.15 : 0.38,
              delay: reducedMotion ? 0 : 0.12,
              ease: EASE_OUT_STUDIO,
            }}
          >
            <div className="dev-profile__eyebrow">
              <Sparkles size={12} strokeWidth={2} aria-hidden="true" />
              <span>{developer.role}</span>
            </div>

            <h1 className="dev-profile__name">{developer.fullName}</h1>
            <p className="dev-profile__intro">{developer.intro}</p>

            {/* Expertise Tags */}
            <div className="dev-profile__block">
              <h2 className="dev-profile__label">Areas of Expertise</h2>
              <div className="dev-tag-row">
                {developer.expertise.map((skill) => (
                  <span key={skill} className="dev-tag dev-tag--expertise">
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            {/* Technologies */}
            <div className="dev-profile__block">
              <h2 className="dev-profile__label">Technologies Used</h2>
              <div className="dev-tag-row">
                {developer.technologies.map((tech) => (
                  <span key={tech} className="dev-tag dev-tag--tech mono">
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            {/* Verified External Links (rendered only when verified links exist) */}
            {developer.links.length > 0 ? (
              <div className="dev-profile__block">
                <h2 className="dev-profile__label">Verified Profiles</h2>
                <div className="dev-links-row">
                  {developer.links.map((link) => (
                    <a
                      key={link.url}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="dev-ext-link"
                    >
                      <span>{link.label}</span>
                      <span className="dev-ext-link__handle mono">{link.handle}</span>
                      <ArrowUpRight size={13} strokeWidth={2} aria-hidden="true" />
                    </a>
                  ))}
                </div>
              </div>
            ) : null}
          </motion.div>

          {/* Interactive Orbit Connections Visualization */}
          <motion.div
            className="dev-profile__orbit-card"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, transform: 'scale(0.96)' }}
            animate={{ opacity: 1, transform: 'scale(1)' }}
            transition={{
              duration: reducedMotion ? 0.15 : 0.42,
              delay: reducedMotion ? 0 : 0.08,
              ease: EASE_OUT_STUDIO,
            }}
          >
            <div className="dev-profile__orbit-header">
              <span className="dev-profile__label">Orbit Connections</span>
              <span className="dev-profile__orbit-sub">Hover or select a node to inspect</span>
            </div>

            <ContributionOrbitGraph
              developer={developer}
              originOffset={originOffset}
              reducedMotion={reducedMotion}
            />
          </motion.div>
        </div>

        {/* Verified Contributions Grid */}
        <motion.div
          className="dev-profile__contributions"
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, transform: 'translateY(16px)' }}
          animate={{ opacity: 1, transform: 'translateY(0px)' }}
          transition={{
            duration: reducedMotion ? 0.15 : 0.4,
            delay: reducedMotion ? 0 : 0.24,
            ease: EASE_OUT_STUDIO,
          }}
        >
          <div className="dev-profile__section-head">
            <Layers size={14} strokeWidth={1.9} aria-hidden="true" />
            <h2 className="dev-profile__label">
              {developer.isTa
                ? 'Discussion & Evaluation Focus'
                : 'Verified Contributions to Sentiment Studio'}
            </h2>
          </div>

          <div className="dev-contrib-grid">
            {developer.contributions.map((item, idx) => (
              <motion.article
                key={item.id}
                className="dev-contrib-card"
                initial={
                  reducedMotion ? { opacity: 0 } : { opacity: 0, transform: 'translateY(12px)' }
                }
                animate={{ opacity: 1, transform: 'translateY(0px)' }}
                transition={{
                  duration: reducedMotion ? 0.14 : 0.34,
                  delay: reducedMotion ? 0 : 0.28 + idx * 0.055,
                  ease: EASE_OUT_STUDIO,
                }}
              >
                <span className="dev-contrib-card__category">{item.category}</span>
                <h3 className="dev-contrib-card__title">{item.title}</h3>
                <p className="dev-contrib-card__desc">{item.description}</p>
                <p className="dev-contrib-card__evidence mono">{item.evidence}</p>
              </motion.article>
            ))}
          </div>
        </motion.div>

        {/* Teammate Orbit Switcher */}
        <nav className="dev-profile__switcher" aria-label="Switch developer profile">
          <span className="dev-profile__switcher-label">Explore another orbit</span>
          <div className="dev-profile__switcher-pills">
            {[TA_MENTOR, ...DEVELOPER_PROFILES].map((member) => {
              const isCurrent = member.id === developer.id;
              return (
                <button
                  key={member.id}
                  type="button"
                  className={`dev-switch-pill${isCurrent ? ' dev-switch-pill--active' : ''}`}
                  aria-current={isCurrent ? 'page' : undefined}
                  onClick={() => {
                    if (!isCurrent) onSwitchDeveloper(member.id);
                  }}
                >
                  <span className="dev-switch-pill__initial" aria-hidden="true">
                    <DeveloperOrbMedia
                      photoUrl={member.photoUrl}
                      initial={member.initial}
                      alt=""
                      imgClassName="dev-switch-pill__photo"
                      initialClassName="dev-switch-pill__initial-char"
                    />
                  </span>
                  <span>{member.shortName}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </motion.section>
  );
}
