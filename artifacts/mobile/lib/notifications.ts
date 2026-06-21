import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { supabase } from "./supabase";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function registerPushToken(userId: string): Promise<string | null> {
  if (Platform.OS === "web") return null;

  try {
    const permResult = await Notifications.getPermissionsAsync() as any;
    let isGranted: boolean = permResult.granted ?? permResult.status === "granted";

    if (!isGranted) {
      const reqResult = await Notifications.requestPermissionsAsync() as any;
      isGranted = reqResult.granted ?? reqResult.status === "granted";
    }

    if (!isGranted) return null;

    const projectId = process.env.EXPO_PUBLIC_PROJECT_ID;
    const tokenData = await Notifications.getExpoPushTokenAsync({ projectId });
    const token = tokenData.data;

    if (!token) return null;

    await supabase.from("push_tokens").upsert(
      {
        user_id: userId,
        token,
        platform: Platform.OS,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,token" }
    );

    return token;
  } catch {
    return null;
  }
}

export async function sendPushNotification(
  recipientId: string,
  title: string,
  body: string,
  data?: Record<string, string>
): Promise<void> {
  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) return;

  try {
    await fetch(`${supabaseUrl}/functions/v1/send-push`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${supabaseKey}`,
      },
      body: JSON.stringify({ recipient_id: recipientId, title, body, data }),
    });
  } catch {
    // silent — push notifications are non-critical
  }
}

export async function monitorMessage(
  messageId: string,
  chatId: string,
  userId: string,
  content: string
): Promise<{ flagged: boolean; type: string }> {
  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) return { flagged: false, type: "safe" };

  try {
    const res = await fetch(`${supabaseUrl}/functions/v1/monitor-message`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${supabaseKey}`,
      },
      body: JSON.stringify({ message_id: messageId, chat_id: chatId, user_id: userId, content }),
    });
    if (res.ok) return await res.json();
  } catch {
    // AI monitoring failure is non-critical — allow message through
  }
  return { flagged: false, type: "safe" };
}

export async function moderateProduct(productId: string): Promise<void> {
  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) return;

  try {
    await fetch(`${supabaseUrl}/functions/v1/moderate-product`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${supabaseKey}`,
      },
      body: JSON.stringify({ product_id: productId }),
    });
  } catch {
    // silent
  }
}
