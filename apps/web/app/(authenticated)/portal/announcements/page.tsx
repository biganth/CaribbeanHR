import { listPortalAnnouncements } from "@/features/announcements/actions/announcements";
import { AnnouncementsFeed } from "@/features/announcements/components/announcements-feed";

export default async function PortalAnnouncementsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const filter =
    typeof params.filter === "string" ? params.filter : undefined;
  const page =
    typeof params.page === "string" ? parseInt(params.page, 10) : 1;
  const limit = 20;
  const offset = (page - 1) * limit;

  const result = await listPortalAnnouncements({
    limit,
    offset,
    unreadOnly: filter === "unread",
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
          Stay up to date with company announcements
        </p>
      </div>
      <AnnouncementsFeed
        announcements={data}
        total={total}
        currentPage={page}
        limit={limit}
        currentFilter={filter || "all"}
      />
    </div>
  );
}
