import { InfraiError, InfraiRealtime, workspaceRequest } from "./infrai_realtime.ts";

export function decideOnlineSummary(users: Array<{ id: string }>) {
  return { onlineCount: users.length, status: users.length > 0 ? "active" : "quiet" } as const;
}

export async function runWorkspace(request: unknown) {
  const input = workspaceRequest.parse(request);
  const key = process.env.INFRAI_API_KEY;
  if (!key) throw new Error("INFRAI_API_KEY is required");
  const infrai = new InfraiRealtime(key);
  const presence = await infrai.getPresence(input.channel);
  const summary = decideOnlineSummary(presence.users);
  await infrai.issueToken(input.channel, `${input.workspace}-dashboard`);
  await infrai.publish(input.channel, "campaign.report", {
    campaign: input.campaign.name,
    raised: input.campaign.raised,
    online: summary.onlineCount
  }, input.workspace);
  return {
    workspace: input.workspace,
    presence: summary,
    receiptCount: input.receipts.length,
    reminderCount: input.reminders.length
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const sample = {
    workspace: "harbor-help",
    channel: "workspace-harbor-help",
    receipts: [{ donor: "donor-17", amount: 80 }],
    reminders: [{ volunteer: "volunteer-4", due: "2026-11-01" }],
    campaign: { name: "winter meals", raised: 1240 }
  };
  runWorkspace(sample).then(console.log).catch((error: unknown) => {
    const detail = error instanceof InfraiError ? `${error.code}: ${error.message}` : String(error);
    console.error(detail);
    process.exitCode = 1;
  });
}
