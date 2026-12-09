import { useLocalSearchParams } from "expo-router";
import OccasionGiftPage from "../../components/OccasionGiftPage";

export default function OccasionInviteScreen() {
  const { inviteCode } = useLocalSearchParams<{ inviteCode?: string }>();
  return <OccasionGiftPage inviteCode={inviteCode} />;
}
