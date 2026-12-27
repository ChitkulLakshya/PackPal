import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import AuthCard, { Field } from "@/components/AuthCard";
import { signIn, useUser } from "@/lib/session";
import { useTrips } from "@/lib/tripStore";
import api from "@/utils/api";

const Signup = () => {
  const navigate = useNavigate();
  const user = useUser();
  const trips = useTrips();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  if (user) return <Navigate to="/my-trips" replace />;

  const onSubmit = async () => {
    const { data } = await api.post("/api/auth/register", { name, email, password });
    if (data.token) {
      signIn(data.token, data.user);
      toast.success(`Welcome, ${data.user.name}`);
      navigate("/my-trips");
    } else {
      // Servers from before automatic login.
      toast.success("Account created. You can log in now.");
      navigate("/login");
    }
  };

  const keep = trips.length > 0 ? ` The ${trips.length === 1 ? "trip" : `${trips.length} trips`} on this device will be added to it.` : "";
  return (
    <AuthCard title="Create an account" description={`Keep your trips on every device.${keep}`} submit="Sign up" failure="Could not create your account. Please try again." onSubmit={onSubmit}>
      <Field id="name" label="Name" autoComplete="name" value={name} onChange={setName} />
      <Field id="email" label="Email" type="email" autoComplete="email" value={email} onChange={setEmail} />
      <Field id="password" label="Password" type="password" autoComplete="new-password" minLength={8} hint="At least 8 characters" value={password} onChange={setPassword} />
      <p className="text-sm text-muted-foreground">Already have an account? <Link to="/login" className="font-medium text-brand underline-offset-4 hover:underline">Log in</Link></p>
    </AuthCard>
  );
};

export default Signup;
