import { TriangleAlert, Unplug } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppTile } from "@/components/app-tile";
import { Logo } from "@/components/logo";
import { getSession } from "@/lib/session";
import { readConsentRequest } from "@/server/consent-request";
import { ConsentForm, SwitchAccount } from "./consent-form";

export const metadata: Metadata = { title: "Connect an app" };

export default async function ConsentPage({ searchParams }: PageProps<"/consent">) {
  const session = await getSession();
  if (!session) redirect("/sign-in");

  const request = await readConsentRequest(await searchParams);
  if (!request) {
    return (
      <ConsentShell>
        <Unplug className="size-6 text-muted-foreground" aria-hidden="true" />
        <div className="space-y-2">
          <h1 className="text-xl font-semibold">This request has expired</h1>
          <p className="text-base text-muted-foreground">
            Go back to the app you were connecting and start again.
          </p>
        </div>
      </ConsentShell>
    );
  }

  return (
    <ConsentShell>
      <Bridge
        appName={request.clientName}
        appLogo={request.clientLogo}
        userName={session.user.email}
      />

      <div className="space-y-2">
        <h1 className="text-xl font-semibold text-balance wrap-anywhere">
          {request.clientName} wants to use your NoteBridge
        </h1>
        {request.clientHost && (
          <p className="text-muted-foreground">Identified by {request.clientHost}</p>
        )}
        <p className="flex flex-wrap items-center gap-x-3 text-muted-foreground">
          <span className="wrap-anywhere">{session.user.email}</span>
          <SwitchAccount />
        </p>
      </div>

      <dl className="divide-y border-y">
        <Access label="Can see" items={request.see} />
        <Access label="Can change" items={request.change} />
        <Access label="Can't" items={["delete notes or tasks"]} muted />
      </dl>

      {request.isLocal && (
        <p role="note" className="flex gap-3 text-warning">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          This app runs on your own computer, so we can&apos;t verify who made it. Only continue if
          you just started connecting it yourself.
        </p>
      )}

      <div className="space-y-4">
        <p className="wrap-anywhere text-muted-foreground">
          You&apos;ll be sent to{" "}
          <strong className="font-semibold text-foreground">{request.redirectHost}</strong>.{" "}
          {request.otherHosts.length > 0 && (
            <>
              The app can also send your access to{" "}
              <strong className="font-semibold text-foreground">
                {request.otherHosts.join(", ")}
              </strong>
              .{" "}
            </>
          )}
          {request.staysConnected
            ? "The app stays connected until you revoke access in Connected apps."
            : "You can revoke access at any time in Connected apps."}
        </p>
        <ConsentForm />
      </div>
    </ConsentShell>
  );
}

function ConsentShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 px-4 py-8">
      <Logo />
      <div className="group space-y-6 rounded-xl border bg-card p-6 sm:p-8">{children}</div>
    </main>
  );
}

/** The app and the user, with a gap between them that closes when the user allows access. */
function Bridge({
  appName,
  appLogo,
  userName,
}: {
  appName: string;
  appLogo: string | null;
  userName: string;
}) {
  return (
    <div aria-hidden="true" className="flex items-center">
      <AppTile name={appName} logo={appLogo} className="size-14 rounded-xl text-xl" />
      <span className="relative flex-1 border-t-2 border-dashed border-input">
        <span className="absolute inset-x-0 -top-0.5 h-0.5 origin-left scale-x-0 bg-primary transition-transform duration-500 group-has-data-allowed:scale-x-100" />
      </span>
      <span className="grid size-14 place-items-center rounded-xl bg-primary text-xl font-semibold text-primary-foreground">
        {userName[0]!.toUpperCase()}
      </span>
    </div>
  );
}

function Access({ label, items, muted }: { label: string; items: string[]; muted?: boolean }) {
  if (items.length === 0) return null;
  return (
    <div className="grid grid-cols-[6rem_1fr] gap-x-4 gap-y-1 py-3">
      <dt className="text-muted-foreground">{label}</dt>
      {items.map((item) => (
        <dd key={item} className={muted ? "col-start-2" : "col-start-2 font-medium text-app"}>
          {item}
        </dd>
      ))}
    </div>
  );
}
