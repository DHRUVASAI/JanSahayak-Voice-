import { useState } from 'react';
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Globe2, HeartHandshake } from 'lucide-react';
import { computeCompletedCallAnalytics } from '../engine/analytics';
import { HandoffCase } from '../types/welfare';

interface CallAnalyticsPanelProps {
  allCases: HandoffCase[];
  villageCases: HandoffCase[];
  selectedVillage: string;
}

type AnalyticsScope = 'all' | 'village';

interface TooltipPayloadItem {
  name?: string;
  value?: number;
  payload?: {
    label?: string;
    count?: number;
    percentage?: number;
  };
}

function EditorialChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  if (!item) return null;
  return (
    <div className="rounded-[10px] border border-[#15181C]/15 bg-[#FCFBF8] px-3 py-2 text-xs shadow-sm">
      <p className="font-semibold text-[#15181C]">{item.label}</p>
      <p className="mt-0.5 tabular-mono text-[#4D535E]">
        {item.count} {item.count === 1 ? 'call' : 'calls'} ({item.percentage}%)
      </p>
    </div>
  );
}

export function CallAnalyticsPanel({
  allCases,
  villageCases,
  selectedVillage,
}: CallAnalyticsPanelProps) {
  const [scope, setScope] = useState<AnalyticsScope>('all');

  const scopedCases = scope === 'village' ? villageCases : allCases;
  const analytics = computeCompletedCallAnalytics(scopedCases);
  const nonZeroSentiments = analytics.sentimentData.filter((d) => d.count > 0);

  return (
    <section
      aria-label="Completed Calls Sentiment and Language Distribution"
      data-testid="agent-analytics-panel"
      className="mt-5 rounded-[20px] bg-[#FCFBF8] border border-[#15181C]/12 p-5 sm:p-6"
    >
      {/* Header + Scope Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 border-b border-[#15181C]/10 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-[#4D535E]">
            <BarChart3 className="h-3.5 w-3.5 text-[#C85A3A]" />
            <span>Completed Calls · Anonymized Voice Summary</span>
          </div>
          <h2 className="mt-1 text-2xl text-[#15181C]">Sentiment &amp; Language Distribution</h2>
          <p className="mt-0.5 text-xs text-[#4D535E]">
            {scope === 'all'
              ? 'Anonymized aggregate totals across completed calls (individual citizen files stay strictly village-isolated below).'
              : `Completed call metrics strictly for ${selectedVillage}.`}
          </p>
        </div>

        <div
          role="group"
          aria-label="Analytics Scope"
          className="inline-flex items-center rounded-xl bg-[#EAE5DB] p-1 border border-[#15181C]/8 self-start shrink-0"
        >
          <button
            type="button"
            onClick={() => setScope('all')}
            aria-pressed={scope === 'all'}
            className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              scope === 'all'
                ? 'bg-[#FCFBF8] text-[#15181C] shadow-xs'
                : 'text-[#4D535E] hover:text-[#15181C]'
            }`}
          >
            All Completed ({allCases.length})
          </button>
          <button
            type="button"
            onClick={() => setScope('village')}
            aria-pressed={scope === 'village'}
            className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              scope === 'village'
                ? 'bg-[#FCFBF8] text-[#15181C] shadow-xs'
                : 'text-[#4D535E] hover:text-[#15181C]'
            }`}
          >
            This Village ({villageCases.length})
          </button>
        </div>
      </div>

      {/* Compact Tabular Summary Metrics */}
      <dl className="mt-4 grid grid-cols-3 gap-3 rounded-[12px] bg-[#EAE5DB]/45 px-4 py-3 text-xs">
        <div>
          <dt className="text-[#4D535E]">Completed Calls</dt>
          <dd className="mt-0.5 tabular-mono text-base font-semibold text-[#15181C]">
            {analytics.totalCalls}
          </dd>
        </div>
        <div>
          <dt className="text-[#4D535E]">Top Language</dt>
          <dd className="mt-0.5 text-sm font-semibold text-[#15181C] truncate">
            {analytics.dominantLanguage}
          </dd>
        </div>
        <div>
          <dt className="text-[#4D535E]">Confident / Positive</dt>
          <dd className="mt-0.5 tabular-mono text-base font-semibold text-[#1B7A56]">
            {analytics.positiveShare}%
          </dd>
        </div>
      </dl>

      {analytics.totalCalls === 0 ? (
        <div className="mt-4 rounded-[12px] border border-[#15181C]/10 bg-[#EAE5DB]/25 px-4 py-6 text-center text-xs text-[#4D535E]">
          No completed calls in {selectedVillage} yet. Switch to &ldquo;All Completed&rdquo; above or complete a Citizen Voice Call to populate village-level charts.
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Chart 1: Caller Sentiment Distribution (Donut PieChart) */}
          <div
            data-testid="sentiment-distribution-chart"
            className="rounded-[12px] border border-[#15181C]/10 bg-[#FCFBF8] p-4 min-w-0"
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#15181C]">
                <HeartHandshake className="h-3.5 w-3.5 text-[#1B7A56]" />
                <span>Caller Sentiment Distribution</span>
              </div>
              <span className="tabular-mono text-[11px] text-[#4D535E]">
                n = {analytics.totalCalls}
              </span>
            </div>

            <div className="w-full h-[180px] min-w-0">
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie
                    data={nonZeroSentiments}
                    dataKey="count"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    innerRadius={44}
                    outerRadius={68}
                    paddingAngle={nonZeroSentiments.length > 1 ? 3 : 0}
                    stroke="#FCFBF8"
                    strokeWidth={2}
                    isAnimationActive={false}
                  >
                    {nonZeroSentiments.map((entry) => (
                      <Cell key={entry.key} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<EditorialChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <ul className="mt-2 space-y-1.5 border-t border-[#15181C]/8 pt-2.5 text-xs">
              {analytics.sentimentData.map((row) => (
                <li key={row.key} className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: row.color }}
                      aria-hidden="true"
                    />
                    <span className="text-[#15181C] truncate">{row.label}</span>
                  </span>
                  <span className="tabular-mono text-[#4D535E] shrink-0">
                    {row.count} ({row.percentage}%)
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Chart 2: Language Distribution (Horizontal BarChart) */}
          <div
            data-testid="language-distribution-chart"
            className="rounded-[12px] border border-[#15181C]/10 bg-[#FCFBF8] p-4 min-w-0 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#15181C]">
                  <Globe2 className="h-3.5 w-3.5 text-[#C85A3A]" />
                  <span>Language Distribution</span>
                </div>
                <span className="tabular-mono text-[11px] text-[#4D535E]">
                  {analytics.languageData.length}{' '}
                  {analytics.languageData.length === 1 ? 'language' : 'languages'}
                </span>
              </div>

              <div className="w-full h-[180px] min-w-0">
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart
                    data={analytics.languageData}
                    layout="vertical"
                    margin={{ top: 6, right: 18, left: 4, bottom: 6 }}
                  >
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      domain={[0, (dataMax: number) => Math.max(2, dataMax)]}
                      tick={{ fill: '#4D535E', fontSize: 11 }}
                      axisLine={{ stroke: 'rgba(21, 24, 28, 0.14)' }}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="label"
                      width={96}
                      tick={{ fill: '#15181C', fontSize: 11, fontWeight: 500 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(234, 229, 219, 0.45)' }}
                      content={<EditorialChartTooltip />}
                    />
                    <Bar
                      dataKey="count"
                      radius={[0, 6, 6, 0]}
                      barSize={20}
                      isAnimationActive={false}
                    >
                      {analytics.languageData.map((entry) => (
                        <Cell key={entry.code} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <ul className="mt-2 space-y-1.5 border-t border-[#15181C]/8 pt-2.5 text-xs">
              {analytics.languageData.slice(0, 4).map((row) => (
                <li key={row.code} className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: row.color }}
                      aria-hidden="true"
                    />
                    <span className="text-[#15181C] truncate">{row.label}</span>
                  </span>
                  <span className="tabular-mono text-[#4D535E] shrink-0">
                    {row.count} ({row.percentage}%)
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
