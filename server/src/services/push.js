import webpush from "web-push";

const publicKey = process.env.VAPID_PUBLIC_KEY;
const privateKey = process.env.VAPID_PRIVATE_KEY;
const subject = process.env.VAPID_SUBJECT || "mailto:admin@example.com";

if (publicKey && privateKey && !publicKey.includes("PASTE_") && !privateKey.includes("PASTE_")) {
  webpush.setVapidDetails(subject, publicKey, privateKey);
}

export const pushReady = Boolean(publicKey && privateKey && !publicKey.includes("PASTE_") && !privateKey.includes("PASTE_"));
export const getPublicKey = () => publicKey || "";

export async function sendPush(subscription, payload) {
  if (!pushReady) throw new Error("VAPID keys are not configured");
  return webpush.sendNotification(subscription, JSON.stringify(payload));
}
