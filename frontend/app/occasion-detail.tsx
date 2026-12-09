import { useLocalSearchParams } from "expo-router";
import OccasionGiftPage from "../components/OccasionGiftPage";

export default function OccasionDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <OccasionGiftPage occasionId={id} />;
}
