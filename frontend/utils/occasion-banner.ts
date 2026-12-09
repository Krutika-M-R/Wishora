import { Alert } from "react-native";
import * as ImagePicker from "expo-image-picker";

const MAX_BANNER_LENGTH = 1_000_000;

export function isOccasionBannerImage(bannerUrl: string | null) {
  return Boolean(bannerUrl && (bannerUrl.startsWith("data:image/") || /^https?:\/\//i.test(bannerUrl)));
}

export async function pickOccasionBanner(): Promise<string | null> {
  try {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Photo access needed", "Allow Wishora to access your gallery to choose an occasion banner.");
      return null;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.45,
      base64: true
    });
    if (result.canceled) return null;

    const photo = result.assets[0];
    if (!photo.base64 || (photo.mimeType !== "image/jpeg" && photo.mimeType !== "image/png")) {
      Alert.alert("Image not supported", "Choose a JPEG or PNG image.");
      return null;
    }

    const bannerUrl = `data:${photo.mimeType};base64,${photo.base64}`;
    if (bannerUrl.length > MAX_BANNER_LENGTH) {
      Alert.alert("Image is too large", "Choose a smaller photo for this occasion.");
      return null;
    }
    return bannerUrl;
  } catch {
    Alert.alert("Photo unavailable", "Could not open your gallery. Please try again.");
    return null;
  }
}
