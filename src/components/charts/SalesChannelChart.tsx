import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Cell } from 'recharts';

interface Props {
  data: { name: string; value: number; color: string }[];
  loading?: boolean;
}

export default function SalesChannelChart({ data, loading }: Props) {
  if (loading) {
    return <div className="card h-full"><div className="h-3 skeleton w-28 mb-4" />{[1,2,3,4].map(i => <div key={i} className="h-6 skeleton mb-3" />)}</div>;
  }

  return (
    <div className="card h-full">
      <h3 className="text-sm font-semibold text-text-main mb-4">Kênh bán hàng</h3>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={data} layout="vertical" barCategoryGap="25%">
          <XAxis type="number" tick={{ fill: '#768390', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `${v}%`} />
          <YAxis type="category" dataKey="name" tick={{ fill: '#E6EDF3', fontSize: 12 }} axisLine={false} tickLine={false} width={70} />
          <Tooltip
            contentStyle={{ background: '#1C2128', border: '1px solid #2D333B', borderRadius: '8px', fontSize: '12px' }}
            labelStyle={{ color: '#768390' }}
            formatter={(v: any) => [`${v}%`, 'Tỷ lệ']}
            cursor={{ fill: '#C8E60008' }}
          />
          <Bar dataKey="value" radius={[0, 6, 6, 0]} maxBarSize={20}>
            {data.map((entry, i) => <Cell key={i} fill={entry.color} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
