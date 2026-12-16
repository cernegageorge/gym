import Link from "next/link";
import { headers } from "next/headers";

import { getPhotoSettings, listPhotos } from "@/server/progress-photos/progress-photo.service";
import { listMeasurements } from "@/server/body-measurements/body-measurement.service";
import { toMeasurementRows } from "@/server/body-measurements/body-measurement.fields";
import { ProgressPhotos } from "@/features/body-progress/ui/progress-photos";
import { BodyProgress } from "@/features/body-progress/ui/body-progress";
import { auth } from "@/features/auth/lib/better-auth";

export const metadata = { title: "Evoluția mea", robots: { index: false } };

export default async function ProgressPage() {
  const session = await auth.api.getSession({ headers: await headers() });

  return (
    <div className="space-y-4 px-2 py-4 sm:px-6">
      <h1 className="text-2xl font-bold">Evoluția mea</h1>
      {session?.user ? (
        <>
          <BodyProgress rows={toMeasurementRows(await listMeasurements(session.user.id))} />
          <ProgressPhotos photos={await listPhotos(session.user.id)} {...await getPhotoSettings(session.user.id)} />
        </>
      ) : (
        <p>
          <Link className="link link-primary" href="/cont/autentificare">
            Conectează-te
          </Link>{" "}
          ca să îți notezi greutatea, măsurătorile și pozele de progres.
        </p>
      )}
    </div>
  );
}
