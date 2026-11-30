import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileCheck2,
  FileWarning,
  Globe,
  Headphones,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Play,
  Radio,
  RotateCcw,
  Send,
  ShieldCheck,
  Square,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  DOCUMENT_LABELS,
  GENDER_LABELS,
  INCOME_LABELS,
  LANGUAGE_LABELS,
  LANGUAGE_SELECT_LABELS,
  LANGUAGE_SHORT_LABELS,
  OCCUPATION_LABELS,
  pickLocale,
  STAGE_TITLES,
  SUPPORTED_LANGUAGES,
  TRISTATE_LABELS,
} from '../data/i18n';
import { CENTRAL_SCHEMES_COUNT, TELANGANA_SCHEMES_COUNT } from '../data/schemesCatalogue';
import { DialectMapping, DialectSlot } from '../engine/dialectMemory';
import { AiCapabilities } from '../engine/geminiOptional';
import { isSpeechRecognitionSupported, VoicePace } from '../engine/speech';
import { CallState, SupportedLanguage } from '../types/welfare';
import { CitizenFaqCollapsible } from './CitizenFaqCollapsible';
import { DialectMemoryDrawer } from './DialectMemoryDrawer';
import { OrbStatus, VoiceOrbCanvas } from './VoiceOrbCanvas';

interface CitizenCallViewProps {
  callState: CallState;
  isListening: boolean;
  isSpeaking: boolean;
  isProcessing: boolean;
  voiceLevel: number;
  voiceDetected: boolean;
  voicePace: VoicePace;
  activeVoiceLabel: string;
  aiCapabilities: AiCapabilities;
  callMode: 'guided' | 'live';
  liveStatus: 'disconnected' | 'connecting' | 'connected';
  isRecordingClip: boolean;
  isTranscribingClip: boolean;
  interimTranscript: string;
  muted: boolean;
  micMuted: boolean;
  micNotice: string | null;
  demoRunning: boolean;
  onChangeCallMode: (mode: 'guided' | 'live') => void;
  onToggleRecordClip: () => void;
  onStartCall: () => void;
  onNewCall: () => void;
  onToggleMicMute: () => void;
  onToggleMute: () => void;
  onChangeVoicePace: (pace: VoicePace) => void;
  onReplayLast: () => void;
  onStopSpeaking: () => void;
  onSubmitText: (text: string) => void;
  onRunAcceptanceDemo: () => void;
  onStopDemo: () => void;
  onSimulateNoise: () => void;
  onSwitchLanguage: (lang: SupportedLanguage) => void;
  onRequestHuman: () => void;
  onOpenAgentViewForVillage: (villageKey: string) => void;
  onOpenHumanQueue: () => void;
  dialectMappings: DialectMapping[];
  onTeachDialectSlang: (input: {
    phrase: string;
    language: SupportedLanguage;
    slot: DialectSlot;
    canonicalValue: string;
  }) => { ok: boolean; error?: string };
  onDeleteDialectMapping: (id: string) => void;
  onExportDialectJsonl: () => void;
}

export function CitizenCallView({
  callState,
  isListening,
  isSpeaking,
  isProcessing,
  voiceLevel,
  voiceDetected,
  voicePace,
  activeVoiceLabel,
  aiCapabilities,
  callMode,
  liveStatus,
  isRecordingClip,
  isTranscribingClip,
  interimTranscript,
  muted,
  micMuted,
  micNotice,
  demoRunning,
  onChangeCallMode,
  onToggleRecordClip,
  onStartCall,
  onNewCall,
  onToggleMicMute,
  onToggleMute,
  onChangeVoicePace,
  onReplayLast,
  onStopSpeaking,
  onSubmitText,
  onRunAcceptanceDemo,
  onStopDemo,
  onSimulateNoise,
  onSwitchLanguage,
  onRequestHuman,
  onOpenAgentViewForVillage,
  onOpenHumanQueue,
  dialectMappings,
  onTeachDialectSlang,
  onDeleteDialectMapping,
  onExportDialectJsonl,
}: CitizenCallViewProps) {
  const [evaluatorOpen, setEvaluatorOpen] = useState(true);
  const [evaluatorTab, setEvaluatorTab] = useState<'controls' | 'dialect'>('controls');
  const [textInput, setTextInput] = useState('');
  const transcriptBoxRef = useRef<HTMLDivElement | null>(null);
  const speechSupported = isSpeechRecognitionSupported();

  useEffect(() => {
    if (callState.transcript.length === 0) return;
    const box = transcriptBoxRef.current;
    if (!box) return;
    const lastEntryEl = box.lastElementChild as HTMLElement | null;
    if (lastEntryEl && lastEntryEl.offsetHeight > box.clientHeight - 28) {
      // Keep the top of a tall latest bubble (e.g. Stage 5 shortlist) cleanly visible below padding
      box.scrollTop = Math.max(0, lastEntryEl.offsetTop - 14);
    } else if (box.scrollHeight > box.clientHeight) {
      box.scrollTop = box.scrollHeight - box.clientHeight;
    } else {
      box.scrollTop = 0;
    }
  }, [callState.transcript.length]);

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    const val = textInput.trim();
    if (!val) return;
    setTextInput('');
    onSubmitText(val);
  };

  const isCallIdle = callState.step === 'IDLE';
  const isCallComplete = callState.step === 'DECIDED_WORK_COMPLETE';
  const isEscalated = callState.step === 'ESCALATED_TO_HUMAN';
  const isCallActive = !isCallIdle && !isCallComplete && !isEscalated;

  const orbStatus: OrbStatus = isListening
    ? 'listening'
    : isSpeaking
      ? 'speaking'
      : callState.consecutiveNoiseCount > 0 || callState.step === 'NOISE_RECOVERY_OFFER'
        ? 'warning'
        : isCallComplete
          ? 'complete'
          : 'idle';

  const lastAgentEntry = [...callState.transcript].reverse().find((t) => t.speaker === 'agent');

  const f = callState.facts;
  const docsDisplay =
    f.documents === 'unknown'
      ? 'Not sure (agent will check)'
      : Array.isArray(f.documents) && f.documents.length > 0
        ? f.documents.map((d) => DOCUMENT_LABELS[d].en).join(', ')
        : Array.isArray(f.documents)
          ? 'None held'
          : null;

  const ledgerItems: Array<{ num: string; label: string; value: string | null; stepMatch: string }> = [
    {
      num: '01',
      label: 'Age',
      value: f.age === null ? null : f.age === 'unknown' ? 'Unknown' : `${f.age} yrs (${f.ageBand?.replace('_', '–')})`,
      stepMatch: 'Q1_AGE',
    },
    {
      num: '02',
      label: 'Gender',
      value: f.gender ? GENDER_LABELS[f.gender].en : null,
      stepMatch: 'Q2_GENDER',
    },
    {
      num: '03',
      label: 'Location',
      value: f.locationRaw,
      stepMatch: 'Q3_LOCATION',
    },
    {
      num: '04',
      label: 'Occupation',
      value: f.occupation ? OCCUPATION_LABELS[f.occupation].en : null,
      stepMatch: 'Q4_OCCUPATION',
    },
    {
      num: '05',
      label: 'Income Band',
      value: f.incomeBand ? INCOME_LABELS[f.incomeBand].en : null,
      stepMatch: 'Q5_INCOME',
    },
    {
      num: '06',
      label: 'Documents Held',
      value: docsDisplay,
      stepMatch: 'Q6_DOCUMENTS',
    },
    {
      num: '07',
      label: 'Disability (UDID)',
      value: f.disabilityUdid ? TRISTATE_LABELS[f.disabilityUdid].en : null,
      stepMatch: 'Q7_DISABILITY',
    },
    {
      num: '08',
      label: 'Category',
      value: f.category ? CATEGORY_LABELS[f.category].en : null,
      stepMatch: 'Q8_CATEGORY',
    },
  ];

  const confirmedCount = ledgerItems.filter((item) => item.value !== null).length;

  return (
    <section aria-label="Citizen Voice Call" className="mx-auto max-w-[1240px] px-4 sm:px-6 py-4 sm:py-5 overflow-x-clip">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: Centered Civic Phone-Call Instrument */}
        <div className="lg:col-span-7 min-w-0 flex flex-col gap-4">
          <div className="rounded-[20px] bg-[#FCFBF8] border border-[#15181C]/12 p-5 sm:p-6">
            {/* Stage Progress Pill + Prominent 11-Language Selector + Safety Promise */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#15181C]/10 pb-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  data-testid="stage-pill"
                  className="tabular-mono inline-flex items-center rounded-full bg-[#EAE5DB] px-3 py-1 text-xs font-medium text-[#15181C] whitespace-nowrap shrink-0"
                >
                  {isCallComplete
                    ? 'Stage 7/7 · Decided Work & Voice Updates Ready'
                    : `Stage ${Math.min(7, callState.stageNumber + 1)}/7 · ${STAGE_TITLES[callState.stageNumber]}`}
                </span>
                <label htmlFor="primary-language-select" className="sr-only">
                  Select spoken language
                </label>
                <select
                  id="primary-language-select"
                  data-testid="language-badge"
                  value={callState.language}
                  disabled={demoRunning}
                  onChange={(e) => onSwitchLanguage(e.target.value as SupportedLanguage)}
                  title={
                    callState.languageLocked
                      ? 'Language locked to your selection (choose another language anytime)'
                      : 'Select your preferred spoken language'
                  }
                  className="rounded-full border border-[#15181C]/18 bg-[#FCFBF8] px-3 py-1 text-xs font-semibold text-[#15181C] hover:bg-[#EAE5DB]/60 focus:outline-none focus:border-[#C85A3A] cursor-pointer"
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option key={lang} value={lang}>
                      {LANGUAGE_SELECT_LABELS[lang]}
                    </option>
                  ))}
                </select>
                {callState.languageLocked && (
                  <span
                    data-testid="language-locked-indicator"
                    className="text-[11px] font-medium text-[#1B7A56] whitespace-nowrap"
                  >
                    Locked
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 text-xs text-[#1B7A56] font-medium">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>Zero Aadhaar · Zero OTP · Zero Bank Details</span>
              </div>
            </div>

            {/* Voice Orb & Primary Phone Call Controls */}
            <div className="flex flex-col items-center text-center py-2.5">
              <VoiceOrbCanvas
                status={orbStatus}
                size={isCallIdle ? 120 : 92}
                voiceLevel={voiceLevel}
                voiceDetected={voiceDetected}
              />

              <div className="mt-2 max-w-[54ch]">
                {isCallIdle ? (
                  <>
                    <h1 className="text-3xl sm:text-[2.35rem] leading-[1.12] text-[#15181C]">
                      One phone call. Every scheme you&rsquo;re owed.
                    </h1>
                    <p className="mt-2.5 text-sm sm:text-[15px] leading-relaxed text-[#4D535E]">
                      Hands-free, natural voice call in any of{' '}
                      <span className="tabular-mono font-medium text-[#15181C]">11</span> major Indian
                      languages. Checks{' '}
                      <span className="tabular-mono font-medium text-[#15181C]">
                        {CENTRAL_SCHEMES_COUNT + TELANGANA_SCHEMES_COUNT}
                      </span>{' '}
                      Central &amp; Telangana schemes and schedules a verified village agent home visit.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-xs font-medium text-[#4D535E]">
                      {isProcessing
                        ? 'Understanding your reply...'
                        : isListening
                          ? voiceDetected
                            ? `Voice detected — listening live in ${LANGUAGE_LABELS[callState.language]}...`
                            : `Listening live in ${LANGUAGE_LABELS[callState.language]} — just speak naturally...`
                          : isSpeaking
                            ? `Speaking in ${LANGUAGE_LABELS[callState.language]} — mic opens automatically when done...`
                            : micMuted
                              ? 'Microphone muted — tap Unmute Mic to speak or type below'
                              : callState.pendingConfirmation
                                ? 'Say Yes, No, or give the right answer directly'
                                : isCallComplete
                                  ? 'Call complete — Decided Work handed off to your village agent'
                                  : isEscalated
                                    ? 'Call transferred to a human operator with your answers intact'
                                    : speechSupported
                                      ? 'Hands-free call active — speak naturally anytime'
                                      : 'Type your reply in the box below'}
                    </p>
                    {(() => {
                      const liveHeadingText =
                        isCallComplete && callState.caseNumber
                          ? `Case ${callState.caseNumber} Confirmed`
                          : isEscalated
                            ? 'Transferred to Human Agent Queue'
                            : callState.pendingConfirmation
                              ? `Confirm: ${pickLocale(callState.pendingConfirmation.spokenSummary, callState.language)}`
                              : callState.activeNearMiss && callState.step === 'NEAR_MISS_QUESTION'
                                ? callState.activeNearMiss.nearMiss
                                  ? pickLocale(callState.activeNearMiss.nearMiss.question, callState.language)
                                  : ''
                                : lastAgentEntry
                                  ? lastAgentEntry.text
                                  : 'JanSahayak Voice is ready';
                      const isLongSummary = liveHeadingText.length > 220;
                      return (
                        <h2
                          data-testid="live-agent-heading"
                          className={
                            isLongSummary
                              ? 'scroll-mt-6 mt-2 text-sm sm:text-[0.95rem] font-sans font-normal leading-relaxed text-[#15181C] text-left max-h-[168px] overflow-y-auto civic-scroll rounded-xl bg-[#FCFBF8]/90 border border-[#15181C]/10 px-4 py-3 break-words [overflow-wrap:anywhere]'
                              : 'scroll-mt-6 mt-1.5 text-xl sm:text-[1.45rem] leading-[1.35] text-[#15181C] break-words [overflow-wrap:anywhere]'
                          }
                        >
                          {liveHeadingText}
                        </h2>
                      );
                    })()}
                  </>
                )}

                {interimTranscript && (
                  <p className="mt-2 text-xs italic text-[#C85A3A]">
                    Hearing: &ldquo;{interimTranscript}&rdquo;
                  </p>
                )}

                {micNotice && (
                  <p className="mt-2 text-xs text-[#B4690E]" role="status">
                    {micNotice}
                  </p>
                )}
              </div>

              {/* Optional Call Mode Toggle when Gemini Live API is available */}
              {isCallIdle && aiCapabilities.liveVoiceAvailable && (
                <div
                  role="radiogroup"
                  aria-label="Voice Call Mode"
                  className="mt-4 inline-flex items-center gap-1 rounded-full bg-[#EAE5DB] p-1 border border-[#15181C]/10"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={callMode === 'guided'}
                    data-testid="guided-voice-mode-btn"
                    onClick={() => onChangeCallMode('guided')}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      callMode === 'guided'
                        ? 'bg-[#FCFBF8] text-[#15181C] shadow-xs'
                        : 'text-[#4D535E] hover:text-[#15181C]'
                    }`}
                  >
                    Guided 7-Stage Call
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={callMode === 'live'}
                    data-testid="live-voice-mode-btn"
                    onClick={() => onChangeCallMode('live')}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      callMode === 'live'
                        ? 'bg-[#15181C] text-[#FCFBF8] shadow-xs'
                        : 'text-[#4D535E] hover:text-[#15181C]'
                    }`}
                  >
                    <Waves className="h-3.5 w-3.5 text-[#6CE0AC]" />
                    Live AI Voice (Real-Time)
                  </button>
                </div>
              )}

              {/* Primary Tactile CTA Cluster — Hands-Free Phone Call (No Tap-to-Speak) */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                {isCallIdle ? (
                  <button
                    type="button"
                    onClick={onStartCall}
                    className="inline-flex items-center justify-center gap-2.5 rounded-full bg-[#C85A3A] px-7 py-3.5 text-sm font-semibold text-[#FCFBF8] transition-transform duration-200 hover:bg-[#B44D2F] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C85A3A]"
                  >
                    {callMode === 'live' ? (
                      <>
                        <Waves className="h-4 w-4" />
                        Start Live AI Voice
                      </>
                    ) : (
                      <>
                        <Phone className="h-4 w-4" />
                        Start Voice Call
                      </>
                    )}
                  </button>
                ) : isCallActive ? (
                  <>
                    <button
                      type="button"
                      data-testid="mic-mute-toggle"
                      onClick={onToggleMicMute}
                      disabled={demoRunning}
                      aria-pressed={micMuted}
                      className={`inline-flex items-center justify-center gap-2.5 rounded-full px-6 py-3.5 text-sm font-semibold transition-transform duration-200 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C85A3A] ${
                        micMuted
                          ? 'bg-[#B4690E] text-[#FCFBF8] hover:bg-[#96560A]'
                          : 'bg-[#15181C] text-[#FCFBF8] hover:bg-[#272B32]'
                      } disabled:opacity-50`}
                    >
                      {micMuted ? (
                        <>
                          <MicOff className="h-4 w-4" />
                          Unmute Mic
                        </>
                      ) : (
                        <>
                          <Mic className="h-4 w-4 text-[#6CE0AC]" />
                          Mute Mic
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={onNewCall}
                      className="inline-flex items-center justify-center gap-2 rounded-full border border-[#C85A3A]/35 bg-[#C85A3A]/10 px-4 py-3 text-xs font-semibold text-[#C85A3A] hover:bg-[#C85A3A]/18 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <PhoneOff className="h-3.5 w-3.5" />
                      End Call
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={onNewCall}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-[#C85A3A] px-6 py-3 text-sm font-semibold text-[#FCFBF8] hover:bg-[#B44D2F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Start Another Call
                  </button>
                )}

                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={muted ? 'Unmute speaker audio' : 'Mute speaker audio'}
                  aria-pressed={muted}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-[#15181C]/15 bg-[#FCFBF8] px-4 py-3 text-xs font-semibold text-[#15181C] hover:bg-[#EAE5DB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {muted ? <VolumeX className="h-4 w-4 text-[#B4690E]" /> : <Volume2 className="h-4 w-4 text-[#1B7A56]" />}
                  {muted ? 'Speaker Off' : 'Speaker On'}
                </button>

                <button
                  type="button"
                  data-testid="voice-pace-toggle"
                  onClick={() =>
                    onChangeVoicePace(
                      voicePace === 'normal'
                        ? 'slow'
                        : voicePace === 'slow'
                          ? 'extra_slow'
                          : 'normal',
                    )
                  }
                  aria-label="Change voice speed"
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#15181C]/15 bg-[#EAE5DB]/60 px-3.5 py-3 text-xs font-semibold text-[#15181C] hover:bg-[#EAE5DB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span className="tabular-mono">
                    {voicePace === 'extra_slow'
                      ? 'Extra Slow · 0.82×'
                      : voicePace === 'slow'
                        ? 'Slow · 0.90×'
                        : 'Natural · 1.0×'}
                  </span>
                </button>

                {isSpeaking && !muted && (
                  <button
                    type="button"
                    data-testid="stop-speaking-btn"
                    onClick={onStopSpeaking}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#C85A3A]/35 bg-[#C85A3A]/10 px-3.5 py-3 text-xs font-semibold text-[#C85A3A] hover:bg-[#C85A3A]/18 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Square className="h-3 w-3 fill-current" />
                    Stop Voice
                  </button>
                )}

                {lastAgentEntry && !muted && (
                  <button
                    type="button"
                    data-testid="replay-last-btn"
                    onClick={onReplayLast}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#15181C]/15 bg-[#FCFBF8] px-3.5 py-3 text-xs font-semibold text-[#15181C] hover:bg-[#EAE5DB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-[#C85A3A]" />
                    Repeat
                  </button>
                )}
              </div>

              <p className="mt-2.5 text-[11px] text-[#4D535E]">
                {liveStatus === 'connecting'
                  ? 'Connecting real-time Gemini Live voice channel...'
                  : `${activeVoiceLabel} · Hands-free interactive voice · Speak naturally in any way`}
              </p>
            </div>

            {/* Read-Only Collapsible FAQ Directly Under Voice Orb */}
            <CitizenFaqCollapsible language={callState.language} />

            {/* Live Voice Transcript Well */}
            <div className="mt-2">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold text-[#4D535E]">Live Voice Transcript</h3>
                <span className="tabular-mono text-[11px] text-[#4D535E]">
                  {callState.transcript.length} turns
                  {callState.redactionCount > 0 ? ` · ${callState.redactionCount} PII redacted` : ''}
                </span>
              </div>

              <div
                ref={transcriptBoxRef}
                data-testid="voice-transcript"
                className="relative scroll-mt-6 civic-scroll min-h-[240px] max-h-[340px] scroll-pt-4 overflow-y-auto overflow-x-hidden rounded-[12px] bg-[#EAE5DB]/55 border border-[#15181C]/10 px-4 py-4 space-y-3"
              >
                {callState.transcript.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-center text-xs text-[#4D535E] px-4">
                    <p className="font-medium text-[#15181C]">Ready for your phone call.</p>
                    <p className="mt-1 max-w-[44ch]">
                      Tap &ldquo;Start Voice Call&rdquo; above, or click &ldquo;Run 62yo Telangana Farmer Demo&rdquo; in the Evaluator Bar below to watch all 7 stages live.
                    </p>
                  </div>
                ) : (
                  callState.transcript.map((entry) => {
                    const isAgent = entry.speaker === 'agent';
                    return (
                      <div
                        key={entry.id}
                        className={`flex flex-col ${isAgent ? 'items-start' : 'items-end'}`}
                      >
                        <div className="flex items-center gap-2 mb-1 text-[11px] text-[#4D535E]">
                          <span className="font-semibold text-[#15181C]">
                            {isAgent ? 'JanSahayak Voice' : 'Caller'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{LANGUAGE_LABELS[entry.language]}</span>
                          {entry.badge === 'confirmed' && (
                            <span className="font-semibold text-[#1B7A56]">· Confirmed ✓</span>
                          )}
                          {entry.badge === 'awaiting_confirmation' && (
                            <span className="font-semibold text-[#B4690E]">· Read-back check</span>
                          )}
                          {entry.badge === 're_asking' && (
                            <span className="font-semibold text-[#B4690E]">· Re-asking</span>
                          )}
                          {entry.badge === 'redacted' && (
                            <span className="tabular-mono font-semibold text-[#C85A3A]">· [REDACTED]</span>
                          )}
                          {entry.badge === 'language_switch' && (
                            <span className="font-semibold text-[#1B7A56]">· Switched to {LANGUAGE_LABELS[entry.language]}</span>
                          )}
                          {entry.badge === 'near_miss' && (
                            <span className="font-semibold text-[#C85A3A]">· Near-miss check</span>
                          )}
                          {entry.badge === 'escalated' && (
                            <span className="font-semibold text-[#B4690E]">· Human escalation</span>
                          )}
                          {entry.badge === 'learned_phrase' && (
                            <span
                              data-testid="learned-phrase-badge"
                              className="font-semibold text-[#1B7A56]"
                            >
                              · Learned new phrase
                            </span>
                          )}
                          {entry.badge === 'qa_answer' && (
                            <span
                              data-testid="qa-answer-badge"
                              className="font-semibold text-[#1B7A56]"
                            >
                              · Grounded Q&amp;A
                            </span>
                          )}
                          {entry.badge === 'search_grounded' && (
                            <span
                              data-testid="search-grounded-badge"
                              className="inline-flex items-center gap-1 font-semibold text-[#1B7A56]"
                            >
                              · <Globe className="h-3 w-3 inline" /> Web-Grounded Q&amp;A
                            </span>
                          )}
                          {entry.badge === 'live_voice' && (
                            <span
                              data-testid="live-voice-badge"
                              className="font-semibold text-[#C85A3A]"
                            >
                              · Live Voice
                            </span>
                          )}
                          {entry.badge === 'transcribed' && (
                            <span className="font-semibold text-[#1B7A56]">· HD Transcribed</span>
                          )}
                        </div>

                        <div
                          className={`max-w-[92%] min-w-0 rounded-[12px] px-3.5 py-2.5 text-sm leading-relaxed break-words [overflow-wrap:anywhere] ${
                            isAgent
                              ? 'bg-[#FCFBF8] text-[#15181C] border border-[#15181C]/10'
                              : entry.badge === 'redacted'
                                ? 'bg-[#C85A3A]/12 text-[#15181C] border border-[#C85A3A]/35'
                                : 'bg-[#15181C] text-[#FCFBF8]'
                          }`}
                        >
                          <p className="break-words [overflow-wrap:anywhere]">{entry.text}</p>
                          {entry.sources && entry.sources.length > 0 && (
                            <div
                              data-testid="grounding-sources"
                              className="mt-2.5 pt-2 border-t border-[#15181C]/10 flex flex-wrap items-center gap-1.5"
                            >
                              <span className="text-[10px] font-semibold uppercase tracking-wide text-[#4D535E] mr-0.5">
                                Sources:
                              </span>
                              {entry.sources.map((src, sIdx) => (
                                <a
                                  key={`${entry.id}-src-${sIdx}`}
                                  href={src.uri}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded-md bg-[#EAE5DB]/80 px-2 py-0.5 text-[11px] font-medium text-[#15181C] hover:bg-[#EAE5DB] underline decoration-[#15181C]/30 underline-offset-2 max-w-[230px] truncate"
                                >
                                  <ExternalLink className="h-2.5 w-2.5 shrink-0 text-[#1B7A56]" />
                                  <span className="truncate">{src.title}</span>
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* COLLAPSIBLE EVALUATOR BAR WITH DIALECT MEMORY DRAWER */}
          <div className="rounded-[20px] bg-[#FCFBF8] border border-[#15181C]/12 overflow-hidden">
            <button
              type="button"
              onClick={() => setEvaluatorOpen((v) => !v)}
              aria-expanded={evaluatorOpen}
              className="flex w-full items-center justify-between px-5 py-3.5 text-left text-xs font-semibold text-[#15181C] hover:bg-[#EAE5DB]/40 transition-colors cursor-pointer"
            >
              <span>Evaluator Controls · Text Input, Simulators &amp; Dialect Memory</span>
              {evaluatorOpen ? (
                <ChevronUp className="h-4 w-4 text-[#4D535E]" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#4D535E]" />
              )}
            </button>

            {evaluatorOpen && (
              <div className="border-t border-[#15181C]/10 px-5 py-4 space-y-4">
                {/* Compact Evaluator Bar Tab Switcher */}
                <div
                  role="tablist"
                  aria-label="Evaluator Bar Sections"
                  className="flex items-center gap-1.5 border-b border-[#15181C]/10 pb-3"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={evaluatorTab === 'controls'}
                    onClick={() => setEvaluatorTab('controls')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      evaluatorTab === 'controls'
                        ? 'bg-[#15181C] text-[#FCFBF8]'
                        : 'bg-[#EAE5DB]/70 text-[#4D535E] hover:text-[#15181C]'
                    }`}
                  >
                    Call Controls
                  </button>
                  <button
                    type="button"
                    role="tab"
                    data-testid="dialect-memory-tab"
                    aria-selected={evaluatorTab === 'dialect'}
                    onClick={() => setEvaluatorTab('dialect')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      evaluatorTab === 'dialect'
                        ? 'bg-[#15181C] text-[#FCFBF8]'
                        : 'bg-[#EAE5DB]/70 text-[#4D535E] hover:text-[#15181C]'
                    }`}
                  >
                    Dialect Memory ({dialectMappings.length})
                  </button>
                </div>

                {evaluatorTab === 'dialect' ? (
                  <DialectMemoryDrawer
                    mappings={dialectMappings}
                    activeLanguage={callState.language}
                    onTeachSlang={onTeachDialectSlang}
                    onDeleteMapping={onDeleteDialectMapping}
                    onExportJsonl={onExportDialectJsonl}
                  />
                ) : (
                  <>
                {/* Text Fallback Input */}
                <form onSubmit={handleFormSubmit} className="flex items-center gap-2">
                  <label htmlFor="caller-text-fallback" className="sr-only">
                    Type caller voice reply
                  </label>
                  <input
                    id="caller-text-fallback"
                    type="text"
                    value={textInput}
                    onChange={(e) => setTextInput(e.target.value)}
                    disabled={demoRunning}
                    placeholder={
                      isCallIdle
                        ? 'Click Start Voice Call or type here to begin...'
                        : 'Type spoken answer (e.g. 62, Yes, Gajwel, Farmer, avunu, haan, or test 12-digit PII)...'
                    }
                    className="flex-1 min-w-0 rounded-[12px] bg-[#EAE5DB]/70 border border-[#15181C]/12 px-3.5 py-2.5 text-sm text-[#15181C] placeholder:text-[#4D535E]/75 focus:outline-none focus:border-[#C85A3A]"
                  />
                  <button
                    type="submit"
                    disabled={demoRunning || !textInput.trim()}
                    className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#15181C] px-4 py-2.5 text-xs font-semibold text-[#FCFBF8] hover:bg-[#2A2F37] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Send
                  </button>
                  {aiCapabilities.audioTranscribeAvailable && (
                    <button
                      type="button"
                      data-testid="hd-transcribe-btn"
                      onClick={onToggleRecordClip}
                      disabled={demoRunning || isTranscribingClip}
                      aria-label={
                        isRecordingClip
                          ? 'Stop recording and transcribe audio'
                          : 'Record voice clip for HD transcription'
                      }
                      aria-pressed={isRecordingClip}
                      className={`inline-flex items-center gap-1.5 rounded-[12px] px-3.5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                        isRecordingClip
                          ? 'bg-[#C85A3A] text-[#FCFBF8] hover:bg-[#B44D2F]'
                          : 'border border-[#15181C]/15 bg-[#FCFBF8] text-[#15181C] hover:bg-[#EAE5DB]'
                      }`}
                    >
                      {isRecordingClip ? (
                        <>
                          <Square className="h-3 w-3 fill-current" />
                          Stop &amp; Transcribe
                        </>
                      ) : isTranscribingClip ? (
                        <span>Transcribing…</span>
                      ) : (
                        <>
                          <Mic className="h-3.5 w-3.5 text-[#C85A3A]" />
                          Voice Clip (HD)
                        </>
                      )}
                    </button>
                  )}
                </form>

                {/* Primary Demo + Edge-Case Controls */}
                <div className="flex flex-wrap items-center gap-2">
                  {demoRunning ? (
                    <button
                      type="button"
                      onClick={onStopDemo}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#B4690E] px-3.5 py-2 text-xs font-semibold text-[#FCFBF8] hover:bg-[#96560A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Stop Acceptance Demo
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onRunAcceptanceDemo}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#C85A3A] px-3.5 py-2 text-xs font-semibold text-[#FCFBF8] hover:bg-[#B44D2F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Run 62yo Telangana Farmer Acceptance Demo
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onSimulateNoise}
                    disabled={demoRunning || isCallIdle || isCallComplete || isEscalated}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#15181C]/15 bg-[#FCFBF8] px-3 py-2 text-xs font-medium text-[#15181C] hover:bg-[#EAE5DB] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Radio className="h-3.5 w-3.5 text-[#B4690E]" />
                    Simulate Noisy Line
                  </button>

                  <button
                    type="button"
                    onClick={onRequestHuman}
                    disabled={demoRunning || isCallIdle || isEscalated}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#15181C]/15 bg-[#FCFBF8] px-3 py-2 text-xs font-medium text-[#15181C] hover:bg-[#EAE5DB] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Headphones className="h-3.5 w-3.5 text-[#4D535E]" />
                    Request Human Agent
                  </button>
                </div>

                {/* Mid-Call Language Switcher — All 11 Major Indian Languages */}
                <div className="pt-2 border-t border-[#15181C]/8 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-[#4D535E]">
                      Switch Indian Language (11 Supported · Auto-Detects From Speech):
                    </span>
                    <span className="tabular-mono text-[11px] text-[#4D535E]">
                      {LANGUAGE_LABELS[callState.language]}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5" data-testid="language-switcher">
                    {SUPPORTED_LANGUAGES.map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        data-testid={`lang-btn-${lang}`}
                        onClick={() => onSwitchLanguage(lang)}
                        disabled={demoRunning}
                        className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          callState.language === lang
                            ? 'bg-[#15181C] text-[#FCFBF8]'
                            : 'bg-[#EAE5DB] text-[#15181C] hover:bg-[#DFD9CC]'
                        }`}
                      >
                        {LANGUAGE_SHORT_LABELS[lang]}
                      </button>
                    ))}
                  </div>
                </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Archival Live Case Folio & Decided Work Sheet */}
        <aside aria-label="Live Case Folio" className="lg:col-span-5 min-w-0 space-y-5">
          {/* Decided Work Summary Banner once Stage 5 finishes */}
          {isCallComplete && callState.assignedAgent && callState.caseNumber && (
            <div
              data-testid="decided-work-card"
              className="rounded-[20px] bg-[#FCFBF8] border border-[#1B7A56]/35 p-5 sm:p-6"
            >
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#1B7A56]">
                <span>Stage 7/7 · Decided Work Fixed &amp; Voice Updates Active</span>
                <span className="tabular-mono text-[#15181C]">{callState.caseNumber}</span>
              </div>

              <h2 className="mt-2 text-2xl sm:text-3xl text-[#15181C]">
                Home Visit Scheduled
              </h2>

              <dl className="mt-4 space-y-2.5 text-sm border-y border-[#15181C]/10 py-3.5">
                <div className="flex justify-between gap-4">
                  <dt className="text-[#4D535E]">Verified Agent</dt>
                  <dd className="font-semibold text-[#15181C] text-right">
                    {callState.assignedAgent.name} ({callState.assignedAgent.role})
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#4D535E]">Village Desk</dt>
                  <dd className="text-[#15181C] text-right">{callState.assignedAgent.villageKey}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#4D535E]">Visit Day &amp; Slot</dt>
                  <dd className="font-semibold text-[#15181C] text-right">
                    {pickLocale(
                      callState.confirmedVisitSlot ?? callState.assignedAgent.nextAvailableSlot,
                      callState.language,
                    )}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#4D535E]">Case Number (Spoken 2×)</dt>
                  <dd className="tabular-mono font-semibold text-[#C85A3A] text-right">
                    {callState.caseNumber}
                  </dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={() => onOpenAgentViewForVillage(callState.assignedAgent!.villageKey)}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-[12px] bg-[#1B7A56] px-4 py-2.5 text-xs font-semibold text-[#FCFBF8] hover:bg-[#156345] transition-colors cursor-pointer"
              >
                Open Persisted File in Local Agent Handoff
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Escalated Notice Card */}
          {isEscalated && (
            <div className="rounded-[20px] bg-[#FCFBF8] border border-[#B4690E]/40 p-5 sm:p-6">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#B4690E]">
                <AlertTriangle className="h-4 w-4" />
                <span>Transferred to Human Escalation Queue</span>
              </div>
              <p className="mt-2 text-sm text-[#4D535E]">
                All {confirmedCount} confirmed facts collected before escalation have been preserved so the citizen does not repeat anything.
              </p>
              <button
                type="button"
                onClick={onOpenHumanQueue}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-[12px] bg-[#15181C] px-4 py-2.5 text-xs font-semibold text-[#FCFBF8] hover:bg-[#2A2F37] transition-colors cursor-pointer"
              >
                Inspect Human Escalation Queue
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Live 8-Fact Verification Ledger */}
          <div className="rounded-[20px] bg-[#FCFBF8] border border-[#15181C]/12 p-5 sm:p-6">
            <div className="flex items-baseline justify-between gap-2 border-b border-[#15181C]/10 pb-3">
              <div>
                <h2 className="text-xl text-[#15181C]">8-Fact Verification Ledger</h2>
                <p className="text-xs text-[#4D535E]">
                  Collected once with mandatory read-back confirmation.
                </p>
              </div>
              <span className="tabular-mono text-xs font-semibold text-[#15181C]">
                {confirmedCount}/8
              </span>
            </div>

            <dl className="mt-3 divide-y divide-[#15181C]/8">
              {ledgerItems.map((item) => {
                const isActiveStep = callState.step === item.stepMatch;
                const isConfirming =
                  callState.pendingConfirmation?.step === item.stepMatch;
                return (
                  <div
                    key={item.num}
                    className="flex items-center justify-between gap-3 py-2.5 text-sm"
                  >
                    <dt className="flex items-center gap-2.5 min-w-0">
                      <span className="tabular-mono text-[11px] text-[#4D535E]">{item.num}</span>
                      <span
                        className={`truncate ${
                          isActiveStep ? 'font-semibold text-[#C85A3A]' : 'text-[#4D535E]'
                        }`}
                      >
                        {item.label}
                      </span>
                    </dt>
                    <dd className="text-right min-w-0 max-w-[62%]">
                      {item.value ? (
                        <span className="inline-flex items-start justify-end gap-1 font-medium text-[#15181C] break-words">
                          <Check className="mt-0.5 h-3.5 w-3.5 text-[#1B7A56] shrink-0" />
                          <span className="break-words">{item.value}</span>
                        </span>
                      ) : isConfirming ? (
                        <span className="text-xs font-medium text-[#B4690E]">
                          Confirming…
                        </span>
                      ) : (
                        <span className="text-xs text-[#4D535E]/60">Pending</span>
                      )}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </div>

          {/* Compact 7-Stage Pipeline Guide when Idle (balances desktop 2-column rhythm) */}
          {callState.matchedSchemes.length === 0 && !isCallComplete && !isEscalated && (
            <div className="rounded-[20px] bg-[#FCFBF8] border border-[#15181C]/12 p-5 sm:p-6">
              <h2 className="text-xl text-[#15181C]">7-Stage Mediated Call Protocol</h2>
              <p className="mt-0.5 text-xs text-[#4D535E]">
                Connector and mediator — never files forms or collects private IDs on the phone.
              </p>
              <ol className="mt-3 space-y-2 text-xs text-[#4D535E]">
                <li className="flex gap-2.5">
                  <span className="tabular-mono w-10 shrink-0 whitespace-nowrap font-semibold text-[#C85A3A]">01</span>
                  <span><strong className="text-[#15181C]">Safety Promise</strong> — No Aadhaar number, OTP, or bank details ever asked.</span>
                </li>
                <li className="flex gap-2.5">
                  <span className="tabular-mono w-10 shrink-0 whitespace-nowrap font-semibold text-[#C85A3A]">02</span>
                  <span><strong className="text-[#15181C]">8 Core Questions</strong> — One at a time with mandatory read-back confirmation.</span>
                </li>
                <li className="flex gap-2.5">
                  <span className="tabular-mono w-10 shrink-0 whitespace-nowrap font-semibold text-[#C85A3A]">03–04</span>
                  <span><strong className="text-[#15181C]">Filter &amp; Near-Miss</strong> — ~75 Central + 11 Telangana schemes, plus 1-fact crop check (PMFBY).</span>
                </li>
                <li className="flex gap-2.5">
                  <span className="tabular-mono w-10 shrink-0 whitespace-nowrap font-semibold text-[#C85A3A]">05</span>
                  <span><strong className="text-[#15181C]">Unified Papers List</strong> — Split into Have It vs Missing; every scheme marked likely.</span>
                </li>
                <li className="flex gap-2.5">
                  <span className="tabular-mono w-10 shrink-0 whitespace-nowrap font-semibold text-[#C85A3A]">06–07</span>
                  <span><strong className="text-[#15181C]">Decided Work &amp; Voice Updates</strong> — Named local agent, fixed visit slot, case number spoken twice, and automated callbacks.</span>
                </li>
              </ol>
            </div>
          )}

          {/* Live Matched Schemes & Unified Papers List (once Stage 2/3/4 reached) */}
          {callState.matchedSchemes.length > 0 && (
            <div className="rounded-[20px] bg-[#FCFBF8] border border-[#15181C]/12 p-5 sm:p-6 space-y-5">
              <div>
                <div className="flex items-baseline justify-between gap-2 border-b border-[#15181C]/10 pb-3">
                  <div>
                    <h2 className="text-xl text-[#15181C]">Matched Schemes</h2>
                    <p className="text-xs text-[#4D535E]">
                      Every scheme is &ldquo;likely — verify at home&rdquo;, never pre-approved.
                    </p>
                  </div>
                  <span className="tabular-mono text-xs font-semibold text-[#1B7A56]">
                    {callState.matchedSchemes.length} likely
                  </span>
                </div>

                <ul className="mt-3 divide-y divide-[#15181C]/8 max-h-[260px] overflow-y-auto pr-1">
                  {callState.matchedSchemes.map(({ scheme, matchedViaNearMiss }) => (
                    <li key={scheme.id} className="py-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-[#15181C] leading-snug">
                          {scheme.name}
                        </p>
                        <span className="text-[11px] font-medium text-[#4D535E] whitespace-nowrap shrink-0">
                          {scheme.level === 'telangana' ? 'Telangana' : 'Central'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#4D535E]">
                        Likely — to be confirmed with your documents at home
                        {matchedViaNearMiss ? ' · Unlocked via near-miss check' : ''}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>

              {(callState.papers.have.length > 0 || callState.papers.missing.length > 0) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="rounded-[12px] bg-[#1B7A56]/8 border border-[#1B7A56]/20 p-3.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1B7A56]">
                      <FileCheck2 className="h-3.5 w-3.5" />
                      Have It (Keep Ready)
                    </div>
                    <ul className="mt-2 space-y-1 text-xs text-[#15181C]">
                      {callState.papers.have.length > 0 ? (
                        callState.papers.have.map((doc) => (
                          <li key={doc}>• {DOCUMENT_LABELS[doc].en}</li>
                        ))
                      ) : (
                        <li className="text-[#4D535E]">None listed yet</li>
                      )}
                    </ul>
                  </div>

                  <div className="rounded-[12px] bg-[#B4690E]/8 border border-[#B4690E]/20 p-3.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#B4690E]">
                      <FileWarning className="h-3.5 w-3.5" />
                      Missing (Agent Helps)
                    </div>
                    <ul className="mt-2 space-y-1 text-xs text-[#15181C]">
                      {callState.papers.missing.length > 0 ? (
                        callState.papers.missing.map((doc) => (
                          <li key={doc}>• {DOCUMENT_LABELS[doc].en}</li>
                        ))
                      ) : (
                        <li className="text-[#4D535E]">All required papers ready</li>
                      )}
                    </ul>
                  </div>
                </div>
              )}

              {isCallComplete && (
                <div className="rounded-[12px] bg-[#EAE5DB]/55 p-3.5 text-xs text-[#4D535E]">
                  <div className="flex items-center gap-1.5 font-semibold text-[#15181C] mb-1">
                    <CalendarClock className="h-3.5 w-3.5 text-[#C85A3A]" />
                    Stage 6 · Yearly Reminders Logged
                  </div>
                  <p>
                    PMFBY Kharif ~31 Jul / Rabi ~31 Dec · IGNOAPS life certificate every November · Ration e-KYC every 5 years.
                  </p>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
