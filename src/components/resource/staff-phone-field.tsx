"use client";

import { useEffect, useState } from "react";
import { CircleCheck, Send } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import type { Field } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { FieldShell, Input } from "@/components/ui/controls";

interface Verification {
  verification_id: string;
  phone: string;
  verified: boolean;
  resend_available_in: number;
  attempts_left: number;
}

const MESSAGES: Record<string, string> = {
  STAFF_CODE_INVALID: "Kod səhvdir.",
  STAFF_CODE_EXPIRED: "Kodun vaxtı keçib — yenisini göndərin.",
  STAFF_CODE_LOCKED: "Çox səhv cəhd oldu — yeni kod göndərin.",
  STAFF_CODE_NOT_SENT: "SMS getmədi — nömrəni yoxlayıb yenidən cəhd edin.",
  STAFF_CODE_COOLDOWN: "Yeni kod üçün bir az gözləyin.",
  STAFF_CODE_RESEND_LIMIT: "Bu nömrəyə çox kod göndərilib — sonra yenidən cəhd edin.",
  STAFF_PHONE_REQUIRED: "Telefon nömrəsini yazın.",
  ADMIN_VENUE_HAS_NO_OWNER: "Bu məkanın sahibi yoxdur — əvvəlcə sahib təyin edin.",
};

function messageOf(e: unknown): string {
  if (e instanceof ApiError) {
    const base = MESSAGES[e.code] ?? e.message;
    const left = e.details?.attempts_left;
    return typeof left === "number" && e.code === "STAFF_CODE_INVALID" ? `${base} Qalan cəhd: ${left}.` : base;
  }
  return "Alınmadı.";
}

/**
 * The phone of a new staff member, proved the way the business app proves
 * it: a code goes to the number, the employee reads it out, the admin types
 * it. The receipt lands in `phone_verification_id`; changing the number or
 * the venue throws it away.
 */
export function StaffPhoneField({
  field,
  venueId,
  phone,
  verificationId,
  error,
  onPhone,
  onVerified,
}: {
  field: Field;
  venueId: unknown;
  phone: unknown;
  verificationId: unknown;
  error?: string;
  onPhone: (value: string) => void;
  onVerified: (id: string | null) => void;
}) {
  const [pending, setPending] = useState<Verification | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<"send" | "confirm" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  // A proof is for one venue and one number.
  useEffect(() => {
    setPending(null);
    setCode("");
    onVerified(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [venueId]);

  const verified = Boolean(verificationId);
  const number = typeof phone === "string" ? phone : "";

  const send = async () => {
    setProblem(null);
    if (!venueId) return setProblem("Əvvəlcə məkanı seçin.");
    if (number.replace(/\D/g, "").length < 9) return setProblem("Nömrəni tam yazın.");
    setBusy("send");
    try {
      const res = await api.send<Verification>("POST", "staff-phone/start", { venue_id: venueId, phone: number });
      setPending(res.data);
      setCode("");
      setCooldown(res.data.resend_available_in || 60);
    } catch (e) {
      setProblem(messageOf(e));
    } finally {
      setBusy(null);
    }
  };

  const confirm = async () => {
    if (!pending) return;
    setProblem(null);
    setBusy("confirm");
    try {
      const res = await api.send<Verification>("POST", "staff-phone/confirm", { venue_id: venueId, verification_id: pending.verification_id, code });
      if (res.data.verified) onVerified(res.data.verification_id);
    } catch (e) {
      setProblem(messageOf(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <FieldShell label={field.label} required={field.required} help={verified ? undefined : "İşçinin nömrəsinə SMS kodu gedəcək."} error={problem ?? error} htmlFor="f-phone">
      <div className="flex gap-2">
        <Input
          id="f-phone"
          value={number}
          placeholder="050 123 45 67"
          inputMode="tel"
          invalid={!!(problem ?? error)}
          disabled={verified}
          onChange={(e) => {
            onPhone(e.target.value);
            if (pending || verified) {
              setPending(null);
              onVerified(null);
            }
          }}
        />
        {verified ? (
          <span className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-lime-100 px-3 text-[13px] font-semibold text-lime-600">
            <CircleCheck className="size-4" /> Təsdiqləndi
          </span>
        ) : (
          <Button type="button" variant="dark" onClick={send} loading={busy === "send"} disabled={cooldown > 0} className="shrink-0">
            <Send className="size-4" /> {pending ? (cooldown > 0 ? `${cooldown} san` : "Yenidən") : "Kod göndər"}
          </Button>
        )}
      </div>
      {pending && !verified ? (
        <div className="mt-2 flex gap-2 rounded-2xl bg-mint-50 p-2.5 ring-1 ring-mint-100">
          <Input
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 8))}
            placeholder={`${pending.phone} nömrəsinə gələn kod`}
            inputMode="numeric"
            autoFocus
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                if (code.length >= 4) confirm();
              }
            }}
          />
          <Button type="button" onClick={confirm} loading={busy === "confirm"} disabled={code.length < 4} className="shrink-0">
            Təsdiqlə
          </Button>
        </div>
      ) : null}
    </FieldShell>
  );
}
