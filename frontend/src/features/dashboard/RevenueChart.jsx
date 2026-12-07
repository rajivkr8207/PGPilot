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
import { ROLES } from "../../constants/roles.js";

function RevenueChart({ role, data }) {
  const isManager = role === ROLES.PG_MANAGER;
  const isTenant = role === ROLES.TENANT;
  const yFormatter = (value) => isTenant ? `${value}k` : `${value}L`;

  return (
    <div className="chart-wrap" role="img" aria-label={`${data.chartTitle} chart`}>
      <ResponsiveContainer width="100%" height="100%">
        {isManager ? (
          <BarChart data={data.chart} margin={{ top: 10, right: 6, left: -18, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 5" />
            <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "var(--text-muted)", fontSize: 12 }} dy={10} />
            <YAxis axisLine={false} tickLine={false} tick={{ fill: "var(--text-muted)", fontSize: 12 }} />
            <Tooltip cursor={{ fill: "var(--surface-soft)" }} contentStyle={{ background: "var(--surface)", borderColor: "var(--border)", borderRadius: 10, color: "var(--text)" }} />
            <Bar dataKey="revenue" name="Move-ins" fill="var(--primary)" radius={[5, 5, 0, 0]} maxBarSize={34} />
          </BarChart>
        ) : (
          <AreaChart data={data.chart} margin={{ top: 12, right: 8, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.2} />
                <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 5" />
            <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "var(--text-muted)", fontSize: 12 }} dy={10} />
            <YAxis tickFormatter={yFormatter} axisLine={false} tickLine={false} tick={{ fill: "var(--text-muted)", fontSize: 12 }} />
            <Tooltip
              formatter={(value) => [isTenant ? `₹${Number(value) * 1000}` : `₹${value}L`, isTenant ? "Rent paid" : "Revenue"]}
              contentStyle={{ background: "var(--surface)", borderColor: "var(--border)", borderRadius: 10, color: "var(--text)" }}
            />
            <Area type="monotone" dataKey="revenue" stroke="var(--primary)" strokeWidth={2.5} fill="url(#revenueFill)" activeDot={{ r: 5, fill: "var(--primary)", stroke: "var(--surface)", strokeWidth: 3 }} />
          </AreaChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}

export default RevenueChart;
