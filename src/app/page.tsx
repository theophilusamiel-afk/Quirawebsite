import AuthScreen from "@/components/AuthScreen";
import Dashboard from "@/components/Dashboard";
import { getAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const auth = await getAuth();
  if (!auth) return <AuthScreen />;
  return <Dashboard user={auth.user} />;
}
