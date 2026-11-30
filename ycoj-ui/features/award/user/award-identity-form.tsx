'use client';

import AwardSchoolAutoComplete from './award-school-auto-complete';
import ClientApis from '@/api/client/method';
import { Button } from '@/shared/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '@/shared/components/ui/field';
import { Input } from '@/shared/components/ui/input';
import { throwBackendError } from '@/shared/lib/backend-response';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, LoaderCircle, Save } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

type Props = {
  defaultRealName: string;
  defaultSchool: string;
};

type FormValues = {
  realName: string;
  school: string;
};

export default function AwardIdentityForm({
  defaultRealName,
  defaultSchool,
}: Props) {
  const t = useTranslations('award');
  const realname = useTranslations('realname');
  const router = useRouter();
  const [step, setStep] = useState<'school' | 'name'>('school');
  const formRef = useRef<HTMLFormElement>(null);
  const focusOnStepChange = useRef(false);
  const schema = z.object({
    realName: z
      .string()
      .trim()
      .min(2, realname('validation.realNameMin'))
      .max(64, realname('validation.realNameMax')),
    school: z
      .string()
      .trim()
      .min(2, realname('validation.schoolMin'))
      .max(128, realname('validation.schoolMax')),
  });
  const {
    control,
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
    setError,
    trigger,
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      realName: defaultRealName,
      school: defaultSchool,
    },
  });
  const school = useWatch({ control, name: 'school' });

  useEffect(() => {
    if (!focusOnStepChange.current) return;
    const fieldId = step === 'school' ? 'school' : 'name';
    formRef.current
      ?.querySelector<HTMLInputElement>(`#award-identity-${fieldId}`)
      ?.focus();
  }, [step]);

  const save = async (values: FormValues) => {
    try {
      const response = await ClientApis.Award.supplementAwardRealname(
        values.realName,
        values.school
      ).send();
      throwBackendError(response);
      toast.success(t('identitySaved'));
      router.refresh();
    } catch (error) {
      setError('root.serverError', {
        type: 'server',
        message:
          error instanceof Error && error.message
            ? error.message
            : t('identityFailed'),
      });
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    if (step === 'name') {
      await handleSubmit(save)(event);
      return;
    }
    event.preventDefault();
    if (!(await trigger('school'))) return;
    focusOnStepChange.current = true;
    setStep('name');
  };

  return (
    <Card data-llm-visible="true">
      <CardHeader>
        <CardTitle data-llm-text={t('identityTitle')}>
          {t('identityTitle')}
        </CardTitle>
        <CardDescription data-llm-text={t('identityDescription')}>
          {t('identityDescription')}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          ref={formRef}
          className="max-w-lg space-y-4"
          onSubmit={submit}
          noValidate
        >
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {t('identityStep', { step: step === 'school' ? 1 : 2 })}
          </p>
          {step === 'school' ? (
            <Field data-invalid={!!errors.school}>
              <FieldLabel htmlFor="award-identity-school">
                {t('identitySchool')}
              </FieldLabel>
              <FieldContent>
                <Controller
                  control={control}
                  name="school"
                  render={({ field }) => (
                    <AwardSchoolAutoComplete
                      id="award-identity-school"
                      value={field.value}
                      onValueChange={field.onChange}
                      onBlur={field.onBlur}
                      disabled={isSubmitting}
                      placeholder={t('searchSchoolPlaceholder')}
                      ariaLabel={t('identitySchool')}
                    />
                  )}
                />
                <FieldDescription>{t('identitySchoolHelp')}</FieldDescription>
                <FieldError errors={[errors.school]} />
              </FieldContent>
            </Field>
          ) : (
            <>
              <div className="flex flex-wrap items-end justify-between gap-2 rounded-md bg-muted px-3 py-2">
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">
                    {t('identitySchool')}
                  </p>
                  <p className="text-sm font-medium break-words">
                    {school.trim()}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={isSubmitting}
                  onClick={() => setStep('school')}
                >
                  {t('identityChangeSchool')}
                </Button>
              </div>
              <Field data-invalid={!!errors.realName}>
                <FieldLabel htmlFor="award-identity-name">
                  {t('identityName')}
                </FieldLabel>
                <FieldContent>
                  <Input
                    id="award-identity-name"
                    autoComplete="name"
                    maxLength={64}
                    disabled={isSubmitting}
                    aria-invalid={!!errors.realName}
                    aria-describedby="award-identity-name-help"
                    {...register('realName')}
                  />
                  <FieldDescription id="award-identity-name-help">
                    {t('identityNameHelp')}
                  </FieldDescription>
                  <FieldError errors={[errors.realName]} />
                </FieldContent>
              </Field>
              {errors.root?.serverError?.message && (
                <p
                  className="text-sm text-destructive"
                  role="alert"
                  data-llm-text={errors.root.serverError.message}
                >
                  {errors.root.serverError.message}
                </p>
              )}
            </>
          )}
          {step === 'school' ? (
            <Button type="submit">
              {t('identityNext')}
              <ArrowRight />
            </Button>
          ) : (
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <LoaderCircle className="animate-spin" />
              ) : (
                <Save />
              )}
              {isSubmitting ? t('identitySaving') : t('identitySave')}
            </Button>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
