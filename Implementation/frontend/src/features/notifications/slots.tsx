import { MessageSquare } from "lucide-react";
import type { FeatureSlot } from "../../app/features";
import { NotificationPage } from "./index";

/** Role-separated routing exposes status and recovery without granting pass handling to administrators. */
export const notificationFeatures: readonly FeatureSlot[] = [
  { path: "/staff/notifications", label: "WhatsApp notifications", role: "COUNTER_STAFF", icon: MessageSquare, element: <NotificationPage /> },
  { path: "/admin/notifications", label: "WhatsApp notifications", role: "ADMIN", icon: MessageSquare, element: <NotificationPage /> },
];
