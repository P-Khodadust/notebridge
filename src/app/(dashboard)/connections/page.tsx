import { cn } from "cn";
import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import { AppTile } from "@/components/app-tile";
import { LocalTime } from "@/components/local-time";
import { buttonVariants } from "@/components/ui/button";
import { MCP_URL } from "@/lib/env";
import { requireUser } from "@/lib/session";
import { listConnections } from "@/server/connections";
import { PageHeader } from "../page-header";
import { CopyText } from "./copy-text";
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
        <ul className="mb-10 divide-y rounded-xl border bg-card px-5">
          {apps.map((app) => (
            <li key={app.clientId} className="flex flex-wrap items-start gap-x-4 gap-y-3 py-5">
              <AppTile name={app.name} logo={app.logo} className="size-10" />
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
          Give the app this address. It sends you back here to choose what it can do.
        </p>
        <CopyText label="Server address" text={MCP_URL} />
        <ul className="mt-6 divide-y rounded-xl border bg-card px-5">
          <Guide app="Claude" logo="claude.svg" href="https://claude.ai/customize/connectors">
            Open Connectors, choose Add custom connector and paste the address.
          </Guide>
          <Guide app="ChatGPT" logo="chatgpt.svg" href="https://chatgpt.com/plugins">
            Open Plugins, choose Add custom MCP server, paste the address and pick OAuth.
          </Guide>
          <Guide app="Claude Code" logo="claude.svg">
            <span className="mb-3 block">
              Run this in a terminal, then type /mcp in Claude Code to sign in.
            </span>
            <CopyText
              label="Claude Code command"
              text={`claude mcp add --transport http notebridge ${MCP_URL}`}
            />
          </Guide>
        </ul>
        <p className="max-w-prose text-muted-foreground">
          Cursor, VS Code and other apps that support MCP work with the same address.
        </p>
      </section>
    </div>
  );
}

/** How to connect one app, with a link to the place where it's done. */
function Guide({
  app,
  logo,
  href,
  children,
}: {
  app: string;
  logo: string;
  href?: string;
  children: React.ReactNode;
}) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
      <AppTile name={app} logo={logo} className="size-10 self-start" />
      <div className="min-w-0 flex-1 basis-56">
        <h3 className="font-semibold">{app}</h3>
        <div className="text-muted-foreground">{children}</div>
      </div>
      {href && (
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          className={cn(buttonVariants({ variant: "outline" }), "max-sm:ml-14")}
        >
          Open {app}
          <ExternalLink aria-hidden="true" />
          <span className="sr-only">in a new tab</span>
        </a>
      )}
    </li>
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
