import { FormEvent, useState } from 'react';
import { BookOpenCheck, Download, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { LANGUAGE_SHORT_LABELS } from '../data/i18n';
import { DialectMapping, DialectSlot } from '../engine/dialectMemory';
import { SupportedLanguage } from '../types/welfare';

interface DialectMemoryDrawerProps {
  mappings: DialectMapping[];
  activeLanguage: SupportedLanguage;
  onTeachSlang: (input: {
    phrase: string;
    language: SupportedLanguage;
    slot: DialectSlot;
    canonicalValue: string;
  }) => { ok: boolean; error?: string };
  onDeleteMapping: (id: string) => void;
  onExportJsonl: () => void;
}

const SLOT_OPTIONS: Array<{ value: DialectSlot; label: string; placeholder: string }> = [
  { value: 'occupation', label: 'Occupation', placeholder: 'farmer, wage_worker, street_vendor, small_business…' },
  { value: 'documents', label: 'Document', placeholder: 'ration_card, aadhaar, land_papers, bank_account…' },
  { value: 'incomeBand', label: 'Income Band', placeholder: 'low, medium, higher' },
  { value: 'age', label: 'Age', placeholder: 'e.g. 62' },
  { value: 'gender', label: 'Gender', placeholder: 'male, female, other' },
  { value: 'location', label: 'Location', placeholder: 'e.g. Gajwel, Siddipet, Telangana' },
  { value: 'category', label: 'Category', placeholder: 'sc, st, obc, minority, general' },
  { value: 'disabilityUdid', label: 'Disability (UDID)', placeholder: 'yes or no' },
];

const QUICK_VALUES_BY_SLOT: Partial<Record<DialectSlot, string[]>> = {
  occupation: [
    'farmer',
    'wage_worker',
    'job_seeker',
    'street_vendor',
    'homemaker',
    'artisan',
    'small_business',
    'student',
    'senior_retired',
  ],
  documents: ['ration_card', 'aadhaar', 'bank_account', 'land_papers', 'job_card', 'e_shram', 'ayushman', 'lpg'],
  incomeBand: ['low', 'medium', 'higher'],
  gender: ['male', 'female', 'other'],
  category: ['sc', 'st', 'obc', 'minority', 'general'],
  disabilityUdid: ['yes', 'no'],
};

export function DialectMemoryDrawer({
  mappings,
  activeLanguage,
  onTeachSlang,
  onDeleteMapping,
  onExportJsonl,
}: DialectMemoryDrawerProps) {
  const [phrase, setPhrase] = useState('');
  const [slot, setSlot] = useState<DialectSlot>('occupation');
  const [canonicalValue, setCanonicalValue] = useState('farmer');
  const [lang, setLang] = useState<SupportedLanguage>(activeLanguage);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const learnedCount = mappings.filter((m) => m.source !== 'seed').length;
  const quickValues = QUICK_VALUES_BY_SLOT[slot];
  const slotMeta = SLOT_OPTIONS.find((s) => s.value === slot) ?? SLOT_OPTIONS[0];

  const handleSlotChange = (nextSlot: DialectSlot) => {
    setSlot(nextSlot);
    const presets = QUICK_VALUES_BY_SLOT[nextSlot];
    if (presets && presets.length > 0) {
      setCanonicalValue(presets[0]);
    } else {
      setCanonicalValue('');
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = onTeachSlang({
      phrase: phrase.trim(),
      language: lang,
      slot,
      canonicalValue: canonicalValue.trim(),
    });
    if (!res.ok) {
      setFeedback({
        type: 'error',
        text: res.error ?? 'Could not save mapping (PII and empty entries are strictly blocked).',
      });
      return;
    }
    setFeedback({
      type: 'ok',
      text: `Learned "${phrase.trim()}" → ${slot}: ${canonicalValue.trim()} (applied immediately).`,
    });
    setPhrase('');
  };

  return (
    <div data-testid="dialect-memory-drawer" className="space-y-3.5">
      {/* Header strip + Export Training Dataset (.jsonl) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-[#4D535E]">
          <BookOpenCheck className="h-4 w-4 text-[#1B7A56] shrink-0" />
          <span>
            <strong className="tabular-mono text-[#15181C]">{mappings.length}</strong> mappings (
            <span className="tabular-mono font-semibold text-[#1B7A56]">{learnedCount}</span> learned live)
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-[#1B7A56]">
            · <ShieldCheck className="h-3.5 w-3.5" /> PII-Free Dataset
          </span>
        </div>

        <button
          type="button"
          data-testid="export-dialect-jsonl-btn"
          onClick={onExportJsonl}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#15181C] px-3 py-1.5 text-xs font-semibold text-[#FCFBF8] hover:bg-[#2A2F37] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          Export Training Dataset (.jsonl)
        </button>
      </div>

      {/* Live "Teach New Slang" Test Control */}
      <form
        onSubmit={handleSubmit}
        className="rounded-[12px] bg-[#EAE5DB]/60 border border-[#15181C]/10 p-3 space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-[#4D535E]">
            Teach New Slang (Live Zero-GPU Feedback Loop)
          </span>
          <label htmlFor="dialect-lang-select" className="sr-only">
            Dialect language
          </label>
          <select
            id="dialect-lang-select"
            value={lang}
            onChange={(e) => setLang(e.target.value as SupportedLanguage)}
            className="rounded-lg border border-[#15181C]/15 bg-[#FCFBF8] px-2 py-1 text-[11px] font-medium text-[#15181C]"
          >
            {(['te', 'hi', 'en', 'ta', 'kn', 'ml', 'mr', 'bn', 'gu', 'pa', 'or'] as SupportedLanguage[]).map(
              (code) => (
                <option key={code} value={code}>
                  {LANGUAGE_SHORT_LABELS[code]}
                </option>
              ),
            )}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
          <div className="sm:col-span-5">
            <label htmlFor="dialect-phrase-input" className="sr-only">
              Spoken slang phrase
            </label>
            <input
              id="dialect-phrase-input"
              type="text"
              value={phrase}
              onChange={(e) => setPhrase(e.target.value)}
              placeholder='Spoken slang (e.g. "galla kottu")'
              className="w-full rounded-lg border border-[#15181C]/15 bg-[#FCFBF8] px-2.5 py-1.5 text-xs text-[#15181C] placeholder:text-[#4D535E]/70 focus:outline-none focus:border-[#C85A3A]"
            />
          </div>

          <div className="sm:col-span-3">
            <label htmlFor="dialect-slot-select" className="sr-only">
              Target slot
            </label>
            <select
              id="dialect-slot-select"
              value={slot}
              onChange={(e) => handleSlotChange(e.target.value as DialectSlot)}
              className="w-full rounded-lg border border-[#15181C]/15 bg-[#FCFBF8] px-2 py-1.5 text-xs text-[#15181C] focus:outline-none focus:border-[#C85A3A]"
            >
              {SLOT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-4 flex items-center gap-1.5">
            <label htmlFor="dialect-value-input" className="sr-only">
              Canonical meaning
            </label>
            {quickValues ? (
              <select
                id="dialect-value-input"
                value={canonicalValue}
                onChange={(e) => setCanonicalValue(e.target.value)}
                className="flex-1 min-w-0 rounded-lg border border-[#15181C]/15 bg-[#FCFBF8] px-2 py-1.5 text-xs text-[#15181C] focus:outline-none focus:border-[#C85A3A]"
              >
                {quickValues.map((val) => (
                  <option key={val} value={val}>
                    {val}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id="dialect-value-input"
                type="text"
                value={canonicalValue}
                onChange={(e) => setCanonicalValue(e.target.value)}
                placeholder={slotMeta.placeholder}
                className="flex-1 min-w-0 rounded-lg border border-[#15181C]/15 bg-[#FCFBF8] px-2.5 py-1.5 text-xs text-[#15181C] placeholder:text-[#4D535E]/70 focus:outline-none focus:border-[#C85A3A]"
              />
            )}

            <button
              type="submit"
              disabled={!phrase.trim() || !canonicalValue.trim()}
              className="inline-flex items-center gap-1 rounded-lg bg-[#C85A3A] px-2.5 py-1.5 text-xs font-semibold text-[#FCFBF8] hover:bg-[#B44D2F] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Teach
            </button>
          </div>
        </div>

        {feedback && (
          <p
            role="status"
            className={`text-[11px] font-medium ${
              feedback.type === 'error' ? 'text-[#C85A3A]' : 'text-[#1B7A56]'
            }`}
          >
            {feedback.text}
          </p>
        )}
      </form>

      {/* Scrollable Learned & Seeded Mappings Table */}
      <div className="max-h-[190px] overflow-y-auto rounded-[12px] border border-[#15181C]/10 divide-y divide-[#15181C]/8 bg-[#FCFBF8]">
        {mappings.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
          >
            <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="font-semibold text-[#15181C] truncate">
                &ldquo;{item.phrase}&rdquo;
              </span>
              <span className="text-[#4D535E]" aria-hidden="true">→</span>
              <span className="tabular-mono font-medium text-[#1B7A56]">
                {item.slot}:{item.canonicalValue}
              </span>
              <span className="text-[11px] text-[#4D535E]">
                · {LANGUAGE_SHORT_LABELS[item.language]} · {item.source === 'seed' ? 'Seed' : 'Learned'}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="tabular-mono text-[11px] text-[#4D535E]">×{item.uses}</span>
              {item.source !== 'seed' && (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteMapping(item.id);
                    setFeedback({
                      type: 'ok',
                      text: `Removed "${item.phrase}" from Dialect Memory.`,
                    });
                  }}
                  aria-label={`Remove learned phrase ${item.phrase}`}
                  className="text-[#4D535E] hover:text-[#C85A3A] transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
