"use client";

import Link from "next/link";
import {
  Calendar,
  Users,
  BookOpen,
  Cake,
  Award,
  ArrowRight,
  Clock,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { LatestAnnouncementsWidget } from "@/features/announcements/components/latest-announcements-widget";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface BalanceItem {
  id: string;
  policyName: string | null;
  policyType: string | null;
  policyColorHex: string | null;
  used: number;
  pending: number;
  remaining: number;
  total: number;
}

interface UpcomingTimeOff {
  id: string;
  startDate: string;
  endDate: string;
  totalDays: string;
  status: string;
  policyName: string | null;
  policyColorHex: string | null;
  policyType: string | null;
}

interface CelebrationPerson {
  id: string;
  firstName: string;
  lastName: string;
  preferredName: string | null;
  profilePhotoUrl: string | null;
  departmentName: string | null;
  jobTitle: string | null;
  day: number;
  displayDate: string;
}

interface BirthdayPerson extends CelebrationPerson {}

interface AnniversaryPerson extends CelebrationPerson {
  years: number;
}

interface Announcement {
  id: string;
  title: string;
  content: string;
  priority: string;
  isPinned: boolean;
  publishAt: Date | string;
  requiresAcknowledgment: boolean;
  isAcknowledged: boolean;
}

interface PortalDashboardProps {
  employeeName: string;
  balances: BalanceItem[];
  upcomingTimeOff: UpcomingTimeOff[];
  announcements: Announcement[];
  birthdays: BirthdayPerson[];
  anniversaries: AnniversaryPerson[];
}

// ---------------------------------------------------------------------------
// Helper
// ---------------------------------------------------------------------------

function formatDateRange(start: string, end: string): string {
  const s = new Date(start + "T00:00:00");
  const e = new Date(end + "T00:00:00");
  const opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" };
  if (start === end) {
    return s.toLocaleDateString("en-US", opts);
  }
  return `${s.toLocaleDateString("en-US", opts)} – ${e.toLocaleDateString("en-US", opts)}`;
}

function displayName(person: { firstName: string; preferredName: string | null; lastName: string }) {
  return `${person.preferredName ?? person.firstName} ${person.lastName}`;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function PortalDashboard({
  employeeName,
  balances,
  upcomingTimeOff,
  announcements,
  birthdays,
  anniversaries,
}: PortalDashboardProps) {
  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Welcome back, {employeeName}
        </h1>
        <p className="text-muted-foreground">
          Here&apos;s what&apos;s happening at a glance.
        </p>
      </div>

      {/* Time-Off Balance Cards */}
      {balances.length > 0 && (
        <div>
          <h2 className="text-sm font-medium text-muted-foreground mb-3">
            Time Off Balances
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {balances.map((b) => {
              const pct = b.total > 0 ? (b.remaining / b.total) * 100 : 0;
              return (
                <Card key={b.id}>
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-medium">
                        {b.policyName ?? "Leave"}
                      </p>
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{
                          backgroundColor: b.policyColorHex ?? "#3B82F6",
                        }}
                      />
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="text-2xl font-bold">{b.remaining}</span>
                      <span className="text-sm text-muted-foreground">
                        / {b.total} days remaining
                      </span>
                    </div>
                    <Progress
                      value={pct}
                      className="mt-3 h-2"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground mt-1.5">
                      <span>{b.used} used</span>
                      {b.pending > 0 && <span>{b.pending} pending</span>}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Upcoming Time Off */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Upcoming Time Off
            </CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/portal/time-off">
                View all
                <ArrowRight className="h-3 w-3 ml-1" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {upcomingTimeOff.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No upcoming time off scheduled.
              </p>
            ) : (
              <div className="space-y-3">
                {upcomingTimeOff.map((req) => (
                  <div
                    key={req.id}
                    className="flex items-center justify-between rounded-md border p-3"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="h-3 w-3 rounded-full shrink-0"
                        style={{
                          backgroundColor: req.policyColorHex ?? "#3B82F6",
                        }}
                      />
                      <div>
                        <p className="text-sm font-medium">
                          {req.policyName ?? "Leave"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatDateRange(req.startDate, req.endDate)}
                        </p>
                      </div>
                    </div>
                    <Badge variant="secondary" className="text-xs">
                      {req.totalDays}d
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Announcements */}
        <LatestAnnouncementsWidget announcements={announcements} />

        {/* Birthdays This Month */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Cake className="h-4 w-4" />
              Birthdays This Month
            </CardTitle>
          </CardHeader>
          <CardContent>
            {birthdays.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No birthdays this month.
              </p>
            ) : (
              <div className="space-y-2">
                {birthdays.map((person) => (
                  <div
                    key={person.id}
                    className="flex items-center justify-between py-1"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">
                        {displayName(person)}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {person.jobTitle ?? person.departmentName ?? ""}
                      </p>
                    </div>
                    <span className="text-xs text-muted-foreground shrink-0 ml-2">
                      {person.displayDate}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Anniversaries This Month */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Award className="h-4 w-4" />
              Work Anniversaries This Month
            </CardTitle>
          </CardHeader>
          <CardContent>
            {anniversaries.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No work anniversaries this month.
              </p>
            ) : (
              <div className="space-y-2">
                {anniversaries.map((person) => (
                  <div
                    key={person.id}
                    className="flex items-center justify-between py-1"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">
                        {displayName(person)}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {person.jobTitle ?? person.departmentName ?? ""}
                      </p>
                    </div>
                    <Badge variant="outline" className="text-xs shrink-0 ml-2">
                      {person.years} {person.years === 1 ? "year" : "years"}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-sm font-medium text-muted-foreground mb-3">
          Quick Actions
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Button variant="outline" className="h-auto py-4 flex-col gap-2" asChild>
            <Link href="/portal/time-off/request">
              <Calendar className="h-5 w-5" />
              <span>Request Time Off</span>
            </Link>
          </Button>
          <Button variant="outline" className="h-auto py-4 flex-col gap-2" asChild>
            <Link href="/portal/directory">
              <Users className="h-5 w-5" />
              <span>View Directory</span>
            </Link>
          </Button>
          <Button variant="outline" className="h-auto py-4 flex-col gap-2" asChild>
            <Link href="/portal/resources">
              <BookOpen className="h-5 w-5" />
              <span>View Resources</span>
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
