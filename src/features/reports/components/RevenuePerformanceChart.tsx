import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import type { ReportTrendPoint } from '@/entities/report/types';
import { formatCurrency } from '@/features/dashboard/lib/dashboard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui';

type RevenuePerformanceChartProps = {
  data: ReportTrendPoint[];
};

export function RevenuePerformanceChart({ data }: RevenuePerformanceChartProps) {
  const latest = data.at(-1);
  const accessibleSummary = data
    .map(
      (point) =>
        `${point.label}: ingresos ${formatCurrency(point.revenue)}; objetivo ${formatCurrency(point.target)}`,
    )
    .join('. ');

  return (
    <Card className="min-w-0">
      <CardHeader className="pb-3">
        <CardTitle>Ingresos y objetivo</CardTitle>
        <CardDescription>
          {latest
            ? `Ultimo periodo: ${latest.label}, ingresos ${formatCurrency(latest.revenue)}; objetivo ${formatCurrency(latest.target)}.`
            : 'No hay datos para el periodo seleccionado.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {data.length ? (
          <div
            aria-label={`Grafico de ingresos mensuales. Ingresos: area y linea solida. Objetivo: linea discontinua. ${accessibleSummary}`}
            className="h-72 w-full min-w-0"
            role="img"
          >
            <ResponsiveContainer height="100%" minWidth={0} width="100%">
              <AreaChart data={data} margin={{ left: -16, right: 8, top: 12 }}>
                <defs>
                  <linearGradient id="reportRevenueFill" x1="0" x2="0" y1="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor="hsl(var(--primary))"
                      stopOpacity={0.26}
                    />
                    <stop
                      offset="100%"
                      stopColor="hsl(var(--primary))"
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke="hsl(var(--border))"
                  strokeDasharray="4 4"
                  vertical={false}
                />
                <XAxis
                  axisLine={false}
                  dataKey="label"
                  fontSize={12}
                  tickLine={false}
                  tickMargin={10}
                />
                <YAxis
                  axisLine={false}
                  fontSize={12}
                  tickFormatter={(value: number) => `$${Math.round(value / 1000)}k`}
                  tickLine={false}
                  width={54}
                />
                <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                <Area
                  dataKey="revenue"
                  fill="url(#reportRevenueFill)"
                  name="Ingresos (area y linea solida)"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2.5}
                  type="monotone"
                />
                <Line
                  dataKey="target"
                  dot={false}
                  name="Objetivo (linea discontinua)"
                  stroke="hsl(var(--muted-foreground))"
                  strokeDasharray="5 5"
                  strokeWidth={1.5}
                  type="monotone"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex h-72 items-center justify-center text-sm text-muted-foreground">
            Sin datos para mostrar
          </div>
        )}
      </CardContent>
    </Card>
  );
}
