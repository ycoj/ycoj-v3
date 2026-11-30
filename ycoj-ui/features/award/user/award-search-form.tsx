'use client';

import AwardSchoolAutoComplete from './award-school-auto-complete';
import { Button } from '@/shared/components/ui/button';
import { Field, FieldContent, FieldLabel } from '@/shared/components/ui/field';
import { Input } from '@/shared/components/ui/input';
import { LoaderCircle, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';

type Props = {
  defaultName: string;
  defaultSchool: string;
};

export default function AwardSearchForm({ defaultName, defaultSchool }: Props) {
  const t = useTranslations('award');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get('name') ?? '').trim();
    if (!name) return;
    const school = String(formData.get('school') ?? '').trim();
    const params = new URLSearchParams(searchParams.toString());
    params.delete('page');
    params.set('name', name);
    params.set('school', school);
    startTransition(() => router.push(`${pathname}?${params.toString()}`));
  };

  return (
    <form
      className="space-y-4 rounded-lg border p-4"
      onSubmit={submit}
      data-llm-visible="true"
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] md:items-end">
        <Field>
          <FieldLabel htmlFor="award-search-school">
            {t('searchSchool')}
          </FieldLabel>
          <FieldContent>
            <AwardSchoolAutoComplete
              id="award-search-school"
              name="school"
              defaultValue={defaultSchool}
              disabled={pending}
              placeholder={t('searchSchoolPlaceholder')}
              ariaLabel={t('searchSchool')}
            />
          </FieldContent>
        </Field>
        <Field>
          <FieldLabel htmlFor="award-search-name">{t('searchName')}</FieldLabel>
          <FieldContent>
            <Input
              id="award-search-name"
              name="name"
              defaultValue={defaultName}
              required
              maxLength={64}
              autoComplete="off"
              disabled={pending}
              placeholder={t('searchNamePlaceholder')}
            />
          </FieldContent>
        </Field>
        <Button type="submit" disabled={pending}>
          {pending ? <LoaderCircle className="animate-spin" /> : <Search />}
          {pending ? t('searching') : t('search')}
        </Button>
      </div>
      <p
        className="text-sm text-muted-foreground"
        data-llm-text={t('searchDescription')}
      >
        {t('searchDescription')}
      </p>
    </form>
  );
}
