"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import SignatureCanvas from "react-signature-canvas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Eraser, Pen, Type } from "lucide-react";

interface SignatureCaptureProps {
  onCapture: (data: { signatureData: string; signatureType: "drawn" | "typed" }) => void;
  disabled?: boolean;
}

export function SignatureCapture({ onCapture, disabled }: SignatureCaptureProps) {
  const canvasRef = useRef<SignatureCanvas | null>(null);
  const typedCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<"drawn" | "typed">("drawn");
  const [typedName, setTypedName] = useState("");
  const [hasDrawn, setHasDrawn] = useState(false);

  // Draw typed name on canvas when name changes
  useEffect(() => {
    if (mode !== "typed" || !typedCanvasRef.current) return;

    const canvas = typedCanvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (typedName.trim()) {
      ctx.fillStyle = "#1a1a2e";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      // Use a script-style font — loaded via CSS @font-face
      const fontSize = Math.min(48, canvas.width / (typedName.length * 0.6));
      ctx.font = `${fontSize}px "Dancing Script", cursive`;
      ctx.fillText(typedName, canvas.width / 2, canvas.height / 2);
    }
  }, [typedName, mode]);

  const handleClear = useCallback(() => {
    if (mode === "drawn" && canvasRef.current) {
      canvasRef.current.clear();
      setHasDrawn(false);
    } else {
      setTypedName("");
    }
  }, [mode]);

  const handleConfirm = useCallback(() => {
    let signatureData: string;

    if (mode === "drawn") {
      if (!canvasRef.current || canvasRef.current.isEmpty()) return;
      signatureData = canvasRef.current.getTrimmedCanvas().toDataURL("image/png");
    } else {
      if (!typedName.trim() || !typedCanvasRef.current) return;
      signatureData = typedCanvasRef.current.toDataURL("image/png");
    }

    onCapture({ signatureData, signatureType: mode });
  }, [mode, typedName, onCapture]);

  const isValid =
    mode === "drawn" ? hasDrawn : typedName.trim().length > 0;

  return (
    <div className="space-y-4">
      {/* Font preload for typed signatures */}
      {/* eslint-disable-next-line @next/next/no-css-tags */}
      <link
        href="https://fonts.googleapis.com/css2?family=Dancing+Script:wght@400;700&display=swap"
        rel="stylesheet"
      />

      <Tabs
        value={mode}
        onValueChange={(v) => setMode(v as "drawn" | "typed")}
      >
        <TabsList className="w-full">
          <TabsTrigger value="drawn" className="flex-1 gap-2" disabled={disabled}>
            <Pen className="h-4 w-4" />
            Draw
          </TabsTrigger>
          <TabsTrigger value="typed" className="flex-1 gap-2" disabled={disabled}>
            <Type className="h-4 w-4" />
            Type
          </TabsTrigger>
        </TabsList>

        <TabsContent value="drawn" className="mt-4">
          <div className="rounded-lg border bg-white">
            <SignatureCanvas
              ref={canvasRef}
              penColor="#1a1a2e"
              canvasProps={{
                width: 560,
                height: 200,
                className: "w-full rounded-lg",
                style: { maxWidth: "100%", height: "auto", aspectRatio: "560/200" },
              }}
              onBegin={() => setHasDrawn(true)}
            />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Draw your signature above using your mouse or touch screen
          </p>
        </TabsContent>

        <TabsContent value="typed" className="mt-4 space-y-3">
          <div>
            <Label htmlFor="typed-name">Type your full name</Label>
            <Input
              id="typed-name"
              value={typedName}
              onChange={(e) => setTypedName(e.target.value)}
              placeholder="Enter your full name"
              maxLength={100}
              disabled={disabled}
              className="mt-1"
            />
          </div>
          <div className="rounded-lg border bg-white p-2">
            <canvas
              ref={typedCanvasRef}
              width={560}
              height={200}
              className="w-full rounded"
              style={{ maxWidth: "100%", height: "auto", aspectRatio: "560/200" }}
            />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Your name will be rendered as a signature
          </p>
        </TabsContent>
      </Tabs>

      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleClear}
          disabled={disabled}
        >
          <Eraser className="mr-2 h-4 w-4" />
          Clear
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={handleConfirm}
          disabled={disabled || !isValid}
        >
          Confirm Signature
        </Button>
      </div>
    </div>
  );
}
