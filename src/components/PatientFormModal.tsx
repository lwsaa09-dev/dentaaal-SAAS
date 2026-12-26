"use client";

import { useEffect, useRef, useState } from "react";
import { apiSend } from "@/lib/client";
import { useLang } from "@/lib/lang-context";
import type { PatientSummary } from "@/lib/types";
import { onlyDigits } from "@/lib/utils";
import { Avatar, Btn, Field, Input, Modal, Spinner, Textarea } from "@/components/ui";

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("read error"));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("image error"));
    image.src = src;
  });
}

/** Compress client-side to max 512×512 JPEG (~0.82) before storing the base64 URL. */
async function compressImage(file: File): Promise<string> {
  const source = await readFileAsDataUrl(file);
  const image = await loadImage(source);
  const max = 512;
  const scale = Math.min(1, max / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return source;
  context.drawImage(image, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", 0.82);
}

export default function PatientFormModal({
  open,
  patient,
  onClose,
  onSaved,
}: {
  open: boolean;
  patient?: PatientSummary | null;
  onClose: () => void;
  onSaved: (patient: PatientSummary) => void;
}) {
  const { t } = useLang();
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [age, setAge] = useState("");
  const [blood, setBlood] = useState("");
  const [medical, setMedical] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFullName(patient?.full_name ?? "");
    setPhone(patient?.phone ?? "");
    setAge(patient?.age !== null && patient?.age !== undefined ? String(patient.age) : "");
    setBlood(patient?.blood_group ?? "");
    setMedical(patient?.medical_notes ?? "");
    setPhoto(patient?.photo ?? null);
    setError(null);
    setBusy(false);
  }, [open, patient]);

  const pickPhoto = async (file: File | null | undefined) => {
    if (!file) return;
    try {
      const compressed = await compressImage(file);
      setPhoto(compressed);
    } catch {
      setError(t("common.error"));
    }
  };

  const submit = async () => {
    setError(null);
    if (fullName.trim().length < 2) {
      setError(t("pf.nameError"));
      return;
    }
    if (onlyDigits(phone).length < 9) {
      setError(t("pf.phoneError"));
      return;
    }
    setBusy(true);
    try {
      const payload = {
        full_name: fullName.trim(),
        phone: phone.trim(),
        age: age.trim() === "" ? null : Number(age),
        blood_group: blood.trim() || null,
        medical_notes: medical.trim() || null,
        photo,
      };
      const result = patient
        ? await apiSend<{ patient: PatientSummary }>(`/api/patients/${patient.id}`, "PATCH", payload)
        : await apiSend<{ patient: PatientSummary }>("/api/patients", "POST", payload);
      onSaved(result.patient);
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("common.error"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={patient ? t("pf.editTitle") : t("pf.newTitle")}
      subtitle={patient ? patient.full_name : t("brand.tagline")}
      footer={
        <div className="flex flex-wrap items-center justify-end gap-3">
          <Btn variant="soft" onClick={onClose}>
            {t("common.cancel")}
          </Btn>
          <Btn variant="dark" onClick={submit} disabled={busy}>
            {busy ? <Spinner /> : null}
            {patient ? t("pf.save") : t("pf.create")}
          </Btn>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-4 rounded-3xl bg-porcelain p-4">
          <Avatar name={fullName || "?"} photo={photo} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-ink-mute">
              {t("pf.photo")}
            </p>
            <p className="mt-0.5 text-[11px] text-ink-mute">{t("pf.photoHint")}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Btn
                variant="outline"
                className="px-4 py-2 text-xs"
                onClick={() => fileRef.current?.click()}
              >
                {t("pf.changePhoto")}
              </Btn>
              {photo ? (
                <Btn
                  variant="ghost"
                  className="px-4 py-2 text-xs text-coral-deep"
                  onClick={() => setPhoto(null)}
                >
                  {t("pf.removePhoto")}
                </Btn>
              ) : null}
            </div>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => {
              void pickPhoto(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("pf.fullName")} className="sm:col-span-2">
            <Input
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="Amine Belkacem"
            />
          </Field>
          <Field label={t("pf.phone")}>
            <Input
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="0555 12 34 56"
              inputMode="tel"
            />
          </Field>
          <Field label={t("pf.age")}>
            <Input
              value={age}
              onChange={(event) => setAge(event.target.value.replace(/[^\d]/g, ""))}
              placeholder="34"
              inputMode="numeric"
            />
          </Field>
          <Field label={t("pf.blood")}>
            <Input
              value={blood}
              onChange={(event) => setBlood(event.target.value)}
              placeholder={t("pf.bloodPh")}
            />
          </Field>
          <Field label={t("pf.medical")} className="sm:col-span-2">
            <Textarea
              value={medical}
              onChange={(event) => setMedical(event.target.value)}
              placeholder={t("pf.medicalPh")}
            />
          </Field>
        </div>

        {error ? (
          <p className="rounded-2xl bg-coral-tint px-4 py-3 text-sm font-semibold text-coral-deep">
            {error}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}
