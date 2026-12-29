import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl bg-bg-card border border-white/[0.12] px-3.5 py-2.5 shadow-card-dark text-xs">
      <p className="font-semibold text-white mb-1">{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="text-txt-secondary">
          {entry.name}: <span className="text-white font-semibold">{entry.value}</span>
        </p>
      ))}
    </div>
  );
};

export default function AnalysisChart({ type = "section", data = [], height = 260 }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center rounded-xl bg-bg-secondary/50 border border-white/[0.05] text-xs text-txt-secondary" style={{ height }}>
        No chart data available yet.
      </div>
    );
  }

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        {type === "trend" ? (
          <AreaChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
            <defs>
              <linearGradient id="scoreAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#4169E1" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#4169E1" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="label" stroke="#A1A8B8" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
            <YAxis domain={[0, 100]} stroke="#A1A8B8" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="score"
              name="ATS Score"
              stroke="#4169E1"
              strokeWidth={2.5}
              fill="url(#scoreAreaGrad)"
              activeDot={{ r: 5, fill: "#2563EB", stroke: "#FFFFFF", strokeWidth: 2 }}
            />
          </AreaChart>
        ) : (
          <BarChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 16 }}>
            <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="label"
              stroke="#A1A8B8"
              tick={{ fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              interval={0}
              angle={-15}
              textAnchor="end"
            />
            <YAxis domain={[0, 100]} stroke="#A1A8B8" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(65,105,225,0.08)" }} />
            <Bar dataKey="score" name="Score" fill="#4169E1" radius={[8, 8, 0, 0]} maxBarSize={44} />
          </BarChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
