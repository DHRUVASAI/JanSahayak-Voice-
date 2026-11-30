import { useCallback, useEffect, useRef, useState } from 'react';
import { CitizenCallView } from './components/CitizenCallView';
import { HumanQueueView } from './components/HumanQueueView';
import { LocalAgentView } from './components/LocalAgentView';
import { LANGUAGE_LABELS, pickLocale } from './data/i18n';
import { VERIFIED_VILLAGE_KEYS } from './data/villageAgents';
import {
  applyGroundedQaOverride,
  applyLiveExtractedFacts,
  applyMlUnderstanding,
  createInitialCallState,
  createSentenceStreamEmitter,
  escalateToHuman,
  needsMlUnderstanding,
  processCallerTurn,
  simulateNoiseTurn,
  splitIntoSpeechSentences,
  startCall,
  streamAgentResponse,
  switchCallLanguage,
} from './engine/fsm';
import {
  AiCapabilities,
  fetchAiCapabilities,
  searchGroundedQa,
  streamUnderstandUtteranceWithMl,
  transcribeAudioClip,
} from './engine/geminiOptional';
import {
  AudioClipRecorderHandle,
  isAudioClipRecordingSupported,
  startAudioClipRecording,
} from './engine/audioTranscribe';
import {
  connectLiveVoiceSession,
  LiveVoiceSessionHandle,
} from './engine/liveVoiceClient';
import {
  deleteDialectMapping,
  DialectMapping,
  DialectSlot,
  exportDialectMemoryJsonl,
  getTopDialectFewShotExamples,
  loadDialectMemory,
  saveDialectMapping,
} from './engine/dialectMemory';
import { buildGroundedQaContext } from './engine/qa';
import { redactSensitivePii } from './engine/pii';
import {
  beginSpeechStream,
  getActiveIndianVoiceLabel,
  isSpeechRecognitionSupported,
  SpeechStreamSession,
  startListening,
  startVoiceActivityMonitor,
  stopSpeaking,
  unlockAudioEngine,
  VoicePace,
} from './engine/speech';
import {
  buildAuditExportPayload,
  loadCases,
  loadEscalationQueue,
  saveCase,
  saveEscalationTicket,
  toggleEscalationResolved,
  updateCaseStatus,
} from './engine/storage';
import {
  CallState,
  CaseStatus,
  EscalationTicket,
  HandoffCase,
  SupportedLanguage,
} from './types/welfare';

type ActiveView = 'citizen' | 'agent' | 'queue';

const ACCEPTANCE_DEMO_SCRIPT = [
  'Yes, please begin',
  '62',
  'Yes',
  'Man',
  'Yes',
  'Gajwel, Siddipet, Telangana',
  'Yes',
  'Farmer',
  'Yes',
  'Low income',
  'Yes',
  'I have Aadhaar and ration card',
  'Yes',
  'No',
  'Yes',
  'OBC',
  'Yes',
  'Yes, I sowed a crop this season',
  'Yes, Tuesday morning works',
];

function isCallStateLive(state: CallState): boolean {
  return (
    state.step !== 'IDLE' &&
    state.step !== 'DECIDED_WORK_COMPLETE' &&
    state.step !== 'ESCALATED_TO_HUMAN'
  );
}

function normalizeForSpeechCompare(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\s.,!?;:'"’“”–—\-।॥]+/g, ' ')
    .trim();
}

export default function App() {
  const [currentPath, setCurrentPath] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/',
  );
  const [activeView, setActiveView] = useState<ActiveView>('citizen');
  const [callState, setCallState] = useState<CallState>(() => createInitialCallState('en'));
  const [cases, setCases] = useState<HandoffCase[]>(() => loadCases());
  const [queue, setQueue] = useState<EscalationTicket[]>(() => loadEscalationQueue());
  const [dialectMappings, setDialectMappings] = useState<DialectMapping[]>(() =>
    loadDialectMemory(),
  );
  const [selectedVillage, setSelectedVillage] = useState<string>(VERIFIED_VILLAGE_KEYS[0]);

  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [voiceLevel, setVoiceLevel] = useState(0);
  const [voiceDetected, setVoiceDetected] = useState(false);
  const [voicePace, setVoicePace] = useState<VoicePace>('normal');
  const [aiCapabilities, setAiCapabilities] = useState<AiCapabilities>({
    hdIndianVoiceAvailable: false,
    searchGroundingAvailable: false,
    audioTranscribeAvailable: false,
    liveVoiceAvailable: false,
  });
  const [callMode, setCallMode] = useState<'guided' | 'live'>('guided');
  const [liveStatus, setLiveStatus] = useState<'disconnected' | 'connecting' | 'connected'>(
    'disconnected',
  );
  const [isRecordingClip, setIsRecordingClip] = useState(false);
  const [isTranscribingClip, setIsTranscribingClip] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [speakerMuted, setSpeakerMuted] = useState(false);
  const [micMuted, setMicMuted] = useState(false);
  const [micNotice, setMicNotice] = useState<string | null>(null);
  const [demoRunning, setDemoRunning] = useState(false);

  const stopMicRef = useRef<(() => void) | null>(null);
  const stopVadRef = useRef<(() => void) | null>(null);
  const clipRecorderRef = useRef<AudioClipRecorderHandle | null>(null);
  const liveSessionRef = useRef<LiveVoiceSessionHandle | null>(null);
  const autoListenTimerRef = useRef<number | null>(null);
  const activeSpeechStreamRef = useRef<SpeechStreamSession | null>(null);
  const activeTurnIdRef = useRef<number>(0);
  const inFlightSubmitRef = useRef<boolean>(false);
  const callStateRef = useRef<CallState>(callState);
  callStateRef.current = callState;
  const aiCapabilitiesRef = useRef<AiCapabilities>(aiCapabilities);
  aiCapabilitiesRef.current = aiCapabilities;
  const callModeRef = useRef<'guided' | 'live'>(callMode);
  callModeRef.current = callMode;
  const speakerMutedRef = useRef<boolean>(speakerMuted);
  speakerMutedRef.current = speakerMuted;
  const micMutedRef = useRef<boolean>(micMuted);
  micMutedRef.current = micMuted;
  const voicePaceRef = useRef<VoicePace>(voicePace);
  voicePaceRef.current = voicePace;
  const isSpeakingRef = useRef<boolean>(isSpeaking);
  isSpeakingRef.current = isSpeaking;
  const isProcessingRef = useRef<boolean>(isProcessing);
  isProcessingRef.current = isProcessing;
  const demoRunningRef = useRef<boolean>(demoRunning);
  demoRunningRef.current = demoRunning;
  const micBlockedRef = useRef<boolean>(false);
  const submitHandlerRef = useRef<(text: string) => Promise<void>>(async () => {});
  const demoTimersRef = useRef<number[]>([]);

  const clearAutoListenTimer = useCallback(() => {
    if (autoListenTimerRef.current !== null) {
      window.clearTimeout(autoListenTimerRef.current);
      autoListenTimerRef.current = null;
    }
  }, []);

  const stopAudioCapture = useCallback(() => {
    clearAutoListenTimer();
    stopMicRef.current?.();
    stopMicRef.current = null;
    stopVadRef.current?.();
    stopVadRef.current = null;
    setIsListening(false);
    setVoiceLevel(0);
    setVoiceDetected(false);
  }, [clearAutoListenTimer]);

  const clearDemoTimers = useCallback(() => {
    for (const id of demoTimersRef.current) {
      window.clearTimeout(id);
    }
    demoTimersRef.current = [];
    setDemoRunning(false);
    demoRunningRef.current = false;
  }, []);

  /**
   * Starts hands-free interactive listening whenever the call is active,
   * mic is unmuted, and agent is not speaking or processing.
   */
  const beginHandsFreeListening = useCallback(() => {
    clearAutoListenTimer();
    const state = callStateRef.current;

    if (
      callModeRef.current === 'live' ||
      liveSessionRef.current !== null ||
      !isCallStateLive(state) ||
      micMutedRef.current ||
      demoRunningRef.current ||
      isSpeakingRef.current ||
      isProcessingRef.current ||
      micBlockedRef.current
    ) {
      return;
    }

    if (!isSpeechRecognitionSupported()) {
      micBlockedRef.current = true;
      setMicNotice('Live browser microphone recognition is unavailable here — type your reply below.');
      return;
    }

    // Avoid starting a duplicate recognition session
    if (stopMicRef.current) return;

    setMicNotice(null);
    setIsListening(true);

    let vadCancelled = false;
    let gotFinal = false;
    let fatalError = false;

    void startVoiceActivityMonitor({
      onLevel: (level, active) => {
        if (vadCancelled) return;
        setVoiceLevel(level);
        if (active) setVoiceDetected(true);
        else if (level < 0.05) setVoiceDetected(false);
      },
    }).then((stopVad) => {
      if (vadCancelled) {
        stopVad();
      } else {
        stopVadRef.current = stopVad;
      }
    });

    const stopFn = startListening({
      language: state.language,
      onSpeechStart: () => setVoiceDetected(true),
      onSpeechEnd: () => setVoiceDetected(false),
      onInterim: (text) => {
        setVoiceDetected(true);
        setInterimTranscript(text);
      },
      onFinal: (finalText) => {
        gotFinal = true;
        vadCancelled = true;
        stopMicRef.current = null;
        stopVadRef.current?.();
        stopVadRef.current = null;
        setInterimTranscript('');
        setIsListening(false);
        setVoiceLevel(0);
        setVoiceDetected(false);
        void submitHandlerRef.current(finalText);
      },
      onError: (reason) => {
        if (reason === 'unsupported') {
          fatalError = true;
          micBlockedRef.current = true;
          setMicNotice('Live browser microphone recognition is unavailable here — type your reply below.');
        } else if (reason === 'not-allowed' || reason === 'service-not-allowed') {
          fatalError = true;
          micBlockedRef.current = true;
          setMicNotice('Microphone access was blocked — allow mic permission or type below.');
        } else if (reason === 'audio-capture') {
          fatalError = true;
          micBlockedRef.current = true;
          setMicNotice('No microphone detected — connect a mic or type your reply below.');
        }
      },
      onEnd: () => {
        vadCancelled = true;
        stopMicRef.current = null;
        stopVadRef.current?.();
        stopVadRef.current = null;
        setIsListening(false);
        setVoiceLevel(0);
        setVoiceDetected(false);
        setInterimTranscript('');

        // Seamlessly keep listening hands-free on silence timeout while call is live & unmuted
        if (
          !gotFinal &&
          !fatalError &&
          isCallStateLive(callStateRef.current) &&
          !micMutedRef.current &&
          !demoRunningRef.current &&
          !isSpeakingRef.current &&
          !isProcessingRef.current
        ) {
          autoListenTimerRef.current = window.setTimeout(() => {
            beginHandsFreeListening();
          }, 320);
        }
      },
    });

    if (stopFn) {
      stopMicRef.current = () => {
        vadCancelled = true;
        gotFinal = true;
        stopFn();
      };
    } else {
      vadCancelled = true;
      setIsListening(false);
    }
  }, [clearAutoListenTimer]);

  const scheduleHandsFreeResume = useCallback(
    (delayMs = 200) => {
      clearAutoListenTimer();
      autoListenTimerRef.current = window.setTimeout(() => {
        beginHandsFreeListening();
      }, delayMs);
    },
    [beginHandsFreeListening, clearAutoListenTimer],
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeView, currentPath]);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateHome = useCallback((view: ActiveView = 'citizen') => {
    if (typeof window !== 'undefined' && window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
      setCurrentPath('/');
    }
    setActiveView(view);
  }, []);

  useEffect(() => {
    let active = true;
    void fetchAiCapabilities().then((caps) => {
      if (active) setAiCapabilities(caps);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      activeTurnIdRef.current += 1;
      clearDemoTimers();
      stopAudioCapture();
      clipRecorderRef.current?.cancel();
      clipRecorderRef.current = null;
      liveSessionRef.current?.disconnect();
      liveSessionRef.current = null;
      activeSpeechStreamRef.current?.cancel();
      activeSpeechStreamRef.current = null;
      stopSpeaking();
    };
  }, [clearDemoTimers, stopAudioCapture]);

  const openSpeechStream = useCallback(
    (lang: SupportedLanguage): SpeechStreamSession => {
      stopAudioCapture();
      activeSpeechStreamRef.current?.cancel();
      const stream = beginSpeechStream(lang, {
        muted: speakerMutedRef.current,
        pace: voicePaceRef.current,
        onStart: () => {
          isSpeakingRef.current = true;
          setIsSpeaking(true);
        },
        onEnd: () => {
          if (activeSpeechStreamRef.current === stream) {
            activeSpeechStreamRef.current = null;
          }
          isSpeakingRef.current = false;
          setIsSpeaking(false);
          if (isCallStateLive(callStateRef.current) && !micMutedRef.current && !demoRunningRef.current) {
            scheduleHandsFreeResume(190);
          }
        },
      });
      activeSpeechStreamRef.current = stream;
      return stream;
    },
    [scheduleHandsFreeResume, stopAudioCapture],
  );

  const speakUtterance = useCallback(
    (text: string, lang: SupportedLanguage) => {
      const stream = openSpeechStream(lang);
      isSpeakingRef.current = true;
      setIsSpeaking(true);
      streamAgentResponse(text, (sentence) => {
        stream.pushSentence(sentence);
      });
      stream.finish();
    },
    [openSpeechStream],
  );

  const handleReplayLast = useCallback(() => {
    unlockAudioEngine();
    const lastAgent = [...callStateRef.current.transcript]
      .reverse()
      .find((entry) => entry.speaker === 'agent');
    if (!lastAgent) return;
    speakUtterance(lastAgent.text, lastAgent.language);
  }, [speakUtterance]);

  const handleStopSpeaking = useCallback(() => {
    activeSpeechStreamRef.current?.cancel();
    activeSpeechStreamRef.current = null;
    stopSpeaking();
    isSpeakingRef.current = false;
    setIsSpeaking(false);
    if (isCallStateLive(callStateRef.current) && !micMutedRef.current && !demoRunningRef.current) {
      scheduleHandsFreeResume(150);
    }
  }, [scheduleHandsFreeResume]);

  const applyTurnResult = useCallback(
    (result: ReturnType<typeof processCallerTurn>, options?: { silentSpeech?: boolean }) => {
      setCallState(result.nextState);
      callStateRef.current = result.nextState;

      if (result.createdCase) {
        const updatedCases = saveCase(result.createdCase);
        setCases(updatedCases);
        setSelectedVillage(result.createdCase.villageKey);
      }

      if (result.createdEscalation) {
        const updatedQueue = saveEscalationTicket(result.createdEscalation);
        setQueue(updatedQueue);
      }

      // Refresh Dialect Memory state immediately when usage increments or a new phrase is learned
      setDialectMappings(loadDialectMemory());

      if (!options?.silentSpeech) {
        speakUtterance(result.agentUtterance, result.detectedLanguage);
      }
    },
    [speakUtterance],
  );

  const startLiveAiVoiceCall = useCallback(async () => {
    unlockAudioEngine();
    clearDemoTimers();
    stopAudioCapture();
    activeSpeechStreamRef.current?.cancel();
    activeSpeechStreamRef.current = null;
    stopSpeaking();
    liveSessionRef.current?.disconnect();
    liveSessionRef.current = null;

    const activeLang = callStateRef.current.language;
    const baseLiveState: CallState = {
      ...createInitialCallState(activeLang),
      step: 'GREETING_AND_SAFETY',
      stageNumber: 0,
    };
    setCallState(baseLiveState);
    callStateRef.current = baseLiveState;
    setMicMuted(false);
    micMutedRef.current = false;
    setMicNotice(null);
    setLiveStatus('connecting');

    try {
      const handle = await connectLiveVoiceSession({
        language: activeLang,
        micMuted: false,
        speakerMuted: speakerMutedRef.current,
        callbacks: {
          onStatusChange: (status) => {
            setLiveStatus(status);
            setIsListening(status === 'connected' && !micMutedRef.current);
          },
          onSpeakingChange: (speaking) => {
            isSpeakingRef.current = speaking;
            setIsSpeaking(speaking);
          },
          onVoiceLevel: (level, active) => {
            setVoiceLevel(level);
            setVoiceDetected(active);
          },
          onInputTranscript: (chunkText) => {
            const pii = redactSensitivePii(chunkText);
            const clean = pii.sanitizedText.trim();
            if (!clean) return;
            setCallState((prev) => {
              const last = prev.transcript[prev.transcript.length - 1];
              const nextTranscript =
                last && last.speaker === 'citizen' && last.badge === 'live_voice'
                  ? [
                      ...prev.transcript.slice(0, -1),
                      {
                        ...last,
                        text: `${last.text} ${clean}`.replace(/\s+/g, ' ').trim(),
                        badge: pii.redacted ? ('redacted' as const) : ('live_voice' as const),
                      },
                    ]
                  : [
                      ...prev.transcript,
                      {
                        id: `live-c-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                        speaker: 'citizen' as const,
                        text: clean,
                        language: prev.language,
                        timestamp: new Date().toISOString(),
                        badge: pii.redacted ? ('redacted' as const) : ('live_voice' as const),
                      },
                    ];
              const updated: CallState = {
                ...prev,
                redactionCount: prev.redactionCount + (pii.redacted ? 1 : 0),
                transcript: nextTranscript,
              };
              callStateRef.current = updated;
              return updated;
            });
          },
          onOutputTranscript: (chunkText) => {
            const clean = redactSensitivePii(chunkText).sanitizedText.trim();
            if (!clean) return;
            setCallState((prev) => {
              const last = prev.transcript[prev.transcript.length - 1];
              const nextTranscript =
                last && last.speaker === 'agent' && (last.badge === 'live_voice' || last.badge === 'search_grounded')
                  ? [
                      ...prev.transcript.slice(0, -1),
                      {
                        ...last,
                        text: `${last.text} ${clean}`.replace(/\s+/g, ' ').trim(),
                      },
                    ]
                  : [
                      ...prev.transcript,
                      {
                        id: `live-a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                        speaker: 'agent' as const,
                        text: clean,
                        language: prev.language,
                        timestamp: new Date().toISOString(),
                        badge: 'live_voice' as const,
                      },
                    ];
              const updated: CallState = { ...prev, transcript: nextTranscript };
              callStateRef.current = updated;
              return updated;
            });
          },
          onFactsExtracted: (facts) => {
            setCallState((prev) => {
              const updated = applyLiveExtractedFacts(prev, facts);
              callStateRef.current = updated;
              return updated;
            });
          },
          onSearchSources: (sources) => {
            if (!sources.length) return;
            setCallState((prev) => {
              const revIdx = [...prev.transcript].reverse().findIndex((e) => e.speaker === 'agent');
              if (revIdx < 0) return prev;
              const targetIdx = prev.transcript.length - 1 - revIdx;
              const nextTranscript = prev.transcript.map((entry, idx) =>
                idx === targetIdx
                  ? { ...entry, badge: 'search_grounded' as const, sources }
                  : entry,
              );
              const updated: CallState = { ...prev, transcript: nextTranscript };
              callStateRef.current = updated;
              return updated;
            });
          },
          onError: (message) => {
            setMicNotice(message);
          },
        },
      });
      liveSessionRef.current = handle;
    } catch (err) {
      setLiveStatus('disconnected');
      setIsListening(false);
      const errMsg = err instanceof Error ? err.message : 'Live AI Voice unavailable.';
      setMicNotice(`${errMsg} Switched to Guided 7-Stage Voice Call.`);
      setCallMode('guided');
      callModeRef.current = 'guided';
      const fallbackStart = startCall(activeLang);
      applyTurnResult(fallbackStart);
    }
  }, [applyTurnResult, clearDemoTimers, stopAudioCapture]);

  const handleStartCall = useCallback(() => {
    unlockAudioEngine();
    if (callModeRef.current === 'live' && aiCapabilitiesRef.current.liveVoiceAvailable) {
      void startLiveAiVoiceCall();
      return;
    }
    clearDemoTimers();
    micBlockedRef.current = false;
    setMicMuted(false);
    micMutedRef.current = false;
    setMicNotice(null);
    const res = startCall(callStateRef.current.language, {
      languageLocked: callStateRef.current.languageLocked,
    });
    applyTurnResult(res);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [applyTurnResult, clearDemoTimers, startLiveAiVoiceCall]);

  const handleNewCall = useCallback(() => {
    activeTurnIdRef.current += 1;
    inFlightSubmitRef.current = false;
    clearDemoTimers();
    stopAudioCapture();
    clipRecorderRef.current?.cancel();
    clipRecorderRef.current = null;
    setIsRecordingClip(false);
    setIsTranscribingClip(false);
    liveSessionRef.current?.disconnect();
    liveSessionRef.current = null;
    setLiveStatus('disconnected');
    setInterimTranscript('');
    setMicNotice(null);
    setIsProcessing(false);
    isProcessingRef.current = false;
    activeSpeechStreamRef.current?.cancel();
    activeSpeechStreamRef.current = null;
    stopSpeaking();
    isSpeakingRef.current = false;
    setIsSpeaking(false);
    const fresh = createInitialCallState(callStateRef.current.language, {
      languageLocked: callStateRef.current.languageLocked,
    });
    setCallState(fresh);
    callStateRef.current = fresh;
  }, [clearDemoTimers, stopAudioCapture]);

  const handleSubmitCallerInput = useCallback(
    async (rawText: string) => {
      // Forward typed/transcribed utterances directly into active Gemini Live session when Live Voice mode is connected
      if (callModeRef.current === 'live' && liveSessionRef.current) {
        const pii = redactSensitivePii(rawText);
        const clean = pii.sanitizedText.trim();
        if (!clean) return;
        setCallState((prev) => {
          const updated: CallState = {
            ...prev,
            redactionCount: prev.redactionCount + (pii.redacted ? 1 : 0),
            transcript: [
              ...prev.transcript,
              {
                id: `live-t-${Date.now()}`,
                speaker: 'citizen',
                text: clean,
                language: prev.language,
                timestamp: new Date().toISOString(),
                badge: pii.redacted ? 'redacted' : 'live_voice',
              },
            ],
          };
          callStateRef.current = updated;
          return updated;
        });
        liveSessionRef.current.sendText(clean);
        return;
      }

      // DAT-04 Idempotency: ignore rapid double-clicks while a turn is already committing
      if (inFlightSubmitRef.current) return;
      inFlightSubmitRef.current = true;

      try {
        unlockAudioEngine();
        // VOX-04 Barge-in: immediately stop any ongoing agent TTS when caller responds
        activeSpeechStreamRef.current?.cancel();
        activeSpeechStreamRef.current = null;
        stopSpeaking();
        isSpeakingRef.current = false;
        setIsSpeaking(false);
        stopAudioCapture();
        const current = callStateRef.current;
        setMicNotice(null);

        if (current.step === 'IDLE') {
          const started = startCall(current.language, {
            languageLocked: current.languageLocked,
          });
          applyTurnResult(started);
          return;
        }

        const turnId = activeTurnIdRef.current + 1;
        activeTurnIdRef.current = turnId;

        const piiCheck = redactSensitivePii(rawText);
        const firstPass = processCallerTurn(current, rawText);

        // Google Search Grounded Mid-Call Q&A (`gemini-4-hydrogen` + `googleSearch`):
        // Grounds open caller welfare questions in live official web results with clickable source links,
        // while preserving 100% deterministic 85-scheme catalogue fallback in zero-key mode.
        if (firstPass.answeredMidCallQuestion && aiCapabilitiesRef.current.searchGroundingAvailable) {
          setIsProcessing(true);
          isProcessingRef.current = true;
          try {
            const searchRes = await searchGroundedQa({
              question: piiCheck.sanitizedText,
              language: firstPass.detectedLanguage,
              catalogueContext: buildGroundedQaContext(piiCheck.sanitizedText),
            });
            if (activeTurnIdRef.current !== turnId) return;
            setIsProcessing(false);
            isProcessingRef.current = false;

            if (searchRes.grounded && searchRes.answer) {
              const groundedTurn = applyGroundedQaOverride(
                current,
                rawText,
                searchRes.answer,
                searchRes.sources ?? [],
                firstPass.detectedLanguage,
              );
              applyTurnResult(groundedTurn);
              return;
            }
          } catch {
            if (activeTurnIdRef.current !== turnId) return;
            setIsProcessing(false);
            isProcessingRef.current = false;
          }
          applyTurnResult(firstPass);
          return;
        }

        // Stream-processing pipeline: invoke SSE `/api/understand-stream` when deterministic parser
        // didn't capture colloquial phrasing, side questions, or unparsed multi-fact details, and
        // begin TTS speech synthesis the instant Sentence #1 finishes generating!
        if (needsMlUnderstanding(current, firstPass, piiCheck.sanitizedText)) {
          setIsProcessing(true);
          isProcessingRef.current = true;

          const liveStreamHolder: { current: SpeechStreamSession | null } = { current: null };
          const streamLang = firstPass.detectedLanguage;
          const emitter = createSentenceStreamEmitter((sentence) => {
            if (activeTurnIdRef.current !== turnId) return;
            if (!liveStreamHolder.current) {
              liveStreamHolder.current = openSpeechStream(streamLang);
              isSpeakingRef.current = true;
              setIsSpeaking(true);
            }
            liveStreamHolder.current.pushSentence(sentence);
          });

          try {
            const mlResult = await streamUnderstandUtteranceWithMl(
              {
                step: current.step,
                utterance: piiCheck.sanitizedText,
                language: streamLang,
                awaitingConfirmation: Boolean(current.pendingConfirmation),
                pendingSummary: current.pendingConfirmation
                  ? pickLocale(current.pendingConfirmation.spokenSummary, streamLang)
                  : undefined,
                activeNearMissQuestion: current.activeNearMiss?.nearMiss
                  ? pickLocale(current.activeNearMiss.nearMiss.question, streamLang)
                  : undefined,
                dialectExamples: getTopDialectFewShotExamples(16),
                qaContext: firstPass.answeredMidCallQuestion
                  ? buildGroundedQaContext(piiCheck.sanitizedText)
                  : undefined,
              },
              {
                onSpeechDelta: (delta) => {
                  if (activeTurnIdRef.current !== turnId) return;
                  emitter.push(delta);
                },
              },
            );

            if (activeTurnIdRef.current !== turnId) {
              liveStreamHolder.current?.cancel();
              return;
            }

            emitter.flush();
            setIsProcessing(false);
            isProcessingRef.current = false;

            const smartResult = mlResult.enhanced
              ? applyMlUnderstanding(current, rawText, mlResult)
              : null;
            const finalResult = smartResult ?? firstPass;
            const alreadySpoken = emitter.getEmittedSentences();
            const activeLiveStream = liveStreamHolder.current;

            if (activeLiveStream && alreadySpoken.length > 0) {
              const spokenNorms = alreadySpoken.map(normalizeForSpeechCompare);
              const allSentences = splitIntoSpeechSentences(finalResult.agentUtterance);
              const remaining: string[] = [];

              let consumedIdx = 0;
              for (const sentence of allSentences) {
                const norm = normalizeForSpeechCompare(sentence);
                if (
                  consumedIdx < spokenNorms.length &&
                  (norm === spokenNorms[consumedIdx] ||
                    spokenNorms[consumedIdx].includes(norm) ||
                    norm.includes(spokenNorms[consumedIdx]))
                ) {
                  consumedIdx += 1;
                  continue;
                }
                remaining.push(sentence);
              }

              for (const rem of remaining) {
                activeLiveStream.pushSentence(rem);
              }
              activeLiveStream.finish();
              applyTurnResult(finalResult, { silentSpeech: true });
              return;
            }

            applyTurnResult(finalResult);
            return;
          } catch {
            if (activeTurnIdRef.current !== turnId) {
              liveStreamHolder.current?.cancel();
              return;
            }
            liveStreamHolder.current?.cancel();
            setIsProcessing(false);
            isProcessingRef.current = false;
          }
        }

        applyTurnResult(firstPass);
      } finally {
        inFlightSubmitRef.current = false;
      }
    },
    [applyTurnResult, openSpeechStream, stopAudioCapture],
  );

  submitHandlerRef.current = handleSubmitCallerInput;

  const handleToggleMicMute = useCallback(() => {
    unlockAudioEngine();
    setMicMuted((prev) => {
      const nextMuted = !prev;
      micMutedRef.current = nextMuted;
      if (liveSessionRef.current) {
        liveSessionRef.current.setMicMuted(nextMuted);
        setIsListening(!nextMuted);
        return nextMuted;
      }
      if (nextMuted) {
        stopAudioCapture();
        setInterimTranscript('');
      } else {
        micBlockedRef.current = false;
        setMicNotice(null);
        if (isCallStateLive(callStateRef.current) && !isSpeakingRef.current && !isProcessingRef.current) {
          scheduleHandsFreeResume(80);
        }
      }
      return nextMuted;
    });
  }, [scheduleHandsFreeResume, stopAudioCapture]);

  const handleToggleSpeakerMute = useCallback(() => {
    unlockAudioEngine();
    setSpeakerMuted((prev) => {
      const next = !prev;
      speakerMutedRef.current = next;
      if (liveSessionRef.current) {
        liveSessionRef.current.setSpeakerMuted(next);
        return next;
      }
      if (next) {
        activeSpeechStreamRef.current?.cancel();
        activeSpeechStreamRef.current = null;
        stopSpeaking();
        isSpeakingRef.current = false;
        setIsSpeaking(false);
        if (isCallStateLive(callStateRef.current) && !micMutedRef.current) {
          scheduleHandsFreeResume(120);
        }
      }
      return next;
    });
  }, [scheduleHandsFreeResume]);

  /**
   * Dedicated HD Audio Transcription (`gemini-3.5-transcribe`):
   * Click once to record a microphone clip in any browser; click again to stop and transcribe
   * with rural dialect hints, then submit straight into the active call flow.
   */
  const handleToggleRecordClip = useCallback(async () => {
    unlockAudioEngine();
    if (isTranscribingClip) return;

    if (clipRecorderRef.current) {
      const activeRec = clipRecorderRef.current;
      clipRecorderRef.current = null;
      setIsRecordingClip(false);
      setIsTranscribingClip(true);
      setVoiceLevel(0);
      setVoiceDetected(false);
      setMicNotice('Transcribing voice clip with Gemini HD Speech...');

      try {
        const clip = await activeRec.stopAndEncode();
        const hints = dialectMappings.slice(0, 14).map((m) => m.phrase);
        const result = await transcribeAudioClip({
          audioBase64: clip.audioBase64,
          mimeType: clip.mimeType,
          language: callStateRef.current.language,
          dialectHints: hints,
        });
        setIsTranscribingClip(false);
        if (result.transcribed && result.text) {
          setMicNotice(null);
          await submitHandlerRef.current(result.text);
        } else {
          setMicNotice(result.error || 'Could not hear speech clearly — please try again.');
        }
      } catch (err) {
        setIsTranscribingClip(false);
        setMicNotice(err instanceof Error ? err.message : 'Audio transcription failed.');
      }
      return;
    }

    if (!isAudioClipRecordingSupported()) {
      setMicNotice('Audio recording is not supported in this browser — type your reply below.');
      return;
    }

    try {
      stopAudioCapture();
      activeSpeechStreamRef.current?.cancel();
      stopSpeaking();
      setMicNotice('Recording voice clip — tap "Stop & Transcribe" when finished speaking...');
      const handle = await startAudioClipRecording({
        onLevel: (level, active) => {
          setVoiceLevel(level);
          setVoiceDetected(active);
        },
      });
      clipRecorderRef.current = handle;
      setIsRecordingClip(true);
    } catch {
      setIsRecordingClip(false);
      setMicNotice('Microphone permission was denied — allow mic access or type below.');
    }
  }, [dialectMappings, isTranscribingClip, stopAudioCapture]);

  const handleRunAcceptanceDemo = useCallback(() => {
    unlockAudioEngine();
    clearDemoTimers();
    stopAudioCapture();
    stopSpeaking();
    isSpeakingRef.current = false;
    setIsSpeaking(false);
    setMicNotice(null);
    setDemoRunning(true);
    demoRunningRef.current = true;

    const startRes = startCall('en');
    applyTurnResult(startRes, { silentSpeech: true });

    let runningState = startRes.nextState;
    const stepDelayMs = 210;

    ACCEPTANCE_DEMO_SCRIPT.forEach((utterance, idx) => {
      const timerId = window.setTimeout(() => {
        const res = processCallerTurn(runningState, utterance);
        runningState = res.nextState;
        const isLastStep = idx === ACCEPTANCE_DEMO_SCRIPT.length - 1;
        applyTurnResult(res, { silentSpeech: !isLastStep });
        if (isLastStep) {
          setDemoRunning(false);
          demoRunningRef.current = false;
        }
      }, (idx + 1) * stepDelayMs);
      demoTimersRef.current.push(timerId);
    });
  }, [applyTurnResult, clearDemoTimers, stopAudioCapture]);

  const handleSimulateNoise = useCallback(() => {
    unlockAudioEngine();
    const res = simulateNoiseTurn(callStateRef.current);
    applyTurnResult(res);
  }, [applyTurnResult]);

  const handleSwitchLanguage = useCallback(
    (lang: SupportedLanguage) => {
      unlockAudioEngine();
      const current = callStateRef.current;
      if (current.step === 'IDLE') {
        const switched = switchCallLanguage(current, lang);
        setCallState(switched);
        callStateRef.current = switched;
        return;
      }

      const switchPhrases: Record<SupportedLanguage, { caller: string; agent: string }> = {
        en: { caller: 'Speak in English please', agent: 'Switched to English. Please go ahead.' },
        hi: { caller: 'हिन्दी में बात करें', agent: 'हिन्दी में बदल दिया गया है। कृपया बोलिए।' },
        te: { caller: 'తెలుగులో మాట్లాడండి', agent: 'తెలుగులోకి మార్చబడింది. దయచేసి చెప్పండి.' },
        ta: { caller: 'தமிழில் பேசுங்கள்', agent: 'தமிழுக்கு மாற்றப்பட்டது. சொல்லுங்கள்.' },
        kn: { caller: 'ಕನ್ನಡದಲ್ಲಿ ಮಾತನಾಡಿ', agent: 'ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಲಾಗಿದೆ. ಹೇಳಿ.' },
        ml: { caller: 'മലയാളത്തിൽ സംസാരിക്കൂ', agent: 'മലയാളത്തിലേക്ക് മാറ്റി. പറയൂ.' },
        mr: { caller: 'मराठीत बोला', agent: 'मराठीत बदलले आहे. कृपया बोला.' },
        bn: { caller: 'বাংলায় কথা বলুন', agent: 'বাংলায় পরিবর্তন করা হয়েছে। বলুন।' },
        gu: { caller: 'ગુજરાતીમાં વાત કરો', agent: 'ગુજરાતીમાં બદલવામાં આવ્યું છે. કહો.' },
        pa: { caller: 'ਪੰਜਾਬੀ ਵਿੱਚ ਗੱਲ ਕਰੋ', agent: 'ਪੰਜਾਬੀ ਵਿੱਚ ਬਦਲ ਦਿੱਤਾ ਗਿਆ ਹੈ। ਦੱਸੋ।' },
        or: { caller: 'ଓଡ଼ିଆରେ କଥା ହୁଅନ୍ତୁ', agent: 'ଓଡ଼ିଆକୁ ବଦଳାଯାଇଛି। କୁହନ୍ତୁ।' },
      };

      const chosen = switchPhrases[lang] ?? {
        caller: `Switch to ${LANGUAGE_LABELS[lang]}`,
        agent: `Switched to ${LANGUAGE_LABELS[lang]}. Please continue.`,
      };
      const switchedState = switchCallLanguage(current, lang, true);

      const now = new Date().toISOString();
      const updated: CallState = {
        ...switchedState,
        transcript: [
          ...switchedState.transcript,
          {
            id: `t-sw-c-${Date.now()}`,
            speaker: 'citizen',
            text: chosen.caller,
            language: lang,
            timestamp: now,
            badge: 'language_switch',
          },
          {
            id: `t-sw-a-${Date.now() + 1}`,
            speaker: 'agent',
            text: chosen.agent,
            language: lang,
            timestamp: now,
          },
        ],
      };

      setCallState(updated);
      callStateRef.current = updated;
      speakUtterance(chosen.agent, lang);
    },
    [speakUtterance],
  );

  const handleRequestHuman = useCallback(() => {
    unlockAudioEngine();
    const res = escalateToHuman(callStateRef.current, 'caller_requested_human');
    applyTurnResult(res);
  }, [applyTurnResult]);

  const handlePlayVoiceUpdate = useCallback((message: string, lang: SupportedLanguage) => {
    unlockAudioEngine();
    activeSpeechStreamRef.current?.cancel();
    const stream = beginSpeechStream(lang, {
      muted: false,
      pace: voicePaceRef.current,
      onStart: () => {
        isSpeakingRef.current = true;
        setIsSpeaking(true);
      },
      onEnd: () => {
        if (activeSpeechStreamRef.current === stream) {
          activeSpeechStreamRef.current = null;
        }
        isSpeakingRef.current = false;
        setIsSpeaking(false);
      },
    });
    activeSpeechStreamRef.current = stream;
    streamAgentResponse(message, (sentence) => stream.pushSentence(sentence));
    stream.finish();
  }, []);

  const handleUpdateCaseStatus = useCallback(
    (caseNumber: string, status: CaseStatus) => {
      const updated = updateCaseStatus(caseNumber, status);
      setCases(updated);
      // DAT-03: Audibly play the newly logged outbound citizen voice update in the citizen's language
      const updatedCase = updated.find((c) => c.caseNumber === caseNumber);
      const latestLog = updatedCase?.voiceUpdates[0];
      if (latestLog) {
        handlePlayVoiceUpdate(latestLog.message, latestLog.language);
      }
    },
    [handlePlayVoiceUpdate],
  );

  const handleToggleEscalationResolved = useCallback((ticketId: string) => {
    const updated = toggleEscalationResolved(ticketId);
    setQueue(updated);
  }, []);

  const handleExportAuditLog = useCallback(() => {
    const payload = buildAuditExportPayload(cases, queue);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jansahayak-audit-log-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [cases, queue]);

  const handleTeachDialectSlang = useCallback(
    (input: {
      phrase: string;
      language: SupportedLanguage;
      slot: DialectSlot;
      canonicalValue: string;
    }) => {
      const saved = saveDialectMapping({ ...input, source: 'manual' });
      if (!saved) {
        return {
          ok: false,
          error: 'Blocked: PII (Aadhaar, OTP, IFSC, or 6+ digit numbers) can never be saved to Dialect Memory.',
        };
      }
      setDialectMappings(loadDialectMemory());
      return { ok: true };
    },
    [],
  );

  const handleDeleteDialectMapping = useCallback((id: string) => {
    const updated = deleteDialectMapping(id);
    setDialectMappings(updated);
  }, []);

  const handleExportDialectJsonl = useCallback(() => {
    const jsonl = exportDialectMemoryJsonl();
    const blob = new Blob([jsonl], { type: 'application/x-ndjson' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jansahayak-dialect-training-${new Date().toISOString().slice(0, 10)}.jsonl`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, []);

  const openEscalationsCount = queue.filter((t) => !t.resolved).length;
  const isUnknownRoute = currentPath !== '/' && currentPath !== '/index.html';

  return (
    <div className="min-h-screen bg-[#F4F1EA] text-[#15181C] flex flex-col overflow-x-clip">
      {/* Static 2% opacity SVG paper-grain overlay */}
      <div className="paper-grain-overlay" aria-hidden="true" />

      {/* Clean Single-Row Desktop Top Bar (Responsive Mobile Stack) */}
      <header className="relative z-30 border-b border-[#15181C]/12 bg-[#F4F1EA]">
        <div className="mx-auto flex max-w-[1240px] flex-wrap sm:flex-nowrap items-center justify-between gap-x-4 gap-y-2 sm:gap-8 px-4 sm:px-6 py-2.5 sm:py-3">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigateHome('citizen')}
            className="font-editorial text-xl sm:text-[1.65rem] leading-none tracking-tight text-[#15181C] whitespace-nowrap shrink-0 cursor-pointer"
          >
            JanSahayak Voice
          </button>

          {/* Zone 2: Restrained 3-View Segmented Switcher */}
          <nav
            aria-label="Workspace Views"
            className="order-3 sm:order-2 flex w-full sm:w-auto items-center justify-between sm:justify-start gap-1 rounded-xl bg-[#EAE5DB] p-1 border border-[#15181C]/8"
          >
            <button
              type="button"
              onClick={() => navigateHome('citizen')}
              aria-current={!isUnknownRoute && activeView === 'citizen' ? 'page' : undefined}
              className={`flex-1 sm:flex-none rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                !isUnknownRoute && activeView === 'citizen'
                  ? 'bg-[#FCFBF8] text-[#15181C] shadow-xs'
                  : 'text-[#4D535E] hover:text-[#15181C]'
              }`}
            >
              Citizen Call
            </button>
            <button
              type="button"
              onClick={() => navigateHome('agent')}
              aria-current={!isUnknownRoute && activeView === 'agent' ? 'page' : undefined}
              className={`flex-1 sm:flex-none rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                !isUnknownRoute && activeView === 'agent'
                  ? 'bg-[#FCFBF8] text-[#15181C] shadow-xs'
                  : 'text-[#4D535E] hover:text-[#15181C]'
              }`}
            >
              Local Agent ({cases.length})
            </button>
            <button
              type="button"
              onClick={() => navigateHome('queue')}
              aria-current={!isUnknownRoute && activeView === 'queue' ? 'page' : undefined}
              className={`flex-1 sm:flex-none rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                !isUnknownRoute && activeView === 'queue'
                  ? 'bg-[#FCFBF8] text-[#15181C] shadow-xs'
                  : 'text-[#4D535E] hover:text-[#15181C]'
              }`}
            >
              Human Queue{openEscalationsCount > 0 ? ` (${openEscalationsCount})` : ''}
            </button>
          </nav>

          {/* Zone 3: Single Primary Utility Action */}
          <button
            type="button"
            onClick={() => {
              navigateHome('citizen');
              handleNewCall();
            }}
            className="order-2 sm:order-3 inline-flex items-center justify-center rounded-xl border border-[#15181C]/15 bg-[#FCFBF8] px-3 sm:px-3.5 py-1.5 sm:py-2 text-xs font-semibold text-[#15181C] hover:bg-[#EAE5DB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            New Call
          </button>
        </div>
      </header>

      {/* Main Active Workspace */}
      <main className="flex-1">
        {isUnknownRoute ? (
          <section
            aria-label="Page Not Found"
            data-testid="not-found-view"
            className="mx-auto max-w-[640px] px-4 sm:px-6 py-16 sm:py-24"
          >
            <div className="rounded-[20px] bg-[#FCFBF8] border border-[#15181C]/12 p-7 sm:p-9 text-center">
              <p className="tabular-mono text-xs font-semibold uppercase tracking-wider text-[#C85A3A]">
                404 · Page Not Found
              </p>
              <h1 className="mt-2 text-3xl sm:text-4xl text-[#15181C]">
                We couldn&rsquo;t find that page.
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[#4D535E]">
                The address <span className="tabular-mono font-medium text-[#15181C]">{currentPath}</span> does not exist in JanSahayak Voice. You can return straight to the free Citizen Call desk to check eligible government schemes.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  data-testid="not-found-home-btn"
                  onClick={() => navigateHome('citizen')}
                  className="inline-flex items-center justify-center rounded-full bg-[#C85A3A] px-6 py-3 text-sm font-semibold text-[#FCFBF8] hover:bg-[#B44D2F] transition-colors cursor-pointer"
                >
                  Return to Citizen Call
                </button>
                <button
                  type="button"
                  onClick={() => navigateHome('agent')}
                  className="inline-flex items-center justify-center rounded-full border border-[#15181C]/15 bg-[#FCFBF8] px-5 py-3 text-xs font-semibold text-[#15181C] hover:bg-[#EAE5DB] transition-colors cursor-pointer"
                >
                  Open Local Agent Desk
                </button>
              </div>
            </div>
          </section>
        ) : (
          <>
            {activeView === 'citizen' && (
              <CitizenCallView
                callState={callState}
                isListening={isListening}
                isSpeaking={isSpeaking}
                isProcessing={isProcessing}
                voiceLevel={voiceLevel}
                voiceDetected={voiceDetected}
                voicePace={voicePace}
                activeVoiceLabel={
                  callMode === 'live' && liveStatus === 'connected'
                    ? 'Gemini Live Native Voice (Real-Time Barge-In)'
                    : getActiveIndianVoiceLabel(
                        callState.language,
                        aiCapabilities.hdIndianVoiceAvailable,
                      )
                }
                aiCapabilities={aiCapabilities}
                callMode={callMode}
                liveStatus={liveStatus}
                isRecordingClip={isRecordingClip}
                isTranscribingClip={isTranscribingClip}
                interimTranscript={interimTranscript}
                muted={speakerMuted}
                micMuted={micMuted}
                micNotice={micNotice}
                demoRunning={demoRunning}
                onChangeCallMode={(mode) => {
                  setCallMode(mode);
                  callModeRef.current = mode;
                }}
                onToggleRecordClip={handleToggleRecordClip}
                onStartCall={handleStartCall}
                onNewCall={handleNewCall}
                onToggleMicMute={handleToggleMicMute}
                onToggleMute={handleToggleSpeakerMute}
                onChangeVoicePace={setVoicePace}
                onReplayLast={handleReplayLast}
                onStopSpeaking={handleStopSpeaking}
                onSubmitText={handleSubmitCallerInput}
                onRunAcceptanceDemo={handleRunAcceptanceDemo}
                onStopDemo={clearDemoTimers}
                onSimulateNoise={handleSimulateNoise}
                onSwitchLanguage={handleSwitchLanguage}
                onRequestHuman={handleRequestHuman}
                onOpenAgentViewForVillage={(villageKey) => {
                  setSelectedVillage(villageKey);
                  setActiveView('agent');
                }}
                onOpenHumanQueue={() => setActiveView('queue')}
                dialectMappings={dialectMappings}
                onTeachDialectSlang={handleTeachDialectSlang}
                onDeleteDialectMapping={handleDeleteDialectMapping}
                onExportDialectJsonl={handleExportDialectJsonl}
              />
            )}

            {activeView === 'agent' && (
              <LocalAgentView
                cases={cases}
                selectedVillage={selectedVillage}
                isSpeaking={isSpeaking}
                onSelectVillage={setSelectedVillage}
                onUpdateStatus={handleUpdateCaseStatus}
                onPlayVoiceUpdate={handlePlayVoiceUpdate}
                onStopVoiceUpdate={handleStopSpeaking}
                onExportAuditLog={handleExportAuditLog}
              />
            )}

            {activeView === 'queue' && (
              <HumanQueueView
                tickets={queue}
                onToggleResolved={handleToggleEscalationResolved}
              />
            )}
          </>
        )}
      </main>

      {/* Quiet Archival Footer */}
      <footer className="border-t border-[#15181C]/10 py-4 text-center text-xs text-[#4D535E]">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>JanSahayak Voice · Connector &amp; Mediator for Verified Local Village Agents</span>
          <span>Never collects Aadhaar numbers, OTPs, or bank account details on the phone.</span>
        </div>
      </footer>
    </div>
  );
}
