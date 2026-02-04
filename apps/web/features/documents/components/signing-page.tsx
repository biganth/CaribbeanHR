"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { FileText, CheckCircle2, XCircle } from "lucide-react";
import { SignatureCapture } from "./signature-capture";
import { signDocument, declineSignature } from "../actions/signatures";

interface SigningPageProps {
  request: {
    id: string;
    title: string;
    message: string | null;
    status: string;
    documentId: string;
    documentTitle: string | null;
    documentFileName: string | null;
  };
  /** Signed URL to view the document */
  documentUrl: string | null;
  /** Whether the current user is a pending recipient */
  canSign: boolean;
  /** Current recipient's status if they're a recipient */
  recipientStatus: string | null;
}

export function SigningPage({
  request,
  documentUrl,
  canSign,
  recipientStatus,
}: SigningPageProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [declineReason, setDeclineReason] = useState("");

  const handleSign = (data: {
    signatureData: string;
    signatureType: "drawn" | "typed";
  }) => {
    startTransition(async () => {
      setError(null);
      const result = await signDocument({
        requestId: request.id,
        signatureData: data.signatureData,
        signatureType: data.signatureType,
      });

      if (!result.success) {
        setError(result.error ?? "Failed to submit signature");
        return;
      }

      setSuccess(true);
    });
  };

  const handleDecline = () => {
    if (!declineReason.trim()) {
      setError("Please provide a reason for declining");
      return;
    }

    startTransition(async () => {
      setError(null);
      const result = await declineSignature({
        requestId: request.id,
        reason: declineReason.trim(),
      });

      if (!result.success) {
        setError(result.error ?? "Failed to decline");
        return;
      }

      router.push("/documents/signatures");
    });
  };

  if (success) {
    return (
      <div className="mx-auto max-w-lg py-12 text-center space-y-4">
        <CheckCircle2 className="mx-auto h-16 w-16 text-green-500" />
        <h2 className="text-2xl font-bold">Signature Submitted</h2>
        <p className="text-muted-foreground">
          Your signature for &ldquo;{request.title}&rdquo; has been recorded.
        </p>
        <Button asChild>
          <Link href="/documents/signatures">Back to Signatures</Link>
        </Button>
      </div>
    );
  }

  const alreadyActioned =
    recipientStatus === "signed" || recipientStatus === "declined";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Request info */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>{request.title}</CardTitle>
            <Badge variant="secondary">{request.status}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {request.message && (
            <p className="text-sm text-muted-foreground">{request.message}</p>
          )}
          <div className="flex items-center gap-2 text-sm">
            <FileText className="h-4 w-4 text-muted-foreground" />
            <span>{request.documentTitle ?? request.documentFileName}</span>
          </div>
        </CardContent>
      </Card>

      {/* Document preview */}
      {documentUrl && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Document Preview</CardTitle>
          </CardHeader>
          <CardContent>
            <iframe
              src={documentUrl}
              className="h-[500px] w-full rounded-md border"
              title="Document preview"
            />
          </CardContent>
        </Card>
      )}

      {/* Signing area */}
      {alreadyActioned ? (
        <Card>
          <CardContent className="py-8 text-center">
            {recipientStatus === "signed" ? (
              <>
                <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-green-500" />
                <p className="text-lg font-medium">
                  You have already signed this document
                </p>
              </>
            ) : (
              <>
                <XCircle className="mx-auto mb-3 h-10 w-10 text-red-500" />
                <p className="text-lg font-medium">
                  You have declined this signature request
                </p>
              </>
            )}
          </CardContent>
        </Card>
      ) : request.status !== "pending" ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            This signature request is no longer active (status:{" "}
            {request.status}).
          </CardContent>
        </Card>
      ) : !canSign ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            It is not your turn to sign, or you are not a recipient of this
            request.
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Your Signature</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              By signing below, you acknowledge that you have reviewed the
              document above. This is an internal acknowledgment signature.
            </p>

            <SignatureCapture onCapture={handleSign} disabled={isPending} />

            {error && (
              <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
                {error}
              </div>
            )}

            <div className="border-t pt-4">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="ghost" size="sm" className="text-destructive">
                    <XCircle className="mr-2 h-4 w-4" />
                    Decline to Sign
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Decline to Sign?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Please provide a reason for declining. The request creator
                      will be notified.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <div className="py-2">
                    <Label htmlFor="decline-reason">Reason</Label>
                    <Textarea
                      id="decline-reason"
                      value={declineReason}
                      onChange={(e) => setDeclineReason(e.target.value)}
                      placeholder="Why are you declining?"
                      maxLength={1000}
                      rows={3}
                      className="mt-1"
                    />
                  </div>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleDecline}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      Decline
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
