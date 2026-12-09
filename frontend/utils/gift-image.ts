import { Alert } from "react-native";
import * as ImagePicker from "expo-image-picker";

const MAX_IMAGE_LENGTH = 1_000_000;

export async function pickGiftImage(): Promise<string | null> {
  try {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Photo access needed", "Allow Wishora to access your gallery to choose a gift photo.");
      return null;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.45,
      base64: true
    });
    if (result.canceled) return null;

    const photo = result.assets[0];
    if (!photo.base64 || (photo.mimeType !== "image/jpeg" && photo.mimeType !== "image/png")) {
      Alert.alert("Image not supported", "Choose a JPEG or PNG image.");
      return null;
    }

    const imageUrl = `data:${photo.mimeType};base64,${photo.base64}`;
    if (imageUrl.length > MAX_IMAGE_LENGTH) {
      Alert.alert("Image is too large", "Choose a smaller photo for this gift.");
      return null;
    }
    return imageUrl;
  } catch {
    Alert.alert("Photo unavailable", "Could not open your gallery. Please try again.");
    return null;
  }
}
