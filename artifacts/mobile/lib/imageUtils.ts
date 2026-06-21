import * as ImageManipulator from "expo-image-manipulator";
import { Platform } from "react-native";

export async function compressImage(uri: string, maxWidth = 1080, quality = 0.75): Promise<string> {
  if (Platform.OS === "web") return uri;
  try {
    const result = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: maxWidth } }],
      { compress: quality, format: ImageManipulator.SaveFormat.JPEG }
    );
    return result.uri;
  } catch {
    return uri;
  }
}

export async function compressImages(uris: string[], maxWidth = 1080, quality = 0.75): Promise<string[]> {
  return Promise.all(uris.map((uri) => compressImage(uri, maxWidth, quality)));
}
