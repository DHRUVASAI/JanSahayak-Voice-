import { CheckCircle2, Headphones, RotateCcw } from 'lucide-react';
import {
  CATEGORY_LABELS,
  DOCUMENT_LABELS,
  GENDER_LABELS,
  INCOME_LABELS,
  LANGUAGE_LABELS,
  OCCUPATION_LABELS,
  TRISTATE_LABELS,
} from '../data/i18n';
import { EscalationReason, EscalationTicket } from '../types/welfare';

interface HumanQueueViewProps {
  tickets: EscalationTicket[];
  onToggleResolved: (ticketId: string) => void;
}

const REASON_LABELS: Record<EscalationReason, string> = {
  caller_requested_human: 'Caller requested a human operator',
  repeated_line_noise: 'Repeated line noise (2 consecutive failures)',
  caller_distress: 'Caller distress signal detected',
};

export function HumanQueueView({ tickets, onToggleResolved }: HumanQueueViewProps) {
  const openCount = tickets.filter((t) => !t.resolved).length;

  return (
    <section
      aria-label="Human Escalation Queue"
      className="mx-auto max-w-4xl px-4 sm:px-6 py-8"
    >
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 border-b border-[#15181C]/12 pb-5">
        <div>
          <p className="text-xs font-medium text-[#4D535E]">
            Warm Handoff Desk · Amazon Connect Human Fallback
          </p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-normal tracking-tight text-[#15181C]">
            Human Escalation Queue
          </h1>
          <p className="mt-1.5 max-w-[60ch] text-sm text-[#4D535E]">
            Calls transferred due to caller request, distress, or repeated line noise arrive here with every partial answer preserved so citizens never repeat themselves.
          </p>
        </div>
        <div className="tabular-mono text-xs text-[#4D535E] shrink-0">
          {openCount} open · {tickets.length} total
        </div>
      </div>

      {tickets.length === 0 ? (
        <div className="rounded-[20px] bg-[#FCFBF8] border border-[#15181C]/12 p-10 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#EAE5DB] text-[#4D535E]">
            <Headphones className="h-5 w-5" />
          </div>
          <h2 className="text-2xl text-[#15181C]">No Calls Waiting for a Human Operator</h2>
          <p className="mx-auto mt-2 max-w-[52ch] text-sm text-[#4D535E]">
            When a caller says &ldquo;I want a person&rdquo;, &ldquo;manishi&rdquo;, or &ldquo;insaan&rdquo;, triggers distress keywords, or hits two consecutive noisy turns, their live call and collected answers appear here immediately.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {tickets.map((ticket) => {
            const f = ticket.factsCollected;
            const docsDisplay =
              f.documents === 'unknown'
                ? 'Not sure'
                : Array.isArray(f.documents) && f.documents.length > 0
                  ? f.documents.map((d) => DOCUMENT_LABELS[d].en).join(', ')
                  : Array.isArray(f.documents)
                    ? 'None held yet'
                    : 'Not collected yet';

            const collectedRows: Array<[string, string]> = [
              ['Age', f.age === null ? 'Not collected yet' : f.age === 'unknown' ? 'Unknown' : `${f.age} yrs`],
              ['Gender', f.gender ? GENDER_LABELS[f.gender].en : 'Not collected yet'],
              ['Location', f.locationRaw ?? 'Not collected yet'],
              ['Occupation', f.occupation ? OCCUPATION_LABELS[f.occupation].en : 'Not collected yet'],
              ['Income Band', f.incomeBand ? INCOME_LABELS[f.incomeBand].en : 'Not collected yet'],
              ['Documents Held', docsDisplay],
              ['Disability (UDID)', f.disabilityUdid ? TRISTATE_LABELS[f.disabilityUdid].en : 'Not collected yet'],
              ['Category', f.category ? CATEGORY_LABELS[f.category].en : 'Not collected yet'],
            ];

            return (
              <article
                key={ticket.id}
                className="rounded-[20px] bg-[#FCFBF8] border border-[#15181C]/12 p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#15181C]/10 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#4D535E]">
                      <span className="tabular-mono font-semibold text-[#15181C]">{ticket.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{LANGUAGE_LABELS[ticket.language]}</span>
                      <span aria-hidden="true">·</span>
                      <span>Stopped at {ticket.stageReached.replace(/_/g, ' ')}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-mono">
                        {new Date(ticket.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <h2 className="mt-1.5 text-2xl text-[#15181C]">
                      {REASON_LABELS[ticket.reason]}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleResolved(ticket.id)}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      ticket.resolved
                        ? 'bg-[#EAE5DB] text-[#15181C] hover:bg-[#DFD9CC]'
                        : 'bg-[#1B7A56] text-[#FCFBF8] hover:bg-[#156345]'
                    }`}
                  >
                    {ticket.resolved ? (
                      <>
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reopen Ticket
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Mark Handled
                      </>
                    )}
                  </button>
                </div>

                <div className="mt-4">
                  <h3 className="text-xs font-semibold text-[#4D535E] mb-3">
                    Partial Answers Collected Before Transfer (Zero PII Stored)
                  </h3>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 rounded-[12px] bg-[#EAE5DB]/55 p-4">
                    {collectedRows.map(([label, val]) => (
                      <div key={label} className="min-w-0">
                        <dt className="text-[11px] font-medium text-[#4D535E]">{label}</dt>
                        <dd
                          className={`mt-0.5 text-sm font-medium truncate ${
                            val === 'Not collected yet' ? 'text-[#4D535E]/65 italic' : 'text-[#15181C]'
                          }`}
                        >
                          {val}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>

                {ticket.transcript.length > 0 && (
                  <div className="mt-4">
                    <h3 className="text-xs font-semibold text-[#4D535E] mb-2">
                      Recent Call Context ({ticket.transcript.length} turns)
                    </h3>
                    <div className="space-y-1.5 rounded-[12px] border border-[#15181C]/10 bg-[#F4F1EA]/70 p-3 text-xs text-[#15181C]">
                      {ticket.transcript.slice(-4).map((line) => (
                        <p key={line.id} className="leading-relaxed">
                          <span className="font-semibold text-[#4D535E]">
                            {line.speaker === 'agent' ? 'JanSahayak:' : 'Caller:'}
                          </span>{' '}
                          {line.text}
                        </p>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
