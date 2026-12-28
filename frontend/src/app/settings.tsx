import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { SettingsScreen } from '../modules/profile/screens/SettingsScreen';

export default function SettingsRoute() {
  const { section } = useLocalSearchParams<{ section?: string }>();
  const initialSection = section === 'addresses' ? 'addresses' : 'profile';

  return <SettingsScreen initialSection={initialSection} />;
}
