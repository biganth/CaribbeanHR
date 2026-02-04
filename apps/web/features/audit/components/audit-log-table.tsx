"use client";

import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface AuditLogEntry {
  id: string;
  tableName: string;
  recordId: string;
  action: string;
  oldData: unknown;
  newData: unknown;
  changedFields: string[] | null;
  userId: string | null;
  ipAddress: string | null;
  createdAt: Date;
}

interface AuditLogTableProps {
  data: AuditLogEntry[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

const ACTION_VARIANT: Record<string, "default" | "secondary" | "destructive"> = {
  INSERT: "default",
  UPDATE: "secondary",
  DELETE: "destructive",
};

export function AuditLogTable({ data, pagination }: AuditLogTableProps) {
  const [selectedEntry, setSelectedEntry] = useState<AuditLogEntry | null>(null);

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-md border border-dashed p-12 text-center">
        <h3 className="text-lg font-semibold">No audit log entries</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Audit events will appear here as actions are performed.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Timestamp</TableHead>
              <TableHead>Table</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Record ID</TableHead>
              <TableHead>Changed Fields</TableHead>
              <TableHead>Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((entry) => (
              <TableRow key={entry.id}>
                <TableCell className="text-xs whitespace-nowrap">
                  {new Date(entry.createdAt).toLocaleString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </TableCell>
                <TableCell>
                  <code className="text-xs bg-muted px-1 py-0.5 rounded">
                    {entry.tableName}
                  </code>
                </TableCell>
                <TableCell>
                  <Badge variant={ACTION_VARIANT[entry.action] ?? "outline"}>
                    {entry.action}
                  </Badge>
                </TableCell>
                <TableCell className="font-mono text-xs">
                  {entry.recordId.slice(0, 8)}...
                </TableCell>
                <TableCell>
                  {entry.changedFields && entry.changedFields.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {entry.changedFields.slice(0, 3).map((field) => (
                        <Badge key={field} variant="outline" className="text-xs">
                          {field}
                        </Badge>
                      ))}
                      {entry.changedFields.length > 3 && (
                        <Badge variant="outline" className="text-xs">
                          +{entry.changedFields.length - 3}
                        </Badge>
                      )}
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedEntry(entry)}
                  >
                    View
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Pagination info */}
      <div className="flex items-center justify-between px-2 text-sm text-muted-foreground">
        <span>
          Showing {pagination.offset + 1}–
          {Math.min(pagination.offset + pagination.limit, pagination.total)} of{" "}
          {pagination.total} entries
        </span>
      </div>

      {/* Detail dialog */}
      <Dialog open={!!selectedEntry} onOpenChange={() => setSelectedEntry(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Audit Log Detail</DialogTitle>
            <DialogDescription>
              {selectedEntry?.action} on{" "}
              <code className="bg-muted px-1 py-0.5 rounded text-xs">
                {selectedEntry?.tableName}
              </code>
            </DialogDescription>
          </DialogHeader>
          {selectedEntry && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium">Record ID:</span>
                  <p className="font-mono text-xs break-all">{selectedEntry.recordId}</p>
                </div>
                <div>
                  <span className="font-medium">Timestamp:</span>
                  <p className="text-xs">
                    {new Date(selectedEntry.createdAt).toLocaleString()}
                  </p>
                </div>
                {selectedEntry.userId && (
                  <div>
                    <span className="font-medium">User ID:</span>
                    <p className="font-mono text-xs break-all">{selectedEntry.userId}</p>
                  </div>
                )}
                {selectedEntry.ipAddress && (
                  <div>
                    <span className="font-medium">IP Address:</span>
                    <p className="font-mono text-xs">{selectedEntry.ipAddress}</p>
                  </div>
                )}
              </div>

              {selectedEntry.changedFields && selectedEntry.changedFields.length > 0 && (
                <div>
                  <span className="font-medium text-sm">Changed Fields:</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {selectedEntry.changedFields.map((field) => (
                      <Badge key={field} variant="outline">
                        {field}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {selectedEntry.oldData && (
                <div>
                  <span className="font-medium text-sm">Previous Values:</span>
                  <pre className="mt-1 rounded bg-muted p-3 text-xs overflow-x-auto max-h-48">
                    {JSON.stringify(selectedEntry.oldData, null, 2)}
                  </pre>
                </div>
              )}

              {selectedEntry.newData && (
                <div>
                  <span className="font-medium text-sm">New Values:</span>
                  <pre className="mt-1 rounded bg-muted p-3 text-xs overflow-x-auto max-h-48">
                    {JSON.stringify(selectedEntry.newData, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
