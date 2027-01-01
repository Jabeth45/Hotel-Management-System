import { Building2, ShieldCheck } from "lucide-react";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";

export default function SignIn() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md p-2">
        <CardContent className="pt-6">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-foreground">StayOps HMS</h1>
              <p className="text-xs text-muted">Hotel Operations &amp; Front Desk</p>
            </div>
          </div>

          <div className="mb-6 space-y-1.5">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">Staff Sign In</h2>
            <p className="text-sm text-muted">
              Sign in with your invited Google workspace account to access rooms, bookings, and guest operations.
            </p>
          </div>

          <a href="/api/auth/google" className="block">
            <Button className="w-full h-10" size="lg">
              Continue with Google
            </Button>
          </a>

          <div className="mt-6 flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2.5 text-xs text-muted">
            <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
            <span>Access is restricted to active, invited hotel staff members.</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
