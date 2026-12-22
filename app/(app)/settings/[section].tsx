import { useLocalSearchParams } from 'expo-router';

import { SettingsSection } from '../../../src/features/app/SettingsScreen';

export default function SettingsSectionRoute() {
  const { section } = useLocalSearchParams<{ section: string }>();
  // `key`: trocar de endereço na barra lateral recomeça a tela.
  return <SettingsSection key={section} section={section} />;
}
