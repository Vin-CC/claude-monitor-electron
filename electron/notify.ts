import { Notification } from 'electron';

export function notify(title: string, body: string) {
  if (Notification.isSupported()) {
    new Notification({ title, body, urgency: 'critical' }).show();
  }
}
