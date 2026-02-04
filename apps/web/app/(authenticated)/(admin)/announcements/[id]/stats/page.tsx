import { notFound } from "next/navigation";
import {
  getAnnouncement,
  getAcknowledgmentStats,
} from "@/features/announcements/actions/announcements";
import { AcknowledgmentStats } from "@/features/announcements/components/acknowledgment-stats";

export default async function AnnouncementStatsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [announcementResult, statsResult] = await Promise.all([
    getAnnouncement({ id }),
    getAcknowledgmentStats({ announcementId: id }),
  ]);

  if (!announcementResult.success || !announcementResult.data) {
    notFound();
  }

  if (!statsResult.success || !statsResult.data) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Acknowledgment Tracking
        </h1>
        <p className="text-muted-foreground">
          Track who has acknowledged this announcement
        </p>
      </div>
      <AcknowledgmentStats
        announcement={{
          id: announcementResult.data.id,
          title: announcementResult.data.title,
          status: announcementResult.data.status,
          requiresAcknowledgment:
            announcementResult.data.requiresAcknowledgment,
        }}
        stats={statsResult.data}
      />
    </div>
  );
}
