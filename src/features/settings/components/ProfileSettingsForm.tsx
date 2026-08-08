import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import type { FieldPath } from 'react-hook-form';

import type {
  UpdateUserProfileInput,
  UserProfile,
  UserRole,
} from '@/entities/user/types';
import { updateUserProfileSchema } from '@/features/settings/lib/settingsSchemas';
import type { ApiError } from '@/services/api/httpClient';
import {
  Avatar,
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  Field,
  Input,
} from '@/shared/ui';

type ProfileSettingsFormProps = {
  profile: UserProfile;
  onSubmit: (values: UpdateUserProfileInput) => void | Promise<void>;
  isPending?: boolean;
  apiError?: ApiError;
};

const profileFieldNames: FieldPath<UpdateUserProfileInput>[] = [
  'name',
  'email',
  'jobTitle',
];

const roleLabels: Record<UserRole, string> = {
  admin: 'Administradora',
  manager: 'Manager',
  viewer: 'Visualizadora',
};

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? '')
    .join('');
}

export function ProfileSettingsForm({
  apiError,
  isPending = false,
  onSubmit,
  profile,
}: ProfileSettingsFormProps) {
  const id = useId();
  const titleId = `${id}-title`;
  const { email, jobTitle, name } = profile;
  const profileSnapshot = useMemo<UpdateUserProfileInput>(
    () => ({ email, jobTitle, name }),
    [email, jobTitle, name],
  );
  const form = useForm<UpdateUserProfileInput>({
    defaultValues: profileSnapshot,
    resolver: zodResolver(updateUserProfileSchema),
  });
  const { clearErrors, getFieldState, reset, setError } = form;

  useEffect(() => {
    reset(profileSnapshot);
  }, [profileSnapshot, reset]);

  useEffect(() => {
    for (const field of profileFieldNames) {
      if (getFieldState(field).error?.type === 'server') {
        clearErrors(field);
      }
    }

    if (!apiError) return;

    for (const [field, messages] of Object.entries(apiError.details ?? {})) {
      if (
        profileFieldNames.includes(field as FieldPath<UpdateUserProfileInput>) &&
        messages[0]
      ) {
        setError(field as FieldPath<UpdateUserProfileInput>, {
          message: messages[0],
          type: 'server',
        });
      }
    }
  }, [apiError, clearErrors, getFieldState, setError]);

  const nameError = form.formState.errors.name?.message;
  const emailError = form.formState.errors.email?.message;
  const jobTitleError = form.formState.errors.jobTitle?.message;

  return (
    <Card aria-labelledby={titleId}>
      <form
        onSubmit={(event) => {
          void form.handleSubmit(onSubmit)(event);
        }}
      >
        <CardHeader>
          <CardTitle id={titleId}>Perfil</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {apiError ? (
            <p className="text-sm text-destructive" role="alert">
              {apiError.message}
            </p>
          ) : null}

          <div className="flex items-center gap-3">
            <Avatar
              alt={`Avatar de ${profile.name}`}
              fallback={getInitials(profile.name)}
              size="lg"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-foreground">
                {profile.name}
              </p>
              <p className="truncate text-xs text-muted-foreground">{profile.email}</p>
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <Field error={nameError} htmlFor={`${id}-name`} label="Nombre">
              <Input
                autoComplete="name"
                disabled={isPending}
                id={`${id}-name`}
                invalid={Boolean(nameError)}
                {...form.register('name')}
              />
            </Field>
            <Field error={emailError} htmlFor={`${id}-email`} label="Email">
              <Input
                autoComplete="email"
                disabled={isPending}
                id={`${id}-email`}
                invalid={Boolean(emailError)}
                type="email"
                {...form.register('email')}
              />
            </Field>
            <Field error={jobTitleError} htmlFor={`${id}-job-title`} label="Cargo">
              <Input
                autoComplete="organization-title"
                disabled={isPending}
                id={`${id}-job-title`}
                invalid={Boolean(jobTitleError)}
                {...form.register('jobTitle')}
              />
            </Field>
            <Field htmlFor={`${id}-role`} label="Rol">
              <Input id={`${id}-role`} readOnly value={roleLabels[profile.role]} />
            </Field>
          </div>
        </CardContent>
        <CardFooter className="flex-col items-stretch sm:flex-row sm:items-center sm:justify-end">
          <Button
            disabled={isPending}
            onClick={() => reset(profileSnapshot)}
            type="button"
            variant="outline"
          >
            Restablecer
          </Button>
          <Button disabled={isPending} type="submit">
            {isPending ? 'Guardando perfil...' : 'Guardar perfil'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
