import { z } from 'zod';

import type { CreateCustomerInput, CustomerStatus } from '@/entities/customer/types';

export type CustomerFormValues = CreateCustomerInput & { status: CustomerStatus };

const textField = z.string().trim().min(2, 'Ingresa al menos 2 caracteres.');

const customerFields = {
  name: textField,
  email: z.string().email('Ingresa un email valido.'),
  company: textField,
  plan: z.enum(['starter', 'growth', 'enterprise'], 'Selecciona un plan.'),
};

export const createCustomerSchema: z.ZodType<CreateCustomerInput, CreateCustomerInput> =
  z.object(customerFields);

export const updateCustomerSchema: z.ZodType<CustomerFormValues, CustomerFormValues> = z.object({
  ...customerFields,
  status: z.enum(['active', 'trial', 'canceled'], 'Selecciona un estado.'),
});
