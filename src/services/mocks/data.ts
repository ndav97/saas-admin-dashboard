import type { Customer } from '@/entities/customer/types';
import type { Invoice } from '@/entities/invoice/types';
import type { Subscription } from '@/entities/subscription/types';

const customerFixtures: Customer[] = [
  { id: 'cus_001', name: 'Olivia Martin', email: 'olivia@northstar.io', company: 'Northstar', status: 'active', plan: 'enterprise', createdAt: '2026-07-18T14:22:00.000Z' },
  { id: 'cus_002', name: 'Mateo Ramirez', email: 'mateo@lumina.pe', company: 'Lumina Labs', status: 'active', plan: 'growth', createdAt: '2026-07-14T09:10:00.000Z' },
  { id: 'cus_003', name: 'Emma Wilson', email: 'emma@pixelcraft.co', company: 'Pixelcraft', status: 'trial', plan: 'starter', createdAt: '2026-07-11T16:45:00.000Z' },
  { id: 'cus_004', name: 'Lucas Pereira', email: 'lucas@altitude.dev', company: 'Altitude', status: 'active', plan: 'growth', createdAt: '2026-07-03T11:08:00.000Z' },
  { id: 'cus_005', name: 'Sofia Chen', email: 'sofia@orbitworks.ai', company: 'Orbit Works', status: 'active', plan: 'enterprise', createdAt: '2026-06-28T18:34:00.000Z' },
  { id: 'cus_006', name: 'Daniel Foster', email: 'daniel@juniper.app', company: 'Juniper', status: 'canceled', plan: 'starter', createdAt: '2026-06-22T08:15:00.000Z' },
  { id: 'cus_007', name: 'Valentina Ruiz', email: 'valentina@kubo.design', company: 'Kubo', status: 'active', plan: 'growth', createdAt: '2026-06-17T13:21:00.000Z' },
  { id: 'cus_008', name: 'Noah Bennett', email: 'noah@relay.team', company: 'Relay', status: 'trial', plan: 'growth', createdAt: '2026-06-09T10:42:00.000Z' },
  { id: 'cus_009', name: 'Isabella Torres', email: 'isabella@verve.mx', company: 'Verve', status: 'active', plan: 'starter', createdAt: '2026-05-26T19:05:00.000Z' },
  { id: 'cus_010', name: 'Ethan Clark', email: 'ethan@atlasops.com', company: 'Atlas Ops', status: 'active', plan: 'enterprise', createdAt: '2026-05-19T07:38:00.000Z' },
  { id: 'cus_011', name: 'Camila Vargas', email: 'camila@pluma.studio', company: 'Pluma Studio', status: 'canceled', plan: 'growth', createdAt: '2026-05-08T15:16:00.000Z' },
  { id: 'cus_012', name: 'Liam Murphy', email: 'liam@clearpath.io', company: 'Clearpath', status: 'active', plan: 'starter', createdAt: '2026-04-29T12:50:00.000Z' },
];

const subscriptionFixtures: Subscription[] = customerFixtures.map((customer, index) => ({
  id: `sub_${String(index + 1).padStart(3, '0')}`,
  customerId: customer.id,
  plan: customer.plan,
  status:
    customer.status === 'trial'
      ? 'trialing'
      : customer.status === 'canceled'
        ? 'canceled'
        : 'active',
  seats: customer.plan === 'enterprise' ? 50 : customer.plan === 'growth' ? 15 : 5,
  renewsAt: '2026-08-28T00:00:00.000Z',
}));

const invoiceFixtures: Invoice[] = [
  { id: 'inv_1048', customerId: 'cus_001', amount: 2490, currency: 'USD', status: 'paid', issuedAt: '2026-07-01T00:00:00.000Z', dueAt: '2026-07-15T00:00:00.000Z' },
  { id: 'inv_1049', customerId: 'cus_002', amount: 690, currency: 'USD', status: 'paid', issuedAt: '2026-07-02T00:00:00.000Z', dueAt: '2026-07-16T00:00:00.000Z' },
  { id: 'inv_1050', customerId: 'cus_004', amount: 690, currency: 'USD', status: 'pending', issuedAt: '2026-07-08T00:00:00.000Z', dueAt: '2026-07-29T00:00:00.000Z' },
  { id: 'inv_1051', customerId: 'cus_005', amount: 2490, currency: 'USD', status: 'paid', issuedAt: '2026-07-09T00:00:00.000Z', dueAt: '2026-07-23T00:00:00.000Z' },
  { id: 'inv_1052', customerId: 'cus_007', amount: 690, currency: 'USD', status: 'overdue', issuedAt: '2026-06-20T00:00:00.000Z', dueAt: '2026-07-04T00:00:00.000Z' },
  { id: 'inv_1053', customerId: 'cus_009', amount: 190, currency: 'USD', status: 'pending', issuedAt: '2026-07-15T00:00:00.000Z', dueAt: '2026-07-30T00:00:00.000Z' },
  { id: 'inv_1054', customerId: 'cus_010', amount: 2490, currency: 'USD', status: 'paid', issuedAt: '2026-07-17T00:00:00.000Z', dueAt: '2026-07-31T00:00:00.000Z' },
];

export const mockDatabase = {
  customers: structuredClone(customerFixtures),
  subscriptions: structuredClone(subscriptionFixtures),
  invoices: structuredClone(invoiceFixtures),
};

export function resetMockDatabase() {
  mockDatabase.customers = structuredClone(customerFixtures);
  mockDatabase.subscriptions = structuredClone(subscriptionFixtures);
  mockDatabase.invoices = structuredClone(invoiceFixtures);
}
