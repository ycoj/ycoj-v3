'use client';

import AwardSchoolAutoComplete from './award-school-auto-complete';
import { Button } from '@/shared/components/ui/button';
import { Field, FieldContent, FieldLabel } from '@/shared/components/ui/field';
import { Input } from '@/shared/components/ui/input';
import { LoaderCircle, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';

type Props = {
  defaultName: string;
  defaultSchool: string;
};

export default function AwardSearchForm({ defaultName, defaultSchool }: Props) {
  const t = useTranslations('award');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [name, setName] = useState(defaultName);
  const [school, setSchool] = useState(defaultSchool);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    setName(defaultName);
    setSchool(defaultSchool);
  }, [defaultName, defaultSchool]);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;
    const params = new URLSearchParams(searchParams.toString());
    params.delete('page');
    params.set('name', trimmedName);
    params.set('school', school.trim());
    startTransition(() => router.push(`${pathname}?${params.toString()}`));
  };

  return (
    <form
      className="space-y-4 rounded-lg border p-4"
      onSubmit={submit}
      data-llm-visible="true"
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] md:items-end">
        <Field>
          <FieldLabel htmlFor="award-search-name">{t('searchName')}</FieldLabel>
          <FieldContent>
            <Input
              id="award-search-name"
              value={name}
              maxLength={64}
              autoComplete="off"
              disabled={pending}
              placeholder={t('searchNamePlaceholder')}
              onChange={(event) => setName(event.target.value)}
            />
          </FieldContent>
        </Field>
        <Field>
          <FieldLabel htmlFor="award-search-school">
            {t('searchSchool')}
          </FieldLabel>
          <FieldContent>
            <AwardSchoolAutoComplete
              id="award-search-school"
              value={school}
              onValueChange={setSchool}
              disabled={pending}
              placeholder={t('searchSchoolPlaceholder')}
              ariaLabel={t('searchSchool')}
            />
          </FieldContent>
        </Field>
        <Button type="submit" disabled={pending || !name.trim()}>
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
