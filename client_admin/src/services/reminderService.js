import api from "./api";

const canPush = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

export const checkIn = () => api.post("/push/check-in");

const getSubscription = async () => {
  if (!canPush()) return null;
  const registration = await navigator.serviceWorker.getRegistration("/sw.js");
  return registration?.pushManager.getSubscription();
};

export const remindersOn = async () => Boolean(await getSubscription());

export const turnOnReminders = async () => {
  if (!canPush()) throw new Error("On iPhone, add to Home Screen first");
  // Must come first: browsers only show the prompt straight after a tap.
  if ((await Notification.requestPermission()) !== "granted") {
    throw new Error("Allow them in browser settings first");
  }
  const { data } = await api.get("/push/key");
  await navigator.serviceWorker.register("/sw.js");
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: data.data });
  try {
    await api.post("/push/subscriptions", {
      subscription,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
  } catch (error) {
    await subscription.unsubscribe(); // Otherwise the switch would say On with nothing saved.
    throw error;
  }
};

export const turnOffReminders = async () => {
  const subscription = await getSubscription();
  if (!subscription) return;
  await api.delete("/push/subscriptions", { data: { endpoint: subscription.endpoint } });
  await subscription.unsubscribe();
};
