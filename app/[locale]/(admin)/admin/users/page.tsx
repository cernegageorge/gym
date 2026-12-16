import Link from "next/link";
import { UserRole } from "@prisma/client";

import { listUsers, type AdminUserSort } from "@/server/admin/admin-users.repository";
import { EmptyState, PageHeader, Pagination, pageFrom } from "@/features/admin/shared/ui/admin-ui";
import { formatDate, formatRelative } from "@/features/admin/shared/lib/format";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;
const SORTS: Record<AdminUserSort, string> = {
  newest: "Cele mai noi conturi",
  oldest: "Cele mai vechi conturi",
  name: "Nume (A–Z)",
  workouts: "Cele mai multe antrenamente",
};

interface AdminUsersPageProps {
  searchParams: Promise<{ q?: string; role?: string; sort?: string; page?: string }>;
}

export default async function AdminUsersPage({ searchParams }: AdminUsersPageProps) {
  const params = await searchParams;
  const sort = (params.sort && params.sort in SORTS ? params.sort : "newest") as AdminUserSort;
  const role = params.role === UserRole.admin || params.role === UserRole.user ? params.role : undefined;
  const page = pageFrom(params.page);

  const { total, users } = await listUsers({ search: params.q, role, sort, page, pageSize: PAGE_SIZE });

  const filters = { q: params.q, role, sort: sort === "newest" ? undefined : sort };
  const exportQuery = new URLSearchParams(Object.entries({ q: params.q, role }).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <div className="space-y-6">
      <PageHeader
        actions={
          <a className="btn btn-sm" href={`/api/admin/users/export${exportQuery ? `?${exportQuery}` : ""}`}>
            Exportă CSV
          </a>
        }
        description="Toate conturile, cu antrenamentele și programele lor. Apasă pe un utilizator ca să-i vezi istoricul."
        title="Utilizatori"
      />

      <form className="flex flex-wrap items-end gap-2" method="get">
        <label className="form-control min-w-[220px] flex-1">
          <span className="label-text mb-1 text-xs">Caută după nume sau email</span>
          <input className="input input-sm input-bordered" defaultValue={params.q} name="q" placeholder="ex. maria@" />
        </label>
        <label className="form-control">
          <span className="label-text mb-1 text-xs">Rol</span>
          <select className="select select-sm select-bordered" defaultValue={role ?? ""} name="role">
            <option value="">Toți</option>
            <option value={UserRole.user}>Utilizatori</option>
            <option value={UserRole.admin}>Administratori</option>
          </select>
        </label>
        <label className="form-control">
          <span className="label-text mb-1 text-xs">Ordine</span>
          <select className="select select-sm select-bordered" defaultValue={sort} name="sort">
            {Object.entries(SORTS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button className="btn btn-sm btn-primary" type="submit">
          Filtrează
        </button>
        {(params.q || role || params.sort) && (
          <Link className="btn btn-sm btn-ghost" href="/admin/users">
            Șterge filtrele
          </Link>
        )}
      </form>

      {users.length === 0 ? (
        <EmptyState>Niciun utilizator nu se potrivește.</EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700">
          <table className="table table-sm">
            <thead>
              <tr>
                <th>Utilizator</th>
                <th>Cont creat</th>
                <th className="text-right">Antrenamente</th>
                <th>Ultimul antrenament</th>
                <th className="text-right">Programe</th>
                <th>Stare</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr className="hover" key={user.id}>
                  <td>
                    <Link className="block hover:underline" href={`/admin/users/${user.id}`}>
                      <div className="font-medium">{user.name || "(fără nume)"}</div>
                      <div className="text-xs text-gray-500">{user.email}</div>
                    </Link>
                  </td>
                  <td className="whitespace-nowrap">{formatDate(user.createdAt)}</td>
                  <td className="text-right font-semibold">{user._count.WorkoutSession}</td>
                  <td className="whitespace-nowrap">{formatRelative(user.lastWorkoutAt)}</td>
                  <td className="text-right">{user._count.programEnrollments}</td>
                  <td>
                    <div className="flex flex-wrap gap-1">
                      {user.role === UserRole.admin && <span className="badge badge-sm badge-primary">admin</span>}
                      {user.banned && <span className="badge badge-sm badge-error">blocat</span>}
                      {!user.emailVerified && <span className="badge badge-sm badge-ghost">email neconfirmat</span>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination basePath="/admin/users" page={page} pageSize={PAGE_SIZE} params={filters} total={total} />
    </div>
  );
}
