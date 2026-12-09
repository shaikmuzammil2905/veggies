import { prisma } from "./prisma";

interface PushMessage {
  to: string;
  sound?: "default" | null;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  channelId?: string;
  priority?: "default" | "normal" | "high";
}

function isExpoPushToken(token: string): boolean {
  return token.startsWith("ExponentPushToken[") || token.startsWith("ExpoPushToken[");
}

/**
 * Sends external push notifications via Expo Push Notification Service.
 * Works with both Expo Go and EAS Cloud APK builds.
 */
export async function sendExpoPushToUsers(params: {
  userIds: string[];
  title: string;
  body: string;
  data?: Record<string, unknown>;
  channelId?: string;
}) {
  const uniqueIds = Array.from(new Set(params.userIds.filter(Boolean)));
  if (uniqueIds.length === 0) return { sent: 0 };

  try {
    const tokens = await prisma.expoPushToken.findMany({
      where: { userId: { in: uniqueIds } },
      select: { token: true },
    });

    const validTokens = tokens.map((t) => t.token).filter(isExpoPushToken);
    if (validTokens.length === 0) return { sent: 0 };

    const messages: PushMessage[] = validTokens.map((to) => ({
      to,
      sound: "default",
      title: params.title,
      body: params.body,
      data: params.data || {},
      channelId: params.channelId || "orders",
      priority: "high",
    }));

    // Expo Push API accepts up to 100 messages per request
    let sent = 0;
    for (let i = 0; i < messages.length; i += 100) {
      const chunk = messages.slice(i, i + 100);
      const res = await fetch("https://exp.host/--/api/v2/push/send", {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Accept-encoding": "gzip, deflate",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(chunk),
      });
      if (res.ok) {
        sent += chunk.length;
      }
    }

    return { sent };
  } catch (error) {
    console.warn("sendExpoPushToUsers warning:", error);
    return { sent: 0 };
  }
}

/**
 * Creates an in-app Notification row in Prisma AND dispatches an external Expo push notification.
 */
export async function createAndPushNotification(params: {
  userId?: string | null;
  forAdmin?: boolean;
  title: string;
  message: string;
  type?: "ORDER" | "BUSINESS" | "PAYMENT" | "INFO";
  link?: string;
  data?: Record<string, unknown>;
}) {
  const notification = await prisma.notification.create({
    data: {
      userId: params.userId ?? null,
      forAdmin: Boolean(params.forAdmin),
      type: params.type || "INFO",
      title: params.title,
      message: params.message,
      link: params.link,
    },
  });

  if (params.userId) {
    await sendExpoPushToUsers({
      userIds: [params.userId],
      title: params.title,
      body: params.message,
      data: {
        notificationId: notification.id,
        link: params.link || "/account/notifications",
        type: params.type || "INFO",
        ...(params.data || {}),
      },
    });
  }

  return notification;
}
