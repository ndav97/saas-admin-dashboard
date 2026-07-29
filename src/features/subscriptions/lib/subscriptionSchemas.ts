import { z } from 'zod';

export const subscriptionSchema = z.object({
  plan: z.enum(['starter', 'growth', 'enterprise']),
  status: z.enum(['active', 'trialing', 'paused', 'canceled']),
  seats: z.number().int('Ingresa un numero entero.').min(1, 'Debe haber al menos 1 asiento.').max(500, 'El maximo es 500 asientos.'),
});
