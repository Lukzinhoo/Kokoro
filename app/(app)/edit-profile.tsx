import { useLocalSearchParams } from 'expo-router';

import { EditProfileScreen } from '../../src/features/app/EditProfileScreen';

export default function EditProfileRoute() {
  const { parte } = useLocalSearchParams<{ parte?: string }>();
  return <EditProfileScreen part={parte} />;
}
