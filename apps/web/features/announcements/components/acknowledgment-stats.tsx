"use client";

import { ArrowLeft, CheckCircle, Clock } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface AcknowledgmentEntry {
  employeeId: string;
  acknowledgedAt: Date | string;
  firstName: string;
  lastName: string;
  employeeNumber: string | null;
}

interface AcknowledgmentStatsProps {
  announcement: {
    id: string;
    title: string;
    status: string;
    requiresAcknowledgment: boolean;
  };
  stats: {
    totalTargeted: number;
    acknowledged: number;
    rate: number;
    acknowledgments: AcknowledgmentEntry[];
  };
}

function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function AcknowledgmentStats({
  announcement,
  stats,
}: AcknowledgmentStatsProps) {
  const router = useRouter();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push("/announcements")}
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back
        </Button>
      </div>

      <div>
        <h2 className="text-lg font-semibold">{announcement.title}</h2>
        <p className="text-sm text-muted-foreground">
          Acknowledgment Tracking
        </p>
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Targeted
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{stats.totalTargeted}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Acknowledged
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-green-600">
              {stats.acknowledged}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Acknowledgment Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{stats.rate}%</p>
            <Progress value={stats.rate} className="mt-2" />
          </CardContent>
        </Card>
      </div>

      {/* Acknowledgment list */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Acknowledgments ({stats.acknowledgments.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {stats.acknowledgments.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">
              <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No acknowledgments yet.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Employee #</TableHead>
                  <TableHead>Acknowledged At</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats.acknowledgments.map((ack) => (
                  <TableRow key={ack.employeeId}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        {ack.firstName} {ack.lastName}
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {ack.employeeNumber ?? "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(ack.acknowledgedAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
