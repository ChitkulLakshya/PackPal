import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiMessage } from "@/utils/api";

interface AuthCardProps {
  title: string;
  description: string;
  submit: string;
  failure: string;
  children: ReactNode;
  onSubmit: () => Promise<void>;
}

/** Shared shell for the login and sign-up forms. */
const AuthCard = ({ title, description, submit, failure, children, onSubmit }: AuthCardProps) => {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [slow, setSlow] = useState(false);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    const timer = setTimeout(() => setSlow(true), 4000);
    try {
      await onSubmit();
    } catch (err) {
      setError(apiMessage(err, failure));
    } finally {
      clearTimeout(timer);
      setSlow(false);
      setBusy(false);
    }
  };

  return (
    <div className="container flex max-w-md flex-col justify-center px-4 py-16">
      <Card className="animate-fade-in shadow-lg">
        <CardHeader>
          <h1 className="text-3xl font-bold">{title}</h1>
          <CardDescription className="text-base">{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-5" onSubmit={(e) => void send(e)}>
            {children}
            {error && <p role="alert" className="rounded-lg bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">{error}</p>}
            <Button type="submit" size="lg" className="w-full" disabled={busy}>{busy && <Loader2 className="animate-spin" />} {submit}</Button>
            {slow && <p role="status" className="text-center text-sm text-muted-foreground">The server is waking up. This can take up to a minute.</p>}
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

interface FieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "email" | "password";
  autoComplete: string;
  minLength?: number;
  hint?: string;
}

export const Field = ({ id, label, value, onChange, type = "text", autoComplete, minLength, hint }: FieldProps) => {
  const [visible, setVisible] = useState(false);
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input id={id} required type={visible ? "text" : type} value={value} minLength={minLength} autoComplete={autoComplete} aria-describedby={hint ? `${id}-hint` : undefined} onChange={(e) => onChange(e.target.value)} className={type === "password" ? "pr-11" : undefined} />
        {type === "password" && (
          <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted-foreground hover:text-foreground">
            {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
      {hint && <p id={`${id}-hint`} className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
};

export default AuthCard;
