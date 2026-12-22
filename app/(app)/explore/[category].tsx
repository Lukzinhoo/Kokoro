import { useLocalSearchParams } from 'expo-router';

import { CategoryScreen } from '../../../src/features/app/ExploreScreen';

export default function CategoryRoute() {
  const { category } = useLocalSearchParams<{ category: string }>();
  // `key`: trocar de endereço na barra lateral recomeça a tela.
  return <CategoryScreen key={category} category={category} />;
}
