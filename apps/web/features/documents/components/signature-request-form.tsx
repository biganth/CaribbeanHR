"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, Send, Save, GripVertical } from "lucide-react";
import { createSignatureRequest, sendSignatureRequest } from "../actions/signatures";

interface DocumentOption {
  id: string;
  title: string;
}

interface EmployeeOption {
  id: string;
  firstName: string;
  lastName: string;
  employeeNumber: string | null;
}

interface Recipient {
  employeeId: string;
  employeeName: string;
  signOrder: number;
}

interface SignatureRequestFormProps {
  documents: DocumentOption[];
  employees: EmployeeOption[];
  preselectedDocumentId?: string;
}

export function SignatureRequestForm({
  documents,
  employees,
  preselectedDocumentId,
}: SignatureRequestFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [documentId, setDocumentId] = useState(preselectedDocumentId ?? "");
  const [expiresAt, setExpiresAt] = useState("");
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [error, setError] = useState<string | null>(null);

  const addRecipient = () => {
    if (!selectedEmployeeId) return;

    // Check for duplicates
    if (recipients.some((r) => r.employeeId === selectedEmployeeId)) {
      setError("This employee is already a recipient");
      return;
    }

    const employee = employees.find((e) => e.id === selectedEmployeeId);
    if (!employee) return;

    setRecipients((prev) => [
      ...prev,
      {
        employeeId: employee.id,
        employeeName: `${employee.firstName} ${employee.lastName}`,
        signOrder: prev.length, // Sequential by default
      },
    ]);
    setSelectedEmployeeId("");
    setError(null);
  };

  const removeRecipient = (employeeId: string) => {
    setRecipients((prev) => {
      const filtered = prev.filter((r) => r.employeeId !== employeeId);
      // Re-index sign orders
      return filtered.map((r, i) => ({ ...r, signOrder: i }));
    });
  };

  const handleSubmit = (sendImmediately: boolean) => {
    setError(null);

    if (!title.trim()) {
      setError("Title is required");
      return;
    }
    if (!documentId) {
      setError("Please select a document");
      return;
    }
    if (recipients.length === 0) {
      setError("At least one recipient is required");
      return;
    }

    startTransition(async () => {
      const result = await createSignatureRequest({
        documentId,
        title: title.trim(),
        message: message.trim() || null,
        recipients: recipients.map((r) => ({
          employeeId: r.employeeId,
          signOrder: r.signOrder,
        })),
        expiresAt: expiresAt || null,
      });

      if (!result.success) {
        setError(result.error ?? "Failed to create signature request");
        return;
      }

      const requestId = result.data?.id;

      if (sendImmediately && requestId) {
        const sendResult = await sendSignatureRequest({
          requestId,
        });

        if (!sendResult.success) {
          setError(
            sendResult.error ??
              "Request created but failed to send. You can send it from the detail page.",
          );
          router.push(`/documents/signatures/${requestId}`);
          return;
        }
      }

      router.push("/documents/signatures");
    });
  };

  // Filter out employees already added as recipients
  const availableEmployees = employees.filter(
    (e) => !recipients.some((r) => r.employeeId === e.id),
  );

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Request Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="title">Title *</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Employee Handbook Acknowledgment"
              maxLength={255}
              disabled={isPending}
            />
          </div>

          <div>
            <Label htmlFor="document">Document *</Label>
            <Select
              value={documentId}
              onValueChange={setDocumentId}
              disabled={isPending}
            >
              <SelectTrigger id="document">
                <SelectValue placeholder="Select a document" />
              </SelectTrigger>
              <SelectContent>
                {documents.map((doc) => (
                  <SelectItem key={doc.id} value={doc.id}>
                    {doc.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="message">Message to recipients</Label>
            <Textarea
              id="message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Optional message explaining what needs to be signed..."
              maxLength={2000}
              disabled={isPending}
              rows={3}
            />
          </div>

          <div>
            <Label htmlFor="expiresAt">Expiration date (optional)</Label>
            <Input
              id="expiresAt"
              type="datetime-local"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value ? new Date(e.target.value).toISOString() : "")}
              disabled={isPending}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recipients</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Select
              value={selectedEmployeeId}
              onValueChange={setSelectedEmployeeId}
              disabled={isPending}
            >
              <SelectTrigger className="flex-1">
                <SelectValue placeholder="Select an employee to add" />
              </SelectTrigger>
              <SelectContent>
                {availableEmployees.map((emp) => (
                  <SelectItem key={emp.id} value={emp.id}>
                    {emp.firstName} {emp.lastName}
                    {emp.employeeNumber
                      ? ` (${emp.employeeNumber})`
                      : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              variant="outline"
              onClick={addRecipient}
              disabled={!selectedEmployeeId || isPending}
            >
              <Plus className="mr-1 h-4 w-4" />
              Add
            </Button>
          </div>

          {recipients.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">
              No recipients added yet. Add employees who need to sign this
              document.
            </p>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">
                Recipients will sign in the order listed below (sequential
                signing).
              </p>
              {recipients.map((recipient, idx) => (
                <div
                  key={recipient.employeeId}
                  className="flex items-center gap-3 rounded-md border px-3 py-2"
                >
                  <GripVertical className="h-4 w-4 text-muted-foreground" />
                  <Badge variant="outline" className="tabular-nums">
                    {idx + 1}
                  </Badge>
                  <span className="flex-1 text-sm">
                    {recipient.employeeName}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeRecipient(recipient.employeeId)}
                    disabled={isPending}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {error && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="flex items-center justify-end gap-3">
        <Button
          variant="outline"
          onClick={() => router.push("/documents/signatures")}
          disabled={isPending}
        >
          Cancel
        </Button>
        <Button
          variant="secondary"
          onClick={() => handleSubmit(false)}
          disabled={isPending}
        >
          <Save className="mr-2 h-4 w-4" />
          Save as Draft
        </Button>
        <Button onClick={() => handleSubmit(true)} disabled={isPending}>
          <Send className="mr-2 h-4 w-4" />
          Create & Send
        </Button>
      </div>
    </div>
  );
}
