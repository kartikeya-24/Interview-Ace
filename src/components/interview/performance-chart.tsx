'use client';

import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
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
    <div className="h-48 -ml-4">
        <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 5, right: 0, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))"/>
            <XAxis type="number" hide domain={[0, 10]}/>
            <YAxis
                dataKey="name"
                type="category"
                tickLine={false}
                axisLine={false}
                stroke="hsl(var(--muted-foreground))"
                fontSize={12}
                interval={0}
                width={80}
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
                formatter={(value) => [`${(value as number).toFixed(1)} / 10`, 'Avg. Score']}
            />
            <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={20} />
        </BarChart>
        </ResponsiveContainer>
    </div>
  );
}
