import { useEffect, useState } from 'react';
import {
  CalendarClock,
  Check,
  Download,
  FileCheck2,
  FileWarning,
  MapPin,
  ShieldCheck,
  Square,
  UserCheck,
  Volume2,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  DOCUMENT_LABELS,
  GENDER_LABELS,
  INCOME_LABELS,
  LANGUAGE_LABELS,
  OCCUPATION_LABELS,
  TRISTATE_LABELS,
} from '../data/i18n';
import { VERIFIED_VILLAGE_KEYS, VILLAGE_AGENTS } from '../data/villageAgents';
import { CaseStatus, HandoffCase } from '../types/welfare';
import { CallAnalyticsPanel } from './CallAnalyticsPanel';

interface LocalAgentViewProps {
  cases: HandoffCase[];
  selectedVillage: string;
  isSpeaking?: boolean;
  onSelectVillage: (villageKey: string) => void;
  onUpdateStatus: (caseNumber: string, status: CaseStatus) => void;
  onPlayVoiceUpdate: (message: string, language: HandoffCase['language']) => void;
  onStopVoiceUpdate?: () => void;
  onExportAuditLog: () => void;
}

const STATUS_FLOW: Array<{ key: CaseStatus; label: string }> = [
  { key: 'new', label: 'New' },
  { key: 'agent_assigned', label: 'Assigned' },
  { key: 'visit_done', label: 'Visit Done' },
  { key: 'filed', label: 'Filed' },
  { key: 'done', label: 'Done' },
];

export function LocalAgentView({
  cases,
  selectedVillage,
  isSpeaking = false,
  onSelectVillage,
  onUpdateStatus,
  onPlayVoiceUpdate,
  onStopVoiceUpdate,
  onExportAuditLog,
}: LocalAgentViewProps) {
  const [playingCaseId, setPlayingCaseId] = useState<string | null>(null);

  useEffect(() => {
    if (!isSpeaking) {
      setPlayingCaseId(null);
    }
  }, [isSpeaking]);

  // Strict village-level isolation: agents see ONLY their assigned village's cases
  const villageCases = cases.filter((c) => c.villageKey === selectedVillage);
  const currentAgent = VILLAGE_AGENTS.find((a) => a.villageKey === selectedVillage) ?? VILLAGE_AGENTS[0];

  const handlePlay = (caseItem: HandoffCase) => {
    const latest = caseItem.voiceUpdates[0];
    if (!latest) return;
    setPlayingCaseId(caseItem.caseNumber);
    onPlayVoiceUpdate(latest.message, latest.language);
  };

  const handleStop = () => {
    setPlayingCaseId(null);
    onStopVoiceUpdate?.();
  };

  return (
    <section
      aria-label="Local Agent Handoff View"
      className="mx-auto max-w-3xl px-4 sm:px-6 py-6 sm:py-8"
    >
      {/* Mobile-First Field Agent Header */}
      <div className="rounded-[20px] bg-[#FCFBF8] border border-[#15181C]/12 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-[#15181C]/10 pb-4">
          <div>
            <p className="text-xs font-medium text-[#4D535E]">
              Local Field Desk · Village-Isolated Handoff
            </p>
            <h1 className="mt-1 text-3xl text-[#15181C]">Local Agent Handoff</h1>
          </div>

          <button
            type="button"
            onClick={onExportAuditLog}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#15181C]/15 bg-[#FCFBF8] px-3.5 py-2 text-xs font-semibold text-[#15181C] hover:bg-[#EAE5DB] transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start"
          >
            <Download className="h-3.5 w-3.5" />
            Export Audit Log (JSON)
          </button>
        </div>

        {/* Strict Village Selector */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <div>
            <label
              htmlFor="village-selector"
              className="block text-xs font-semibold text-[#15181C] mb-1.5"
            >
              Assigned Village Desk
            </label>
            <select
              id="village-selector"
              value={selectedVillage}
              onChange={(e) => onSelectVillage(e.target.value)}
              className="w-full rounded-[12px] bg-[#EAE5DB]/75 border border-[#15181C]/14 px-3.5 py-2.5 text-sm font-medium text-[#15181C] focus:outline-none focus:border-[#C85A3A]"
            >
              <option value="" disabled>
                All Villages (Disabled — Village Isolation Active)
              </option>
              {VERIFIED_VILLAGE_KEYS.map((vk) => (
                <option key={vk} value={vk}>
                  {vk}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-[12px] bg-[#EAE5DB]/55 px-4 py-2.5 text-xs text-[#4D535E]">
            <div className="flex items-center gap-1.5 font-semibold text-[#15181C]">
              <UserCheck className="h-3.5 w-3.5 text-[#1B7A56]" />
              <span>
                {currentAgent.name} · {currentAgent.role}
              </span>
            </div>
            <p className="mt-0.5 break-words">
              {currentAgent.centerName} ({currentAgent.distanceKm} km)
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#4D535E]">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-[#C85A3A]" />
            Showing strictly <strong className="text-[#15181C]">{selectedVillage}</strong> cases only
          </span>
          <span className="tabular-mono font-medium text-[#15181C]">
            {villageCases.length} {villageCases.length === 1 ? 'case' : 'cases'} in this village
          </span>
        </div>
      </div>

      {/* Recharts Completed Calls Sentiment & Language Distribution */}
      <CallAnalyticsPanel
        allCases={cases}
        villageCases={villageCases}
        selectedVillage={selectedVillage}
      />

      {/* Persisted Village Case Cards */}
      <div className="mt-5 space-y-5" data-testid="agent-cases-list">
        {villageCases.length === 0 ? (
          <div className="rounded-[20px] bg-[#FCFBF8] border border-[#15181C]/12 p-8 text-center">
            <h2 className="text-2xl text-[#15181C]">No Handoff Cases in {selectedVillage} Yet</h2>
            <p className="mx-auto mt-2 max-w-[46ch] text-sm text-[#4D535E]">
              Complete a Citizen Voice Call for {selectedVillage} (or run the 62yo Telangana Farmer Acceptance Demo) and the persisted handoff case file will appear here immediately.
            </p>
          </div>
        ) : (
          villageCases.map((item) => {
            const f = item.facts;
            const currentStepIdx = STATUS_FLOW.findIndex((s) => s.key === item.status);
            const docsText =
              f.documents === 'unknown'
                ? 'Unknown (verify at home)'
                : Array.isArray(f.documents) && f.documents.length > 0
                  ? f.documents.map((d) => DOCUMENT_LABELS[d].en).join(', ')
                  : 'None held yet';

            const latestUpdate = item.voiceUpdates[0];

            return (
              <article
                key={item.caseNumber}
                data-testid={`case-card-${item.caseNumber}`}
                className="rounded-[20px] bg-[#FCFBF8] border border-[#15181C]/12 p-5 sm:p-6 space-y-5"
              >
                {/* Card Header */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#15181C]/10 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#4D535E]">
                      <span className="tabular-mono text-sm font-semibold text-[#C85A3A]">
                        {item.caseNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{LANGUAGE_LABELS[item.language]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.villageKey}</span>
                    </div>
                    <h2 className="mt-1 text-2xl text-[#15181C]">
                      Visit: {item.visitSlot.en}
                    </h2>
                    <p className="mt-0.5 text-xs text-[#4D535E]">
                      Repeat case number <span className="tabular-mono font-semibold text-[#15181C]">{item.caseNumber}</span> at the citizen&rsquo;s doorstep for trust verification.
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs font-medium text-[#1B7A56]">
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    <span>Zero PII Stored</span>
                  </div>
                </div>

                {/* Citizen 8 Confirmed Answers */}
                <div>
                  <h3 className="text-xs font-semibold text-[#4D535E] mb-2.5">
                    Citizen&rsquo;s 8 Confirmed Answers
                  </h3>
                  <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-[12px] bg-[#EAE5DB]/55 p-3.5 text-xs">
                    <div>
                      <dt className="text-[#4D535E]">Age</dt>
                      <dd className="mt-0.5 font-semibold text-[#15181C]">
                        {f.age === 'unknown' ? 'Unknown' : `${f.age} yrs`}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#4D535E]">Gender</dt>
                      <dd className="mt-0.5 font-semibold text-[#15181C]">
                        {f.gender ? GENDER_LABELS[f.gender].en : '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#4D535E]">Occupation</dt>
                      <dd className="mt-0.5 font-semibold text-[#15181C]">
                        {f.occupation ? OCCUPATION_LABELS[f.occupation].en : '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#4D535E]">Income Band</dt>
                      <dd className="mt-0.5 font-semibold text-[#15181C]">
                        {f.incomeBand ? INCOME_LABELS[f.incomeBand].en : '—'}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[#4D535E]">Location</dt>
                      <dd className="mt-0.5 font-semibold text-[#15181C]">{f.locationRaw ?? item.villageKey}</dd>
                    </div>
                    <div>
                      <dt className="text-[#4D535E]">UDID Disability</dt>
                      <dd className="mt-0.5 font-semibold text-[#15181C]">
                        {f.disabilityUdid ? TRISTATE_LABELS[f.disabilityUdid].en : '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#4D535E]">Category</dt>
                      <dd className="mt-0.5 font-semibold text-[#15181C]">
                        {f.category ? CATEGORY_LABELS[f.category].en : '—'}
                      </dd>
                    </div>
                    <div className="col-span-2 sm:col-span-4 border-t border-[#15181C]/10 pt-2">
                      <dt className="text-[#4D535E]">Documents Citizen Already Holds (Yes/No only)</dt>
                      <dd className="mt-0.5 font-semibold text-[#15181C]">{docsText}</dd>
                    </div>
                  </dl>
                </div>

                {/* Matched Schemes Work List */}
                <div>
                  <div className="flex items-baseline justify-between gap-2 mb-2.5">
                    <h3 className="text-xs font-semibold text-[#4D535E]">
                      Work List at Home ({item.matchedSchemes.length} Matched Schemes)
                    </h3>
                    <span className="text-[11px] font-medium text-[#1B7A56]">
                      All tagged: Likely — verify at home
                    </span>
                  </div>

                  <ul className="civic-scroll max-h-[340px] overflow-y-auto divide-y divide-[#15181C]/10 rounded-[12px] border border-[#15181C]/10 bg-[#FCFBF8]">
                    {item.matchedSchemes.map((s) => (
                      <li key={s.id} className="p-3.5">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="text-sm font-semibold text-[#15181C]">{s.name}</span>
                          <span className="text-[11px] font-medium text-[#4D535E]">
                            {s.level === 'telangana' ? 'Telangana State' : s.category} · Likely — verify at home
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#4D535E] leading-relaxed">
                          {s.agentAction.en}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Unified Papers List: Ready vs Missing */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-[12px] bg-[#1B7A56]/8 border border-[#1B7A56]/20 p-3.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1B7A56]">
                      <FileCheck2 className="h-3.5 w-3.5" />
                      Papers Ready at Home
                    </div>
                    <ul className="mt-2 space-y-1 text-xs text-[#15181C]">
                      {item.papers.have.length > 0 ? (
                        item.papers.have.map((d) => <li key={d}>• {DOCUMENT_LABELS[d].en}</li>)
                      ) : (
                        <li className="text-[#4D535E]">None confirmed</li>
                      )}
                    </ul>
                  </div>

                  <div className="rounded-[12px] bg-[#B4690E]/8 border border-[#B4690E]/20 p-3.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#B4690E]">
                      <FileWarning className="h-3.5 w-3.5" />
                      Papers Missing (Bring Forms / Assist)
                    </div>
                    <ul className="mt-2 space-y-1 text-xs text-[#15181C]">
                      {item.papers.missing.length > 0 ? (
                        item.papers.missing.map((d) => <li key={d}>• {DOCUMENT_LABELS[d].en}</li>)
                      ) : (
                        <li className="text-[#4D535E]">No missing papers</li>
                      )}
                    </ul>
                  </div>
                </div>

                {/* Stage 6 Deadlines */}
                {item.deadlines.length > 0 && (
                  <div className="rounded-[12px] bg-[#EAE5DB]/50 p-3.5 text-xs text-[#4D535E] space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold text-[#15181C]">
                      <CalendarClock className="h-3.5 w-3.5 text-[#C85A3A]" />
                      Deadlines &amp; Yearly Chores to Remind Citizen
                    </div>
                    {item.deadlines.map((note, idx) => (
                      <p key={idx}>• {note.en}</p>
                    ))}
                  </div>
                )}

                {/* Stage 6 Interactive Status Stepper + Outbound Citizen Voice Update */}
                <div className="border-t border-[#15181C]/10 pt-4 space-y-4">
                  <div>
                    <h3 className="text-xs font-semibold text-[#4D535E] mb-2.5">
                      Case Progress Stepper (Updates Trigger Citizen Voice Callback)
                    </h3>
                    <div
                      role="group"
                      aria-label={`Status stepper for ${item.caseNumber}`}
                      className="grid grid-cols-5 gap-1.5"
                    >
                      {STATUS_FLOW.map((step, idx) => {
                        const isCurrent = step.key === item.status;
                        const isPassed = idx < currentStepIdx;
                        return (
                          <button
                            key={step.key}
                            type="button"
                            onClick={() => onUpdateStatus(item.caseNumber, step.key)}
                            aria-pressed={isCurrent}
                            className={`flex items-center justify-center gap-1 rounded-xl px-2 py-2 text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                              isCurrent
                                ? 'bg-[#C85A3A] text-[#FCFBF8]'
                                : isPassed
                                  ? 'bg-[#1B7A56]/15 text-[#1B7A56] hover:bg-[#1B7A56]/25'
                                  : 'bg-[#EAE5DB] text-[#4D535E] hover:bg-[#DFD9CC] hover:text-[#15181C]'
                            }`}
                          >
                            {isPassed && <Check className="h-3 w-3 shrink-0" />}
                            <span className="truncate">{step.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {latestUpdate && (
                    <div className="rounded-[12px] border border-[#15181C]/12 bg-[#F4F1EA]/80 p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs text-[#4D535E]">
                          <span className="font-semibold text-[#15181C]">
                            Latest Outbound Voice Update
                          </span>{' '}
                          · {LANGUAGE_LABELS[latestUpdate.language]} ·{' '}
                          <span className="tabular-mono">
                            {new Date(latestUpdate.timestamp).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handlePlay(item)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#15181C] px-3.5 py-2 text-xs font-semibold text-[#FCFBF8] hover:bg-[#2A2F37] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                            {playingCaseId === item.caseNumber && isSpeaking
                              ? 'Playing Voice Update'
                              : 'Play Outbound Citizen Voice Update'}
                          </button>

                          {(playingCaseId === item.caseNumber || isSpeaking) && (
                            <button
                              type="button"
                              data-testid="agent-stop-voice-btn"
                              onClick={handleStop}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-[#C85A3A]/35 bg-[#C85A3A]/10 px-3 py-2 text-xs font-semibold text-[#C85A3A] hover:bg-[#C85A3A]/18 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <Square className="h-3 w-3 fill-current" />
                              Stop Voice
                            </button>
                          )}
                        </div>
                      </div>

                      <p className="text-sm text-[#15181C] leading-relaxed">
                        &ldquo;{latestUpdate.message}&rdquo;
                      </p>

                      {item.voiceUpdates.length > 1 && (
                        <div className="border-t border-[#15181C]/10 pt-2 text-[11px] text-[#4D535E]">
                          {item.voiceUpdates.length} outbound voice callbacks logged for this case.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
