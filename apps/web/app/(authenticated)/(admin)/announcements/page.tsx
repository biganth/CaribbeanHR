import { listAnnouncements } from "@/features/announcements/actions/announcements";
import { AnnouncementsAdmin } from "@/features/announcements/components/announcements-admin";

export default async function AdminAnnouncementsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const status =
    typeof params.status === "string" ? params.status : undefined;
  const search =
    typeof params.search === "string" ? params.search : undefined;
  const page =
    typeof params.page === "string" ? parseInt(params.page, 10) : 1;
  const limit = 20;
  const offset = (page - 1) * limit;

  const result = await listAnnouncements({
    limit,
    offset,
    status: status as "draft" | "published" | "archived" | undefined,
    search: search || null,
  });

  const data =
    result.success && result.data ? result.data.data : [];
  const total =
    result.success && result.data ? result.data.total : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Announcements</h1>
        <p className="text-muted-foreground">
          Manage company announcements, targeting, and acknowledgments
        </p>
      </div>
      <AnnouncementsAdmin
        announcements={data}
        total={total}
        currentPage={page}
        limit={limit}
        currentStatus={status || ""}
        currentSearch={search || ""}
      />
    </div>
  );
}
