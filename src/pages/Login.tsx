import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import AuthCard, { Field } from "@/components/AuthCard";
import { signIn, useUser } from "@/lib/session";
import { useSyncStatus } from "@/lib/tripStore";
import api from "@/utils/api";

const Login = () => {
  const navigate = useNavigate();
  const user = useUser();
  // An expired login still has a user, but needs this form.
  const expired = useSyncStatus() === "signin";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  if (user && !expired) return <Navigate to="/my-trips" replace />;

  const onSubmit = async () => {
    const { data } = await api.post("/api/auth/login", { email, password });
    signIn(data.token, data.user);
    toast.success(`Welcome back, ${data.user.name}`);
    navigate("/my-trips");
  };

  return (
    <AuthCard title="Welcome back" description="Log in to see your trips on this device." submit="Log in" failure="Could not log you in. Please try again." onSubmit={onSubmit}>
      <Field id="email" label="Email" type="email" autoComplete="email" value={email} onChange={setEmail} />
      <Field id="password" label="Password" type="password" autoComplete="current-password" value={password} onChange={setPassword} />
      <p className="text-sm text-muted-foreground">New here? <Link to="/signup" className="font-medium text-brand underline-offset-4 hover:underline">Create an account</Link></p>
    </AuthCard>
  );
};

export default Login;
