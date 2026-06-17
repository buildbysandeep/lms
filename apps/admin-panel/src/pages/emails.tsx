import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Mail, Send, Users } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/shell/page-header";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
  Input,
} from "@lms/ui";

type Audience = "students" | "teachers" | "all";

export function EmailsPage() {
  const [audience, setAudience] = useState<Audience>("students");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const send = useMutation({
    mutationFn: async () => {
      const { data } = await api.post<{ ok: boolean; recipients: number; sent: number }>(
        "/admin/emails/broadcast",
        { audience, subject, message },
      );
      return data;
    },
    onSuccess: (data) => {
      toast.success(`Sent to ${data.sent} of ${data.recipients} recipients`);
      setSubject("");
      setMessage("");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Email broadcast"
        description="Send a custom email to students, teachers, or everyone on the platform."
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader>
            <h2 className="font-headline text-lg font-bold">Compose message</h2>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="audience">Audience</Label>
              <Select value={audience} onValueChange={(v) => setAudience(v as Audience)}>
                <SelectTrigger id="audience">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="students">All students</SelectItem>
                  <SelectItem value="teachers">All teachers</SelectItem>
                  <SelectItem value="all">Everyone (students + teachers)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="subject">Subject</Label>
              <Input
                id="subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Important update from the team"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="message">Message</Label>
              <Textarea
                id="message"
                rows={12}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your message in plain text. It will be wrapped in the platform email template."
              />
            </div>
            <Button
              onClick={() => send.mutate()}
              disabled={send.isPending || subject.length < 3 || message.length < 10}
              className="gap-2"
            >
              <Send className="h-4 w-4" />
              {send.isPending ? "Sending…" : "Send broadcast"}
            </Button>
          </CardContent>
        </Card>

        <aside className="space-y-4">
          <Card>
            <CardContent className="space-y-3 p-5 text-sm text-on-surface-variant">
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <p>
                  Emails are sent via Resend using the platform template. Configure{" "}
                  <code className="text-xs">RESEND_API_KEY</code> and{" "}
                  <code className="text-xs">EMAIL_FROM</code> in the API environment.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <Users className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <p>Only active accounts receive broadcasts. Delivery is capped at 5,000 recipients per send.</p>
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}

export default EmailsPage;
