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
import { zodResolver } from '@hookform/resolvers/zod';
import { LoaderCircle, Save } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { Controller, useForm } from 'react-hook-form';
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
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      realName: defaultRealName,
      school: defaultSchool,
    },
  });

  const onSubmit = async (values: FormValues) => {
    try {
      await ClientApis.Award.supplementAwardRealname(
        values.realName,
        values.school
      ).send();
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
          className="space-y-4"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <div className="grid gap-4 md:grid-cols-2">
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
                  {...register('realName')}
                />
                <FieldDescription>
                  {realname('form.realNameHelp')}
                </FieldDescription>
                <FieldError errors={[errors.realName]} />
              </FieldContent>
            </Field>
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
                <FieldDescription>
                  {realname('form.schoolHelp')}
                </FieldDescription>
                <FieldError errors={[errors.school]} />
              </FieldContent>
            </Field>
          </div>
          {errors.root?.serverError?.message && (
            <p
              className="text-sm text-destructive"
              role="alert"
              data-llm-text={errors.root.serverError.message}
            >
              {errors.root.serverError.message}
            </p>
          )}
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <LoaderCircle className="animate-spin" />
            ) : (
              <Save />
            )}
            {isSubmitting ? t('identitySaving') : t('identitySave')}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
