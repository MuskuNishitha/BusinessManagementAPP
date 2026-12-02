import React from 'react';
import { Building2, ChevronDown } from 'lucide-react-native';
import { Action } from './AccountUI';
import { useBusiness } from './business';

export function BusinessSwitch() {
  const { business, openBusinesses } = useBusiness();
  return (
    <Action
      secondary
      pill
      icon={Building2}
      trailingIcon={ChevronDown}
      label={business?.name ?? 'Select a business'}
      onPress={openBusinesses}
    />
  );
}
