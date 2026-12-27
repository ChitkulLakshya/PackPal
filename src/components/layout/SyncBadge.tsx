import { Check, CloudOff, HardDrive, Loader2, LogIn } from "lucide-react";
import { useSyncStatus, type SyncStatus } from "@/lib/tripStore";

const LABELS: Record<SyncStatus, { text: string; icon: typeof Check }> = {
  device: { text: "Saved on this device", icon: HardDrive },
  syncing: { text: "Syncing…", icon: Loader2 },
  synced: { text: "Synced to your account", icon: Check },
  offline: { text: "Offline. Will sync later", icon: CloudOff },
  signin: { text: "Log in again to sync", icon: LogIn },
  unsupported: { text: "Saved on this device", icon: HardDrive },
};

const SyncBadge = () => {
  const status = useSyncStatus();
  const { text, icon: Icon } = LABELS[status];
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground" role="status">
      <Icon className={`h-3.5 w-3.5 ${status === "syncing" ? "animate-spin" : ""}`} aria-hidden />
      {text}
    </span>
  );
};

export default SyncBadge;
