import type { Metadata } from "next";
import { AppTile } from "@/components/app-tile";
import { LocalTime } from "@/components/local-time";
import { MCP_URL } from "@/lib/env";
import { requireUser } from "@/lib/session";
import { listConnections } from "@/server/connections";
import { PageHeader } from "../page-header";
import { CopyAddress } from "./copy-address";
import { RevokeButton } from "./revoke-button";

export const metadata: Metadata = { title: "Connected apps" };

export default async function ConnectionsPage() {
  const user = await requireUser();
  const apps = await listConnections(user.id);

  return (
    <div className="max-w-4xl px-4 py-6 md:px-8 md:py-8">
      <PageHeader title="Connected apps">
        Everything that can reach your notes and tasks. Revoking access takes effect right away.
      </PageHeader>

      {apps.length > 0 && (
        <ul className="mb-10 divide-y border-y">
          {apps.map((app) => (
            <li key={app.clientId} className="flex flex-wrap items-start gap-x-4 gap-y-3 py-5">
              <AppTile name={app.name} className="size-10" />
              <div className="min-w-0 flex-1 basis-56 space-y-2">
                <h2 className="text-base font-semibold wrap-anywhere">{app.name}</h2>
                <dl className="grid grid-cols-[5.5rem_1fr] gap-y-1 text-muted-foreground">
                  {app.see.length > 0 && <Access label="Can see" items={app.see} />}
                  {app.change.length > 0 && <Access label="Can change" items={app.change} />}
                  <dt>Connected</dt>
                  <dd>
                    <LocalTime date={app.connectedAt} />
                  </dd>
                  <dt>Last used</dt>
                  <dd>
                    {app.lastUsedAt ? (
                      <LocalTime date={app.lastUsedAt} timeStyle="short" />
                    ) : (
                      "Not yet"
                    )}
                  </dd>
                </dl>
              </div>
              <div className="max-sm:ml-14">
                <RevokeButton clientId={app.clientId} name={app.name} />
              </div>
            </li>
          ))}
        </ul>
      )}

      <section aria-labelledby="connect" className="space-y-3">
        <h2 id="connect" className="text-xl font-semibold">
          {apps.length > 0 ? "Connect another app" : "Connect your first app"}
        </h2>
        <p className="max-w-prose text-muted-foreground">
          In Claude, ChatGPT or another app that supports MCP, add a custom connector with this
          address. The app sends you here to choose what it can do.
        </p>
        <CopyAddress address={MCP_URL} />
      </section>
    </div>
  );
}

function Access({ label, items }: { label: string; items: string[] }) {
  return (
    <>
      <dt>{label}</dt>
      <dd className="text-app">{items.join(", ")}</dd>
    </>
  );
}
