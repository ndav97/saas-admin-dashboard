import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import type { ReportTrendPoint } from '@/entities/report/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui';

type CustomerMovementChartProps = {
  data: ReportTrendPoint[];
};

export function CustomerMovementChart({ data }: CustomerMovementChartProps) {
  const accessibleSummary = data
    .map(
      (point) =>
        `${point.label}: nuevos clientes ${point.newCustomers}; cancelaciones ${point.churnedCustomers}`,
    )
    .join('. ');

  return (
    <Card className="min-w-0">
      <CardHeader className="pb-3">
        <CardTitle>Movimiento de clientes</CardTitle>
        <CardDescription>
          Barras solidas para altas y barras rayadas para cancelaciones.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {data.length ? (
          <div
            aria-label={`Grafico de movimiento mensual de clientes. Nuevos clientes: barras solidas. Cancelaciones: barras rayadas. ${accessibleSummary}`}
            className="h-72 w-full min-w-0"
            role="img"
          >
            <ResponsiveContainer height="100%" minWidth={0} width="100%">
              <BarChart data={data} margin={{ left: -16, right: 8, top: 12 }}>
                <defs>
                  <pattern
                    height="6"
                    id="reportCanceledPattern"
                    patternUnits="userSpaceOnUse"
                    width="6"
                  >
                    <path
                      d="M0,6 L6,0"
                      stroke="hsl(var(--destructive))"
                      strokeWidth="2"
                    />
                  </pattern>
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
                  allowDecimals={false}
                  axisLine={false}
                  fontSize={12}
                  tickLine={false}
                  width={36}
                />
                <Tooltip />
                <Bar
                  dataKey="newCustomers"
                  fill="hsl(var(--success))"
                  name="Nuevos clientes (barra solida)"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="churnedCustomers"
                  fill="url(#reportCanceledPattern)"
                  name="Cancelaciones (barra rayada)"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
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
