import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Field } from "@/components/AuthCard";
import SyncBadge from "@/components/layout/SyncBadge";
import PageHeader from "@/components/PageHeader";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { signOut, useUser } from "@/lib/session";
import { forgetDeviceCopy, sync, useSyncStatus, useTrips } from "@/lib/tripStore";
import api, { apiMessage } from "@/utils/api";

const Account = () => {
  const navigate = useNavigate();
  const user = useUser();
  const trips = useTrips();
  const status = useSyncStatus();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!user) return <Navigate to="/login" replace />;

  const remove = async () => {
    setBusy(true);
    setError("");
    try {
      await api.delete("/api/auth/user", { data: { password } });
      forgetDeviceCopy();
      signOut();
      toast.success("Your account and trips are deleted");
      navigate("/");
    } catch (err) {
      setError(apiMessage(err, "Could not delete your account. Please try again."));
      setBusy(false);
    }
  };

  return (
    <div className="container max-w-2xl px-4 py-12">
      <PageHeader title="Account" />
      <dl className="divide-y divide-border rounded-2xl border border-border bg-card px-6">
        {[["Name", user.name], ["Email", user.email], ["Trips", String(trips.length)]].map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-4"><dt className="text-muted-foreground">{label}</dt><dd className="truncate font-medium">{value}</dd></div>
        ))}
        <div className="flex items-center justify-between gap-4 py-4">
          <dt><SyncBadge /></dt>
          <dd>{status === "signin" ? <Button size="sm" onClick={() => navigate("/login")}>Log in again</Button> : <Button size="sm" variant="outline" disabled={status === "syncing"} onClick={() => void sync()}>Sync now</Button>}</dd>
        </div>
      </dl>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">Delete account</h2>
          <p className="text-muted-foreground">Removes your account and every trip in it, for good.</p>
        </div>
        <AlertDialog onOpenChange={() => { setPassword(""); setError(""); }}>
          <AlertDialogTrigger asChild><Button variant="outline" className="text-destructive">Delete account</Button></AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your account?</AlertDialogTitle>
              <AlertDialogDescription>This deletes {trips.length === 1 ? "1 trip" : `${trips.length} trips`} and cannot be undone. Enter your password to confirm.</AlertDialogDescription>
            </AlertDialogHeader>
            <form onSubmit={(e) => { e.preventDefault(); void remove(); }} className="space-y-4">
              <Field id="confirm-password" label="Password" type="password" autoComplete="current-password" value={password} onChange={setPassword} />
              {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
              <AlertDialogFooter>
                <AlertDialogCancel type="button">Keep account</AlertDialogCancel>
                <Button type="submit" variant="destructive" disabled={busy}>Delete account</Button>
              </AlertDialogFooter>
            </form>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
};

export default Account;
