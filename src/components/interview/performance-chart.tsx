'use client';

import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export type ChartData = {
  name: string;
  value: number;
  fill: string;
}[];

interface PerformanceChartProps {
  data: ChartData;
}

export function PerformanceChart({ data }: PerformanceChartProps) {
  return (
    <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 20 }}>
            <XAxis type="number" hide />
            <YAxis
                dataKey="name"
                type="category"
                tickLine={false}
                axisLine={false}
                stroke="hsl(var(--muted-foreground))"
                fontSize={12}
                interval={0}
                width={110}
            />
            <Tooltip
                cursor={{ fill: 'hsl(var(--muted))' }}
                contentStyle={{
                    backgroundColor: 'hsl(var(--background))',
                    borderColor: 'hsl(var(--border))',
                    borderRadius: 'var(--radius)',
                }}
                labelStyle={{
                    color: 'hsl(var(--foreground))'
                }}
            />
            <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={30} />
        </BarChart>
        </ResponsiveContainer>
    </div>
  );
}
