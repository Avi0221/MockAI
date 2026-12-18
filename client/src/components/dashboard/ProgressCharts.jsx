import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from 'recharts';
import { TrendingUp, Target, BookOpen } from 'lucide-react';

export default function ProgressCharts({ scoreHistory = [], avgRubric = {}, weakTopics = [] }) {
  const radarData = [
    { metric: 'Technical', score: avgRubric.technicalKnowledge || 0 },
    { metric: 'Problem Solving', score: avgRubric.problemSolving || 0 },
    { metric: 'Relevance', score: avgRubric.answerRelevance || 0 },
    { metric: 'Communication', score: avgRubric.communicationSkills || 0 },
    { metric: 'Professionalism', score: avgRubric.professionalism || 0 },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Score Progression Line Chart */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <TrendingUp className="h-4 w-4 text-indigo-600" />
              Score Progression
            </h3>
            <p className="text-xs text-slate-500">Overall evaluation scores across completed interviews</p>
          </div>
        </div>

        <div className="mt-5 h-64 w-full">
          {scoreHistory.length === 0 ? (
            <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-200 text-sm text-slate-400">
              Complete your first interview to see score progression trends.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={scoreHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="score"
                  stroke="#4f46e5"
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#4f46e5' }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Rubric Radar & Recurring Weak Topics */}
      <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Target className="h-4 w-4 text-violet-600" />
            Competency Radar
          </h3>
          <div className="mt-2 h-52 w-full">
            {scoreHistory.length === 0 ? (
              <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-400">
                No rubric data yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#e2e8f0" />
                  <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11, fill: '#475569' }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                  <Radar
                    dataKey="score"
                    stroke="#7c3aed"
                    fill="#7c3aed"
                    fillOpacity={0.25}
                  />
                </RadarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="mt-4 border-t border-slate-100 pt-4">
          <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <BookOpen className="h-3.5 w-3.5" />
            Focus Topics
          </h4>
          {weakTopics.length === 0 ? (
            <p className="mt-2 text-xs text-slate-400">Suggested study topics will appear after your first report.</p>
          ) : (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {weakTopics.map((item) => (
                <span
                  key={item.topic}
                  className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800"
                >
                  {item.topic} ({item.count})
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
