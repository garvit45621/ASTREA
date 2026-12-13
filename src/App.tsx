import { useState, useEffect } from 'react';
import { HeaderBar } from './components/common/HeaderBar';
import { RibbonBadge } from './components/common/RibbonBadge';
import { WashiTag } from './components/common/WashiTag';
import { InfoCard } from './components/common/InfoCard';
import { PolaroidCard } from './components/common/PolaroidCard';
import { AccordionFAQ } from './components/common/AccordionFAQ';
import { CarouselSpine } from './components/common/CarouselSpine';
import { TacticalTopBar } from './components/console/TacticalTopBar';
import { TimeController } from './components/console/TimeController';
import { AtRiskTable } from './components/console/AtRiskTable';
import { SatelliteBriefCard } from './components/console/SatelliteBriefCard';
import { FleetTriagePanel } from './components/console/FleetTriagePanel';
import { AskAstreaCopilot } from './components/console/AskAstreaCopilot';
import { CustomEventModal } from './components/console/CustomEventModal';
import { EvaluationView } from './components/evaluation/EvaluationView';
import { EarthDebrisGlobe } from './components/3d/EarthDebrisGlobe';
import { GroundTrackMap } from './components/console/GroundTrackMap';
import { ISSThreatRadar } from './components/features/ISSThreatRadar';
import { OrbitalDecayHeatmap } from './components/features/OrbitalDecayHeatmap';
import { LaserBroomSandbox } from './components/features/LaserBroomSandbox';
import { ModulesDeckView } from './components/features/ModulesDeckView';
import { ScenarioLabView } from './components/scenario-lab/ScenarioLabView';
import { HistoricalAnalytics } from './components/features/HistoricalAnalytics';
import { EarlyWarningsPanel } from './components/console/EarlyWarningsPanel';
import { ModelCardModal } from './components/console/ModelCardModal';
import { WhyRiskModal } from './components/console/WhyRiskModal';
import { ObjectRiskResponse } from './services/mlApi';
import { BreakupHero } from './components/landing/BreakupHero';
import { problemContent, featuresContent } from './content/copy';
import { faqList } from './content/faq';
import {
  fetchEvents,
  executeRun,
  fetchRankings,
  fetchBrief,
  deleteCustomEvent,
  BreakupEvent,
  RunMetadata,
  SatelliteRiskScore,
  PlainLanguageBrief
} from './services/api';

const REMOVED_CUSTOM_STORAGE_KEY = 'astrea_removed_custom_events';

function readRemovedCustomIds(): Set<string> {
  try {
    const raw = window.localStorage.getItem(REMOVED_CUSTOM_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed) : new Set();
  } catch {
    return new Set();
  }
}

function saveRemovedCustomId(eventId: string) {
  try {
    const existing = readRemovedCustomIds();
    existing.add(eventId);
    window.localStorage.setItem(REMOVED_CUSTOM_STORAGE_KEY, JSON.stringify([...existing]));
  } catch {
    // ignore storage quota errors
  }
}

export function App() {
  // Navigation Section: 'hero' | 'problem' | 'features' | 'console' | 'evaluation' | 'method'
  const [activeSection, setActiveSection] = useState(() => {
    if (typeof window !== 'undefined') {
      const param = new URLSearchParams(window.location.search).get('tab');
      if (param) return param;
    }
    return 'hero';
  });

  // Console Stage View Mode: '3d' real globe | '2d' ground track map
  const [consoleViewMode, setConsoleViewMode] = useState<'3d' | '2d'>('3d');

  // Events & Runs State
  const [events, setEvents] = useState<BreakupEvent[]>([]);
  const [selectedEventId, setSelectedEventId] = useState('cosmos-1408');
  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const [isDeletingEvent, setIsDeletingEvent] = useState(false);

  // Independent Tactical Feature Modals
  const [isThreatRadarOpen, setIsThreatRadarOpen] = useState(false);
  const [isDecayHeatmapOpen, setIsDecayHeatmapOpen] = useState(false);
  const [isLaserBroomOpen, setIsLaserBroomOpen] = useState(false);
  const [isModelCardOpen, setIsModelCardOpen] = useState(false);
  const [whyInspectTarget, setWhyInspectTarget] = useState<ObjectRiskResponse | null>(null);
  const [globeFocusedTarget, setGlobeFocusedTarget] = useState<{ norad_id: number; name: string; trigger: number } | null>(null);

  // Pipeline Run State
  const [isRunning, setIsRunning] = useState(false);
  const [latestRun, setLatestRun] = useState<RunMetadata | null>(null);
  const [rankings, setRankings] = useState<SatelliteRiskScore[]>([]);
  const [selectedNoradId, setSelectedNoradId] = useState<number | null>(null);
  const [selectedBrief, setSelectedBrief] = useState<PlainLanguageBrief | null>(null);
  const [briefLoading, setBriefLoading] = useState(false);

  // Simulation Clock
  const [currentHours, setCurrentHours] = useState(24.0); // Start at Day 1
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMultiplier, setSpeedMultiplier] = useState(1);

  // Interactive Carousel Spine index for features
  const [carouselIndex, setCarouselIndex] = useState(0);

  // Load events on initial mount
  useEffect(() => {
    fetchEvents().then((evs) => {
      const removedIds = readRemovedCustomIds();
      // Deduplicate by ID and name so dropdown never displays duplicate entries
      const uniqueEvents = evs.filter(
        (ev, idx, arr) =>
          !removedIds.has(ev.id) &&
          idx === arr.findIndex((e) => e.id === ev.id || (e.is_custom && e.name.trim().toUpperCase() === ev.name.trim().toUpperCase()))
      );
      setEvents(uniqueEvents);
      if (uniqueEvents.length > 0 && (!selectedEventId || !uniqueEvents.some((e) => e.id === selectedEventId))) {
        setSelectedEventId(uniqueEvents[0].id);
      }
    });
  }, []);

  // When a satellite is selected, load its brief from backend only if it is in the active run rankings
  useEffect(() => {
    if (!latestRun || !selectedNoradId) {
      setSelectedBrief(null);
      return;
    }
    const inActiveRun = rankings.some((r) => r.norad_id === selectedNoradId);
    if (!inActiveRun) {
      setSelectedBrief(null);
      return;
    }
    setBriefLoading(true);
    fetchBrief(latestRun.run_id, selectedNoradId)
      .then((brief) => {
        setSelectedBrief(brief);
      })
      .catch((err) => {
        console.warn("Could not fetch brief:", err);
      })
      .finally(() => {
        setBriefLoading(false);
      });
  }, [selectedNoradId, latestRun, rankings]);

  // Execute Pipeline Run Handler
  const handleRunPipeline = async () => {
    setIsRunning(true);
    try {
      const meta = await executeRun(selectedEventId, 500, 5, 25.0);
      setLatestRun(meta);
      const ranks = await fetchRankings(meta.run_id);
      setRankings(ranks);
      if (ranks.length > 0) {
        setSelectedNoradId(ranks[0].norad_id);
      }
    } catch (err: any) {
      console.error("Pipeline run error:", err);
      alert(`Simulation failed: ${err.message || 'Unknown error'}`);
    } finally {
      setIsRunning(false);
    }
  };

  // Remove Custom Breakup Event Handler
  const handleDeleteCustomEvent = async (eventId: string) => {
    const target = events.find((e) => e.id === eventId);
    if (!target || !target.is_custom) return;

    setIsDeletingEvent(true);
    try {
      await deleteCustomEvent(eventId);
      saveRemovedCustomId(eventId);
      const remaining = events.filter((e) => e.id !== eventId);
      setEvents(remaining);
      if (selectedEventId === eventId) {
        setSelectedEventId(remaining[0]?.id || 'cosmos-1408');
      }
      if (latestRun?.event_id === eventId) {
        setLatestRun(null);
        setRankings([]);
        setSelectedNoradId(null);
        setSelectedBrief(null);
      }
    } catch (err: any) {
      console.error("Failed to remove custom breakup:", err);
      alert(`Failed to remove custom breakup: ${err.message || 'Unknown error'}`);
    } finally {
      setIsDeletingEvent(false);
    }
  };

  const selectedEvent = events.find((e) => e.id === selectedEventId) || events[0];
  const eventIndex = selectedEventId === "fengyun-1c" ? 1 : 0;
  const timeDay = currentHours / 24.0;

  return (
    <div className="relative min-h-screen bg-[#070B16] text-[#F4F1EA] selection:bg-[#D95247] overflow-x-hidden font-body flex flex-col justify-between">
      {/* 4% Noise Overlay */}
      <div className="noise-overlay" />

      {/* Signature Fold Line Header Bar with Spring-Loaded Paper Tabs */}
      <HeaderBar
        activeSection={activeSection}
        onSelectTab={setActiveSection}
        onCtaClick={() => setActiveSection('console')}
      />

      {/* Main Content Area based on Active Tab */}
      <div className="pt-20 pb-24 flex-1 flex flex-col">
        {/* ----------------- 00: HERO (BREAKUP LANDING PAGE) ----------------- */}
        {activeSection === 'hero' && (
          <BreakupHero onEnterConsole={() => setActiveSection('console')} />
        )}

        {/* ----------------- 01: THE GAP (PROBLEM) ----------------- */}
        {activeSection === 'problem' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 w-full">
            <div className="mb-8">
              <RibbonBadge number={problemContent.ribbonNumber} label={problemContent.ribbonLabel} tilt={-3.0} />
              <h2 className="font-display font-extrabold text-3xl sm:text-5xl text-[#F4F1EA] tracking-tight mt-4">
                {problemContent.headlinePrefix}
                <span className="text-[#D95247]">{problemContent.headlineAccent}</span>
              </h2>
              <p className="text-[#A9AEBB] text-base sm:text-lg max-w-3xl mt-3 leading-relaxed">
                {problemContent.bodyProblem}
              </p>
            </div>

            {/* Washi Chips */}
            <div className="flex flex-wrap gap-2.5 mb-10">
              {problemContent.chips.map((chip, idx) => (
                <WashiTag key={chip} label={chip} tilt={(idx % 3) - 1.2} />
              ))}
            </div>

            {/* 2-Column Split: Info Card with Connector + Detailed Comparison */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5">
                <InfoCard
                  tabTitle={problemContent.cardBadge}
                  counter={problemContent.cardStepCounter}
                  metaHeading="END-TO-END PIPELINE"
                  mainTitle={problemContent.cardTitle}
                  description="Validated against historical breakups with a simple baseline rule."
                  bullets={problemContent.cardBullets}
                  statLine={problemContent.cardStatLine}
                  showConnector={true}
                />
              </div>

              <div className="lg:col-span-7 space-y-6">
                <div className="bg-[#0B1426] border border-[#1B273D] p-6 rounded-sm shadow-[0_12px_30px_rgba(0,0,0,0.5)]">
                  <h3 className="font-mono text-xs uppercase tracking-widest text-[#DCAC58] font-bold mb-2">
                    {problemContent.howDifferentHeading}
                  </h3>
                  <p className="text-sm text-[#A9AEBB] leading-relaxed mb-4">
                    {problemContent.howDifferentBody}
                  </p>
                  <div className="border-t border-[#1B273D] pt-4">
                    <h4 className="font-mono text-xs uppercase tracking-widest text-[#5E9E6B] font-bold mb-1">
                      {problemContent.howSolvesHeading}
                    </h4>
                    <p className="text-sm text-[#A9AEBB] leading-relaxed">
                      {problemContent.howSolvesBody}
                    </p>
                  </div>
                </div>

                <div className="bg-[#0B1426] border border-[#1B273D] p-6 rounded-sm shadow-[0_12px_30px_rgba(0,0,0,0.5)]">
                  <h3 className="font-mono text-xs uppercase tracking-widest text-[#D95247] font-bold mb-2">
                    {problemContent.uspHeading}
                  </h3>
                  <p className="text-sm text-[#A9AEBB] leading-relaxed">
                    {problemContent.uspBody}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ----------------- 02: FEATURES (POLAROIDS) ----------------- */}
        {activeSection === 'features' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 w-full">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <RibbonBadge number="02" label="CORE CAPABILITIES" tilt={2.0} />
                <h2 className="font-display font-extrabold text-3xl sm:text-5xl text-[#F4F1EA] tracking-tight mt-4">
                  Six core capabilities, <span className="text-[#D95247]">folded into code.</span>
                </h2>
                <p className="text-[#A9AEBB] text-sm sm:text-base max-w-2xl mt-2">
                  Each phase of the pipeline operates independently with open standards, from live CelesTrak ingest to deterministic operational brief generation.
                </p>
              </div>

              {/* Carousel Spine Selector */}
              <div className="hidden sm:block">
                <CarouselSpine
                  total={5}
                  current={carouselIndex}
                  onPrev={() => setCarouselIndex((i) => (i === 0 ? 4 : i - 1))}
                  onNext={() => setCarouselIndex((i) => (i === 4 ? 0 : i + 1))}
                  onSelectIndex={setCarouselIndex}
                />
              </div>
            </div>

            {/* 6 Feature Polaroid Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 justify-items-center">
              {featuresContent.map((feat) => (
                <PolaroidCard
                  key={feat.id}
                  stepNumber={feat.stepNumber}
                  tag={feat.tag}
                  tagColor={feat.tagColor}
                  title={feat.title}
                  meta={feat.meta}
                  description={feat.description}
                  tilt={feat.tilt}
                />
              ))}
            </div>
          </div>
        )}

        {/* ----------------- 03: CONSOLE (LIVE TOOL) ----------------- */}
        {activeSection === 'console' && (
          <div className="flex-1 flex flex-col">
            {/* Tactical Mission Top Bar */}
            <TacticalTopBar
              events={events}
              selectedEventId={selectedEventId}
              onSelectEvent={setSelectedEventId}
              onOpenCustomModal={() => setIsCustomModalOpen(true)}
              onDeleteCustomEvent={handleDeleteCustomEvent}
              onRunPipeline={handleRunPipeline}
              isRunning={isRunning}
              isDeletingEvent={isDeletingEvent}
              runDurationSeconds={latestRun?.duration_seconds ?? null}
              modelName={latestRun?.model_used ?? "NASA SBM 2001"}
              isStandin={latestRun?.is_standin ?? false}
            />

            {/* Mandatory Transparency Banner */}
            <div className="bg-[#121E33] border-b border-[#1D2E4A] py-1 px-4 text-center">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#A9AEBB]">
                DATA: CELESTRAK GP (TLE) · MODEL: NASA SBM · PROPAGATION: SGP4 ·
                <span className="text-[#D95247] font-bold ml-1">
                  NOT FOR OPERATIONAL DECISION-MAKING
                </span>
              </p>
            </div>

            {/* Primary Mission Grid: Globe (Left/Center) + Telemetry & Briefs (Right) */}
            <div className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left 7 Columns: 3D Globe / 2D Ground Track + Event Context */}
              <div className="lg:col-span-7 flex flex-col space-y-4">
                <div className="bg-[#081224]/85 backdrop-blur-xl border border-white/10 rounded-xl p-4 sm:p-5 shadow-[0_20px_50px_rgba(0,0,0,0.7)] relative">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3 border-b border-white/[0.06] pb-2.5">
                    <span className="font-mono text-xs font-bold text-[#F8FAFC] flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#10B981] shadow-[0_0_8px_#10B981] animate-pulse" />
                      {consoleViewMode === '3d'
                        ? `3D ORBITAL DISPERSION // ${selectedEvent?.name}`
                        : `2D GROUND TRACK & SWATH // ${rankings.find((r) => r.norad_id === selectedNoradId)?.name || 'ACTIVE SATELLITE'}`}
                    </span>

                    {/* View Switcher & Modular Features Toolbar */}
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Modular Feature Quick Access Pills */}
                      <div className="flex items-center gap-1.5 font-mono text-[10px]">
                        <button
                          onClick={() => setIsModelCardOpen(true)}
                          title="Inspect ML Model Card, PR-AUC, Recall@Top5% and Limitations"
                          className="px-2.5 py-1 bg-[#101D36] hover:bg-[#162A4E] border border-[#10B981]/40 text-[#10B981] font-bold uppercase rounded-xs transition-colors cursor-pointer flex items-center gap-1 shadow-xs"
                        >
                          <span>MODEL CARD</span>
                        </button>

                        <button
                          onClick={() => setActiveSection('scenario-lab')}
                          title="Open Interactive Breakup Scenario Lab"
                          className="px-2.5 py-1 bg-[#101D36] hover:bg-[#162A4E] border border-[#E5AC44]/40 text-[#E5AC44] font-bold uppercase rounded-xs transition-colors cursor-pointer flex items-center gap-1 shadow-xs"
                        >
                          <span>SCENARIO LAB</span>
                        </button>

                        <button
                          onClick={() => setIsThreatRadarOpen(true)}
                          title="Open Human Spaceflight Threat Radar (ISS & CSS)"
                          className="px-2.5 py-1 bg-[#101D36] hover:bg-[#162A4E] border border-white/15 text-[#E23821] font-bold uppercase rounded-xs transition-colors cursor-pointer flex items-center gap-1 shadow-xs"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-[#E23821] animate-ping" />
                          <span>CREW RADAR</span>
                        </button>

                        <button
                          onClick={() => setIsDecayHeatmapOpen(true)}
                          title="Open Atmospheric Re-entry Lifespan Heatmap"
                          className="px-2.5 py-1 bg-[#101D36] hover:bg-[#162A4E] border border-white/15 text-[#E5AC44] font-bold uppercase rounded-xs transition-colors cursor-pointer flex items-center gap-1 shadow-xs"
                        >
                          <span>RE-ENTRY</span>
                        </button>

                        <button
                          onClick={() => setIsLaserBroomOpen(true)}
                          title="Open Active Debris Removal Laser Broom Sandbox"
                          className="px-2.5 py-1 bg-[#101D36] hover:bg-[#162A4E] border border-white/15 text-[#38bdf8] font-bold uppercase rounded-xs transition-colors cursor-pointer flex items-center gap-1 shadow-xs"
                        >
                          <span>LASER ADR</span>
                        </button>
                      </div>

                      {/* 3D Real Globe vs 2D Ground Track Switcher */}
                      <div className="flex items-center gap-1 bg-[#050B16] p-1 rounded-sm border border-white/10 text-[10px] font-mono shadow-inner">
                        <button
                          onClick={() => setConsoleViewMode('3d')}
                          className={`px-3 py-1 rounded-xs cursor-pointer transition-all ${
                            consoleViewMode === '3d'
                              ? 'bg-gradient-to-r from-[#D95247] to-[#E23821] text-white font-bold shadow-[0_0_12px_rgba(226,56,33,0.5)]'
                              : 'text-[#94A3B8] hover:text-white hover:bg-white/5'
                          }`}
                        >
                          🌍 3D GLOBE
                        </button>
                        <button
                          onClick={() => setConsoleViewMode('2d')}
                          className={`px-3 py-1 rounded-xs cursor-pointer transition-all ${
                            consoleViewMode === '2d'
                              ? 'bg-gradient-to-r from-[#0284c7] to-[#38bdf8] text-[#070B16] font-bold shadow-[0_0_12px_rgba(56,189,248,0.5)]'
                              : 'text-[#94A3B8] hover:text-white hover:bg-white/5'
                          }`}
                        >
                          🗺️ 2D TRACK
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="w-full h-[400px] sm:h-[480px] rounded-lg overflow-hidden border border-white/5">
                    {consoleViewMode === '3d' ? (
                      <EarthDebrisGlobe
                        eventIndex={eventIndex}
                        timeDay={timeDay}
                        focusedTarget={globeFocusedTarget}
                      />
                    ) : (
                      <GroundTrackMap
                        timeDay={timeDay}
                        eventIndex={eventIndex}
                        selectedSatelliteName={rankings.find((r) => r.norad_id === selectedNoradId)?.name}
                        selectedNoradId={selectedNoradId}
                      />
                    )}
                  </div>

                  {consoleViewMode === '3d' && (
                    <div className="absolute bottom-7 left-7 font-mono text-[10px] text-[#94A3B8] bg-[#060D1E]/85 backdrop-blur-xl p-3 rounded-sm border border-white/10 space-y-1 shadow-[0_4px_16px_rgba(0,0,0,0.5)] pointer-events-none">
                      <p>SIMULATED SHARDS: <span className="text-[#F8FAFC] font-bold">{latestRun ? latestRun.fragment_count : 1500}</span></p>
                      <p>ALTITUDE: <span className="text-[#E5AC44] font-bold">{selectedEvent?.altitude_km} km SSO</span></p>
                      <p>INCLINATION: <span className="text-[#38bdf8] font-bold">{selectedEvent?.inclination_deg}°</span></p>
                    </div>
                  )}
                </div>

                {/* Event Description Context Card */}
                <div className="bg-[#081224]/85 backdrop-blur-xl border border-white/10 p-4 rounded-xl shadow-lg flex items-start justify-between gap-4">
                  <div>
                    <span className="font-mono text-[10px] text-[#E5AC44] uppercase tracking-wider block mb-1 font-bold flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#E5AC44]" />
                      ACTIVE BREAKUP EVENT CONTEXT
                    </span>
                    <p className="text-xs text-[#94A3B8] leading-relaxed">
                      {selectedEvent?.description}
                    </p>
                  </div>
                  <div className="flex-shrink-0 text-right font-mono text-[10px] text-[#64748B] bg-white/[0.03] p-2 rounded-sm border border-white/5">
                    <p>EPOCH: <span className="text-[#94A3B8]">{selectedEvent?.epoch_utc}</span></p>
                    <p>MASS: <span className="text-[#94A3B8]">{selectedEvent?.estimated_mass_kg} kg</span></p>
                  </div>
                </div>

                {/* ML TLE Anomaly Early Warnings Panel (Top 10 sorted by anomaly_score) */}
                <EarlyWarningsPanel
                  selectedNoradId={selectedNoradId}
                  onFocusOnGlobe={(noradId, name) => {
                    setSelectedNoradId(noradId);
                    setConsoleViewMode('3d');
                    setGlobeFocusedTarget({ norad_id: noradId, name, trigger: Date.now() });
                  }}
                  onInspectWhy={(obj) => setWhyInspectTarget(obj)}
                />
              </div>

              {/* Right 5 Columns: Ranked At-Risk Satellites Table + Operational Brief + Fleet Triage */}
              <div className="lg:col-span-5 flex flex-col space-y-4">
                <AtRiskTable
                  rankings={rankings}
                  selectedNoradId={selectedNoradId}
                  onSelectSatellite={setSelectedNoradId}
                  baselineThresholdKm={25.0}
                  eventName={selectedEvent?.name}
                />

                <SatelliteBriefCard
                  brief={selectedBrief}
                  loading={briefLoading}
                  runId={latestRun?.run_id}
                  onJumpToBurnTime={(burnHours) => setCurrentHours(burnHours)}
                />

                <FleetTriagePanel
                  runId={latestRun?.run_id}
                  onJumpToBurnTime={(burnHours) => setCurrentHours(burnHours)}
                  baselineThresholdKm={25.0}
                />
              </div>
            </div>

            {/* Bottom Time Scrubber */}
            <div className="sticky bottom-0 left-0 right-0 z-40 mt-auto">
              <TimeController
                currentHours={currentHours}
                maxHours={120}
                isPlaying={isPlaying}
                speedMultiplier={speedMultiplier}
                onSeek={setCurrentHours}
                onTogglePlay={() => setIsPlaying(!isPlaying)}
                onSetSpeed={setSpeedMultiplier}
                epochUtc={selectedEvent?.epoch_utc}
              />
            </div>

            {/* Ask Astrea Copilot Floating Button & Docked Panel */}
            <AskAstreaCopilot
              eventId={selectedEventId}
              onSelectSatellite={(noradId) => setSelectedNoradId(noradId)}
              onSeekTime={(hours) => setCurrentHours(hours)}
              onSwitchEvent={(evId) => setSelectedEventId(evId)}
              onOpenPanel={(name) => {
                const n = name.toLowerCase();
                if (n.includes('radar') || n.includes('crew')) setIsThreatRadarOpen(true);
                else if (n.includes('decay') || n.includes('reentry')) setIsDecayHeatmapOpen(true);
                else if (n.includes('laser')) setIsLaserBroomOpen(true);
              }}
            />
          </div>
        )}

        {/* ----------------- 04: INTERACTIVE SCENARIO LAB ----------------- */}
        {activeSection === 'scenario-lab' && (
          <ScenarioLabView
            onOpenConsole={() => setActiveSection('console')}
          />
        )}

        {/* ----------------- 07: HISTORICAL ANALYTICS ----------------- */}
        {activeSection === 'historical' && (
          <HistoricalAnalytics />
        )}

        {/* ----------------- 05: EVALUATION & BENCHMARKS ----------------- */}
        {activeSection === 'evaluation' && (
          <EvaluationView
            onBackToConsole={() => setActiveSection('console')}
            hasExecutedRun={latestRun !== null}
            latestRunId={latestRun?.run_id}
            baselineThresholdKm={25.0}
          />
        )}

        {/* ----------------- 06: METHOD & FAQ ----------------- */}
        {activeSection === 'method' && (
          <div className="max-w-5xl mx-auto px-4 sm:px-8 py-8 w-full">
            <div className="mb-8 text-center">
              <RibbonBadge number="06" label="ASTRODYNAMICS & METHOD" tilt={-2.0} />
              <h2 className="font-display font-extrabold text-3xl sm:text-5xl text-[#F4F1EA] tracking-tight mt-4">
                Methodology & <span className="text-[#D95247]">Technical Questions</span>
              </h2>
              <p className="text-[#A9AEBB] text-sm sm:text-base max-w-2xl mx-auto mt-2">
                Detailed documentation on our Cartesian-to-SGP4 conversion, cKDTree proximity screening, and baseline comparison rules.
              </p>
            </div>

            <div className="flex justify-center">
              <AccordionFAQ items={faqList} />
            </div>
          </div>
        )}
      </div>

      {/* Custom Event Definition Modal */}
      <CustomEventModal
        isOpen={isCustomModalOpen}
        onClose={() => setIsCustomModalOpen(false)}
        onEventCreated={(newEv) => {
          setEvents((prev) => [...prev, newEv]);
          setSelectedEventId(newEv.id);
        }}
        customEvents={events.filter((e) => e.is_custom)}
        onDeleteCustomEvent={handleDeleteCustomEvent}
        isDeletingEvent={isDeletingEvent}
      />

      {/* Feature 1: Human Spaceflight Threat Radar Modal (ISS & Tiangong) */}
      <ISSThreatRadar
        isOpen={isThreatRadarOpen}
        onClose={() => setIsThreatRadarOpen(false)}
        timeHours={currentHours}
        eventAltitudeKm={selectedEvent?.altitude_km || 485}
        eventName={selectedEvent?.name || 'Cosmos 1408'}
      />

      {/* Feature 5: Orbital Decay & Atmospheric Re-entry Heatmap Modal */}
      <OrbitalDecayHeatmap
        isOpen={isDecayHeatmapOpen}
        onClose={() => setIsDecayHeatmapOpen(false)}
        eventAltitudeKm={selectedEvent?.altitude_km || 485}
        fragmentCount={latestRun ? latestRun.fragment_count : 1500}
      />

      {/* Feature 6: Active Debris Removal (ADR) Laser Broom Sandbox Modal */}
      <LaserBroomSandbox
        isOpen={isLaserBroomOpen}
        onClose={() => setIsLaserBroomOpen(false)}
        eventName={selectedEvent?.name || 'Cosmos 1408'}
        totalFragments={latestRun ? latestRun.fragment_count : 1500}
      />

      {/* ML Model Card Modal */}
      <ModelCardModal
        isOpen={isModelCardOpen}
        onClose={() => setIsModelCardOpen(false)}
      />

      {/* SHAP "Why this score" Inspector for Early Warnings */}
      <WhyRiskModal
        noradId={whyInspectTarget?.norad_id ?? null}
        satelliteName={whyInspectTarget?.name}
        initialRisk={whyInspectTarget}
        onClose={() => setWhyInspectTarget(null)}
      />
    </div>
  );
}