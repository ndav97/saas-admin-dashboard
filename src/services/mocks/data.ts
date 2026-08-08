import type { Customer } from '@/entities/customer/types';
import type { Invoice } from '@/entities/invoice/types';
import type { ReportHistoryPoint } from '@/entities/report/types';
import type { Subscription } from '@/entities/subscription/types';
import type { UserSettings } from '@/entities/user/types';

type DeepReadonly<T> = T extends readonly (infer Item)[]
  ? readonly DeepReadonly<Item>[]
  : T extends object
    ? { readonly [Key in keyof T]: DeepReadonly<T[Key]> }
    : T;

function deepFreeze<T>(value: T): DeepReadonly<T> {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }

  return value as DeepReadonly<T>;
}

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

const settingsFixture: UserSettings = {
  profile: {
    id: 'usr_001',
    name: 'Natalia Silva',
    email: 'natalia@nimbus.app',
    jobTitle: 'Head of Operations',
    role: 'admin',
  },
  preferences: {
    timezone: 'America/Lima',
    dateFormat: 'dd/mm/yyyy',
    weekStart: 'monday',
    density: 'comfortable',
    emailDigest: true,
    billingAlerts: true,
    productUpdates: false,
  },
  updatedAt: '2026-08-08T12:00:00.000Z',
};

export const reportHistoryFixtures = deepFreeze<ReportHistoryPoint[]>([
  {
    month: '2025-08',
    label: 'Ago',
    plans: {
      starter: {
        revenue: 2280,
        target: 2400,
        newCustomers: 5,
        churnedCustomers: 1,
        customerExposure: 48,
      },
      growth: {
        revenue: 6210,
        target: 6600,
        newCustomers: 7,
        churnedCustomers: 1,
        customerExposure: 30,
      },
      enterprise: {
        revenue: 8310,
        target: 9000,
        newCustomers: 3,
        churnedCustomers: 0,
        customerExposure: 12,
      },
    },
  },
  {
    month: '2025-09',
    label: 'Sep',
    plans: {
      starter: {
        revenue: 2470,
        target: 2600,
        newCustomers: 5,
        churnedCustomers: 1,
        customerExposure: 50,
      },
      growth: {
        revenue: 6900,
        target: 7200,
        newCustomers: 8,
        churnedCustomers: 1,
        customerExposure: 32,
      },
      enterprise: {
        revenue: 8830,
        target: 9200,
        newCustomers: 3,
        churnedCustomers: 0,
        customerExposure: 13,
      },
    },
  },
  {
    month: '2025-10',
    label: 'Oct',
    plans: {
      starter: {
        revenue: 2660,
        target: 2800,
        newCustomers: 6,
        churnedCustomers: 1,
        customerExposure: 53,
      },
      growth: {
        revenue: 7590,
        target: 7900,
        newCustomers: 8,
        churnedCustomers: 1,
        customerExposure: 35,
      },
      enterprise: {
        revenue: 9350,
        target: 9800,
        newCustomers: 4,
        churnedCustomers: 0,
        customerExposure: 14,
      },
    },
  },
  {
    month: '2025-11',
    label: 'Nov',
    plans: {
      starter: {
        revenue: 2850,
        target: 3000,
        newCustomers: 6,
        churnedCustomers: 1,
        customerExposure: 56,
      },
      growth: {
        revenue: 8280,
        target: 8600,
        newCustomers: 9,
        churnedCustomers: 1,
        customerExposure: 38,
      },
      enterprise: {
        revenue: 9970,
        target: 10400,
        newCustomers: 4,
        churnedCustomers: 0,
        customerExposure: 15,
      },
    },
  },
  {
    month: '2025-12',
    label: 'Dic',
    plans: {
      starter: {
        revenue: 3040,
        target: 3200,
        newCustomers: 7,
        churnedCustomers: 1,
        customerExposure: 59,
      },
      growth: {
        revenue: 8970,
        target: 9300,
        newCustomers: 10,
        churnedCustomers: 1,
        customerExposure: 41,
      },
      enterprise: {
        revenue: 10890,
        target: 11000,
        newCustomers: 4,
        churnedCustomers: 0,
        customerExposure: 16,
      },
    },
  },
  {
    month: '2026-01',
    label: 'Ene',
    plans: {
      starter: {
        revenue: 3230,
        target: 3300,
        newCustomers: 7,
        churnedCustomers: 1,
        customerExposure: 62,
      },
      growth: {
        revenue: 9660,
        target: 9800,
        newCustomers: 10,
        churnedCustomers: 1,
        customerExposure: 44,
      },
      enterprise: {
        revenue: 10910,
        target: 10900,
        newCustomers: 5,
        churnedCustomers: 0,
        customerExposure: 17,
      },
    },
  },
  {
    month: '2026-02',
    label: 'Feb',
    plans: {
      starter: {
        revenue: 3420,
        target: 3500,
        newCustomers: 7,
        churnedCustomers: 1,
        customerExposure: 65,
      },
      growth: {
        revenue: 10350,
        target: 10500,
        newCustomers: 11,
        churnedCustomers: 1,
        customerExposure: 47,
      },
      enterprise: {
        revenue: 10830,
        target: 11000,
        newCustomers: 5,
        churnedCustomers: 0,
        customerExposure: 18,
      },
    },
  },
  {
    month: '2026-03',
    label: 'Mar',
    plans: {
      starter: {
        revenue: 3610,
        target: 3700,
        newCustomers: 8,
        churnedCustomers: 1,
        customerExposure: 68,
      },
      growth: {
        revenue: 11040,
        target: 11200,
        newCustomers: 11,
        churnedCustomers: 1,
        customerExposure: 50,
      },
      enterprise: {
        revenue: 12450,
        target: 12100,
        newCustomers: 5,
        churnedCustomers: 0,
        customerExposure: 19,
      },
    },
  },
  {
    month: '2026-04',
    label: 'Abr',
    plans: {
      starter: {
        revenue: 3800,
        target: 3900,
        newCustomers: 8,
        churnedCustomers: 1,
        customerExposure: 71,
      },
      growth: {
        revenue: 11730,
        target: 11900,
        newCustomers: 12,
        churnedCustomers: 1,
        customerExposure: 53,
      },
      enterprise: {
        revenue: 13870,
        target: 13200,
        newCustomers: 5,
        churnedCustomers: 0,
        customerExposure: 20,
      },
    },
  },
  {
    month: '2026-05',
    label: 'May',
    plans: {
      starter: {
        revenue: 3990,
        target: 4100,
        newCustomers: 9,
        churnedCustomers: 1,
        customerExposure: 74,
      },
      growth: {
        revenue: 12420,
        target: 12600,
        newCustomers: 12,
        churnedCustomers: 1,
        customerExposure: 56,
      },
      enterprise: {
        revenue: 15390,
        target: 14300,
        newCustomers: 6,
        churnedCustomers: 0,
        customerExposure: 21,
      },
    },
  },
  {
    month: '2026-06',
    label: 'Jun',
    plans: {
      starter: {
        revenue: 4180,
        target: 4300,
        newCustomers: 9,
        churnedCustomers: 1,
        customerExposure: 77,
      },
      growth: {
        revenue: 13110,
        target: 13300,
        newCustomers: 13,
        churnedCustomers: 1,
        customerExposure: 59,
      },
      enterprise: {
        revenue: 17310,
        target: 16400,
        newCustomers: 6,
        churnedCustomers: 0,
        customerExposure: 22,
      },
    },
  },
  {
    month: '2026-07',
    label: 'Jul',
    plans: {
      starter: {
        revenue: 4370,
        target: 4500,
        newCustomers: 10,
        churnedCustomers: 1,
        customerExposure: 80,
      },
      growth: {
        revenue: 13800,
        target: 14000,
        newCustomers: 13,
        churnedCustomers: 1,
        customerExposure: 62,
      },
      enterprise: {
        revenue: 20030,
        target: 18500,
        newCustomers: 6,
        churnedCustomers: 0,
        customerExposure: 23,
      },
    },
  },
]);

export const mockDatabase = {
  customers: structuredClone(customerFixtures),
  subscriptions: structuredClone(subscriptionFixtures),
  invoices: structuredClone(invoiceFixtures),
  settings: structuredClone(settingsFixture),
};

export function resetMockDatabase() {
  mockDatabase.customers = structuredClone(customerFixtures);
  mockDatabase.subscriptions = structuredClone(subscriptionFixtures);
  mockDatabase.invoices = structuredClone(invoiceFixtures);
  mockDatabase.settings = structuredClone(settingsFixture);
}
