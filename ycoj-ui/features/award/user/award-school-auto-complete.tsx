'use client';

import ClientApis from '@/api/client/method';
import AsyncAutoComplete from '@/shared/components/async-auto-complete';
import type { AwardSchoolOption } from '@/shared/types/award';
import { useTranslations } from 'next-intl';
import { useCallback, useState } from 'react';

type Props = {
  value?: string;
  onValueChange?: (value: string) => void;
  defaultValue?: string;
  name?: string;
  placeholder?: string;
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
  inputClassName?: string;
  id?: string;
  onBlur?: () => void;
};

const schoolKey = (school: AwardSchoolOption) => school.name;

export default function AwardSchoolAutoComplete({
  value,
  onValueChange,
  defaultValue = '',
  name,
  placeholder,
  ariaLabel,
  ...props
}: Props) {
  const t = useTranslations('autoComplete');
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const currentValue = value ?? uncontrolledValue;
  const handleValueChange = (nextValue: string) => {
    if (value === undefined) setUncontrolledValue(nextValue);
    onValueChange?.(nextValue);
  };
  const searchItems = useCallback(async (query: string) => {
    const response = await ClientApis.Award.searchAwardSchools(query).send();
    return response.schools;
  }, []);

  return (
    <>
      <AsyncAutoComplete<AwardSchoolOption>
        {...props}
        value={currentValue}
        onValueChange={handleValueChange}
        searchItems={searchItems}
        itemKey={schoolKey}
        itemLabel={schoolKey}
        placeholder={placeholder}
        ariaLabel={ariaLabel}
        renderItem={(school) => (
          <div className="min-w-0">
            <div className="truncate font-medium" data-llm-text={school.name}>
              {school.name}
            </div>
            {(school.province || school.city) && (
              <div
                className="text-muted-foreground truncate text-xs"
                data-llm-text={[school.province, school.city]
                  .filter(Boolean)
                  .join(' · ')}
              >
                {[school.province, school.city].filter(Boolean).join(' · ')}
              </div>
            )}
          </div>
        )}
        messages={{
          clear: t('clear'),
          loadFailed: t('loadFailed'),
          loading: t('loading'),
          noResults: t('noResults'),
        }}
      />
      {name && (
        <input type="hidden" name={name} value={currentValue} readOnly />
      )}
    </>
  );
}
