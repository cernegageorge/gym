import { CheckCircle2, XCircle } from "lucide-react";


import packageJson from "../../../../../package.json";

import type { ReactNode } from "react";

import { SiteConfig } from "@/shared/config/site-config";
import { PageHeader, Panel } from "@/features/admin/shared/ui/admin-ui";
import { env } from "@/env";

export const dynamic = "force-dynamic";

function Flag({ on, onText = "pornit", offText = "oprit" }: { on: boolean; onText?: string; offText?: string }) {
  return on ? (
    <span className="inline-flex items-center gap-1 text-emerald-600">
      <CheckCircle2 className="h-4 w-4" /> {onText}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-gray-500">
      <XCircle className="h-4 w-4" /> {offText}
    </span>
  );
}

function Rows({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[minmax(0,14rem)_1fr] gap-x-4 gap-y-2 text-sm">
      {rows.map(([label, value]) => (
        <div className="contents" key={label}>
          <dt className="text-gray-500">{label}</dt>
          <dd className="break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Read-only: the switches live in brand/brand.config.ts and the keys in the Vercel environment variables. */
export default function AdminSettings() {
  const configured = (value: string | undefined) => <Flag offText="neconfigurat" on={Boolean(value)} onText="configurat" />;
  const smtp = Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);

  return (
    <div className="space-y-6">
      <PageHeader
        description="Ce e pornit pe site și ce integrări sunt configurate. Pagina doar arată valorile; nicio cheie secretă nu e afișată."
        title="Setări"
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Site">
          <Rows
            rows={[
              ["Nume", SiteConfig.title],
              ["Adresă", SiteConfig.prodUrl],
              ["Email de contact", SiteConfig.email.contact],
              ["Expeditor emailuri", SiteConfig.email.from],
              ["Versiune", packageJson.version],
              ["Mediu", env.NODE_ENV === "production" ? "producție" : env.NODE_ENV],
            ]}
          />
        </Panel>

        <Panel title="Funcții">
          <Rows
            rows={[
              ["Abonamente Premium", <Flag key="premium" offText="oprit: toți utilizatorii conectați au acces complet" on={SiteConfig.features.premium} />],
              ["Reclame", <Flag key="ads" on={SiteConfig.features.ads} />],
              ["Aplicația mobilă", <Flag key="app" offText="oprit: pagina de descărcare nu există" on={SiteConfig.features.mobileApp} />],
              ["Conectare cu email și parolă", <Flag key="password" on={SiteConfig.auth.password} />],
              ["Conectare cu Google", configured(env.GOOGLE_CLIENT_ID)],
            ]}
          />
        </Panel>

        <Panel title="Integrări">
          <Rows
            rows={[
              ["Trimitere emailuri (SMTP)", <Flag key="smtp" offText="neconfigurat" on={smtp} onText="configurat" />],
              ["Statistici vizite (OpenPanel)", configured(env.NEXT_PUBLIC_OPENPANEL_CLIENT_ID)],
              ["Plăți Stripe", configured(env.STRIPE_SECRET_KEY)],
              ["Plăți în aplicație (RevenueCat)", configured(env.REVENUECAT_SECRET_KEY)],
            ]}
          />
        </Panel>

        <Panel title="Cum se schimbă">
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-gray-700 dark:text-gray-300">
            <li>
              Funcțiile (Premium, reclame, aplicație, conectare cu parolă) se schimbă în <code>brand/brand.config.ts</code> și intră în
              vigoare la următorul deploy.
            </li>
            <li>Cheile pentru integrări se pun în variabilele de mediu din proiectul Vercel, apoi se face un deploy nou.</li>
            <li>
              Exercițiile, programele și alimentele vin din fișierele din <code>brand/data</code>, prin scripturile de import.
              Programele se pot crea și din pagina „Programe”.
            </li>
          </ul>
        </Panel>
      </div>
    </div>
  );
}
