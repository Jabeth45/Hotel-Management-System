import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { UserPlus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { Dialog } from "../../components/ui/dialog";
import { Input, Label, Select } from "../../components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../components/ui/table";
import { api, type StaffMember, type User } from "../../lib/api";

export default function StaffPage({ user }: { user: User }) {
  const qc = useQueryClient();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"RECEPTIONIST" | "ADMIN">("RECEPTIONIST");
  const [error, setError] = useState("");

  const { data: staff = [], isLoading } = useQuery({
    queryKey: ["staff"],
    queryFn: () => api<StaffMember[]>("/staff"),
  });

  const inviteMutation = useMutation({
    mutationFn: () => api<StaffMember & { emailSent: boolean }>("/staff", "POST", { email, role }),
    onSuccess: () => {
      setError("");
      setEmail("");
      setRole("RECEPTIONIST");
      setInviteOpen(false);
      qc.invalidateQueries({ queryKey: ["staff"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (e: Error) => setError(e.message),
  });

  const toggleActive = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      api(`/staff/${id}`, "PATCH", { isActive }),
    onSuccess: () => {
      setError("");
      qc.invalidateQueries({ queryKey: ["staff"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (e: Error) => setError(e.message),
  });

  const handleInvite = (e: FormEvent) => {
    e.preventDefault();
    setError("");
    inviteMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Staff</h1>
          <p className="text-sm text-muted">Invite staff members and manage account access</p>
        </div>
        <Button size="sm" onClick={() => setInviteOpen(true)}>
          <UserPlus className="h-4 w-4" />
          Invite Staff
        </Button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <Card>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={4} className="py-10 text-center text-sm text-muted">
                  Loading staff...
                </TableCell>
              </TableRow>
            ) : staff.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="py-10 text-center text-sm text-muted">
                  No staff members found.
                </TableCell>
              </TableRow>
            ) : (
              staff.map((member) => {
                const isSelf = member.id === user.id;
                return (
                  <TableRow key={member.id}>
                    <TableCell className="font-medium text-foreground">
                      {member.email}
                      {isSelf && <span className="ml-2 text-xs text-muted">(you)</span>}
                    </TableCell>
                    <TableCell>
                      <Badge variant={member.role === "ADMIN" ? "default" : "neutral"}>
                        {member.role === "ADMIN" ? "Admin" : "Receptionist"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={member.isActive ? "success" : "danger"}>
                        {member.isActive ? "Active" : "Disabled"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isSelf || toggleActive.isPending}
                        onClick={() => toggleActive.mutate({ id: member.id, isActive: !member.isActive })}
                      >
                        {member.isActive ? "Disable" : "Enable"}
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      <Dialog
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite Staff Member"
        description="They will be able to sign in using Google with this email address."
      >
        <form onSubmit={handleInvite} className="space-y-4">
          <div>
            <Label htmlFor="staff-email">Google Email</Label>
            <Input
              id="staff-email"
              type="email"
              placeholder="receptionist@hotel.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div>
            <Label htmlFor="staff-role">Role</Label>
            <Select
              id="staff-role"
              value={role}
              onChange={(e) => setRole(e.target.value as "RECEPTIONIST" | "ADMIN")}
            >
              <option value="RECEPTIONIST">Receptionist</option>
              <option value="ADMIN">Admin</option>
            </Select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setInviteOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={inviteMutation.isPending}>
              {inviteMutation.isPending ? "Inviting..." : "Send Invite"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
