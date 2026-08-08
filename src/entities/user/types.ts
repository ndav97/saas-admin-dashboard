export type UserRole = 'admin' | 'manager' | 'viewer';

export type Timezone =
  'America/Lima' | 'America/Bogota' | 'America/Mexico_City' | 'America/New_York';
export type DateFormat = 'dd/mm/yyyy' | 'mm/dd/yyyy';
export type WeekStart = 'monday' | 'sunday';
export type InterfaceDensity = 'comfortable' | 'compact';

export type User = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
};

export type UserProfile = {
  id: string;
  name: string;
  email: string;
  jobTitle: string;
  role: UserRole;
};

export type UpdateUserProfileInput = Pick<UserProfile, 'name' | 'email' | 'jobTitle'>;

export type UserPreferences = {
  timezone: Timezone;
  dateFormat: DateFormat;
  weekStart: WeekStart;
  density: InterfaceDensity;
  emailDigest: boolean;
  billingAlerts: boolean;
  productUpdates: boolean;
};

export type UserSettings = {
  profile: UserProfile;
  preferences: UserPreferences;
  updatedAt: string;
};
