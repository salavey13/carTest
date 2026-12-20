// /components/CarSubmissionForm.tsx
"use client";
import React, { useEffect, useId, useMemo, useState } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { v4 as uuidv4 } from "uuid";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { VibeContentRenderer } from "@/components/VibeContentRenderer";
import { cn } from "@/lib/utils";
import { reduceImageResolution } from "@/lib/client-image-compress";
import {
  specFromEditable,
  specFromNewRow,
  specToEditable,
} from "@/lib/spec-serializer";
import type { Database } from "@/types/database.types";
import { getTelegramInitData } from "@/lib/telegram-webapp-init-data";

type VehicleData = Partial<Database["public"]["Tables"]["cars"]["Row"]>;

type CarType = "car" | "bike" | "cross" | "sauna" | "blog" | "stream" | "massage" | "massage_master" | "equipment" | "service" | "event";
// FIX (2026-10-19, boss): complex jsonb values used to become "[object Object]"
// here (String(value)) and any save wrote that string back over the real
// value. rawValue keeps the untouched DB value, isComplex opens the JSON
// editor, isDirty gates the round-trip — see lib/spec-serializer.ts.
type SpecItem = { id: string; key: string; value: string; rawValue?: unknown; isComplex?: boolean; isDirty?: boolean };
type GalleryItem = { id: string; url: string };

interface Props {
  ownerId?: string | null;
  crewId?: string | null;
  vehicleToEdit?: VehicleData | null;
  onSuccess?: (row?: any) => void;
}

const RANDOM_UNSPLASH = (seed = "") =>
  `https://source.unsplash.com/random/1200x800/?cyber,${encodeURIComponent(seed)}&sig=${Date.now() % 100000}`;

export function CarSubmissionForm({ ownerId = null, crewId = null, vehicleToEdit = null, onSuccess }: Props) {
  const formId = useId();
  const isEdit = !!vehicleToEdit;

  // core fields
  const [type, setType] = useState<CarType>((vehicleToEdit?.type as CarType) ?? "bike");
  const [make, setMake] = useState(vehicleToEdit?.make ?? "");
  const [model, setModel] = useState(vehicleToEdit?.model ?? "");
  const [description, setDescription] = useState(vehicleToEdit?.description ?? "");
  const [dailyPrice, setDailyPrice] = useState<string>(vehicleToEdit?.daily_price ? String(vehicleToEdit.daily_price) : "0");
  const [imageUrl, setImageUrl] = useState(vehicleToEdit?.image_url ?? "");
  const [rentLink, setRentLink] = useState(vehicleToEdit?.rent_link ?? "");
  const [isTest, setIsTest] = useState<boolean>(!!vehicleToEdit?.is_test_result);
  const [ownerIdState, setOwnerIdState] = useState<string | null>(ownerId ?? (vehicleToEdit?.owner_id ?? null));
  const [vinValue, setVinValue] = useState<string>(String((vehicleToEdit?.specs as any)?.vin ?? ""));

  // gallery and specs (for bikes etc.)
  const [specs, setSpecs] = useState<SpecItem[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(vehicleToEdit?.image_url ?? null);

  // blog/stream editors
  const [blogTitle, setBlogTitle] = useState<string>((vehicleToEdit?.specs as any)?.title ?? "");
  const [blogSlug, setBlogSlug] = useState<string>(vehicleToEdit?.model ?? "");
  const [blogExcerpt, setBlogExcerpt] = useState<string>((vehicleToEdit?.specs as any)?.excerpt ?? "");
  const [blogContent, setBlogContent] = useState<string>((vehicleToEdit?.specs as any)?.content ?? "");
  const [blogTags, setBlogTags] = useState<string>(((vehicleToEdit?.specs as any)?.tags ?? []).join(", "));
  const [streamTitle, setStreamTitle] = useState<string>((vehicleToEdit?.specs as any)?.title ?? "");
  const [streamSlug, setStreamSlug] = useState<string>(vehicleToEdit?.model ?? "");
  // Memoize defaultStreamTemplate so it's stable across renders.
  // Previously this was a plain JSON.stringify(...) call that ran on EVERY render,
  // and since RANDOM_UNSPLASH uses Date.now(), the string was different each time.
  // This caused the useEffect below (deps: [defaultStreamTemplate, vehicleToEdit])
  // to fire on every render, resetting vinValue/specs/gallery back to initial
  // values — making the VIN input and specs fields impossible to type in.
  const defaultStreamTemplate = useMemo(() => JSON.stringify({
    title: "Пример стрима",
    sections: [
      {
        id: "sec-1",
        title: "Вступление",
        durationSec: 60,
        showImage: true,
        image: RANDOM_UNSPLASH("intro"),
        text: "Короткое вступление. Текст, который стример видит на панели.",
      },
      {
        id: "sec-2",
        title: "Main topic",
        durationSec: 300,
        showImage: true,
        image: RANDOM_UNSPLASH("topic"),
        text: "Основная секция: сюда можно добавить ссылку на видос и т.d.",
      },
    ],
  }, null, 2), []);
  const [streamSpecsRaw, setStreamSpecsRaw] = useState<string>(() => {
    if (vehicleToEdit?.specs) return JSON.stringify(vehicleToEdit.specs, null, 2);
    return defaultStreamTemplate;
  });

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!vehicleToEdit) return;
    setType((vehicleToEdit.type as CarType) ?? "bike");
    setMake(vehicleToEdit.make ?? "");
    setModel(vehicleToEdit.model ?? "");
    setDescription(vehicleToEdit.description ?? "");
    setDailyPrice(vehicleToEdit.daily_price ? String(vehicleToEdit.daily_price) : "0");
    setImageUrl(vehicleToEdit.image_url ?? "");
    setRentLink(vehicleToEdit.rent_link ?? "");
    setIsTest(Boolean(vehicleToEdit.is_test_result));
    setOwnerIdState(ownerId ?? vehicleToEdit.owner_id ?? null);
    setImagePreview(vehicleToEdit.image_url ?? null);
    setImageFile(null);
  }, [ownerId, vehicleToEdit]);

  useEffect(() => {
    if (vehicleToEdit?.specs && typeof vehicleToEdit.specs === "object") {
      const s = vehicleToEdit.specs as Record<string, any>;
      const entries = Object.entries(s).filter(([k]) => k !== "gallery" && k !== "title" && k !== "slug" && k !== "excerpt" && k !== "content" && k !== "tags");
      // FIX (2026-10-19): objects/arrays → pretty JSON in a textarea (was
      // "[object Object]"); primitives keep their display string; the raw
      // value travels along so untouched rows restore byte-exact on save.
      setSpecs(entries.map(([key, value]) => {
        const ed = specToEditable(value);
        return { id: uuidv4(), key, value: ed.text, rawValue: value, isComplex: ed.isComplex, isDirty: false };
      }));
      const g = Array.isArray(s.gallery) ? s.gallery.map((url: string) => ({ id: uuidv4(), url })) : [];
      setGallery(g);
      setVinValue(String(s.vin ?? ""));

      // blog/stream fields
      if (vehicleToEdit.type === "blog") {
        setBlogTitle(s.title ?? "");
        setBlogSlug(vehicleToEdit.model ?? "");
        setBlogExcerpt(s.excerpt ?? "");
        setBlogContent(s.content ?? "");
        setBlogTags((s.tags ?? []).join(", "));
      }
      if (vehicleToEdit.type === "stream") {
        setStreamTitle(s.title ?? "");
        setStreamSlug(vehicleToEdit.model ?? "");
        setStreamSpecsRaw(JSON.stringify(s, null, 2));
      }
    } else {
      setSpecs([]);
      setGallery([]);
      setVinValue("");
      setBlogTitle("");
      setBlogSlug(vehicleToEdit?.model ?? "");
      setBlogExcerpt("");
      setBlogContent("");
      setBlogTags("");
      setStreamTitle("");
      setStreamSlug(vehicleToEdit?.model ?? "");
      setStreamSpecsRaw(defaultStreamTemplate);
    }
  }, [defaultStreamTemplate, vehicleToEdit]);

  function addSpec() {
    setSpecs((prev) => [...prev, { id: uuidv4(), key: "", value: "", isComplex: false, isDirty: true }]);
  }
  function updateSpec(id: string, field: "key" | "value", value: string) {
    // Value edits mark the row dirty — an untouched row keeps the exact DB
    // value on save; an edited row round-trips through its original type.
    setSpecs((prev) =>
      prev.map((p) => (p.id === id ? { ...p, [field]: value, ...(field === "value" ? { isDirty: true } : {}) } : p)),
    );
  }
  /** Input ↔ JSON editor toggle for one row (boss: complex values visible + editable). */
  function toggleSpecComplex(id: string) {
    setSpecs((prev) => prev.map((p) => (p.id === id ? { ...p, isComplex: !p.isComplex } : p)));
  }
  function removeSpec(id: string) {
    setSpecs((prev) => prev.filter((p) => p.id !== id));
  }
  function addGallery() {
    setGallery((g) => [...g, { id: uuidv4(), url: RANDOM_UNSPLASH("gallery") }]);
  }
  function updateGallery(id: string, url: string) {
    setGallery((g) => g.map((it) => (it.id === id ? { ...it, url } : it)));
  }
  function removeGallery(id: string) {
    setGallery((g) => g.filter((it) => it.id !== id));
  }

  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setImageFile(file);
    if (file) {
      const reader = new FileReader();
      reader.onload = () => setImagePreview(reader.result as string);
      reader.readAsDataURL(file);
    } else {
      setImagePreview(imageUrl || null);
    }
  }

  // sample stream JSON
  function insertSampleStream() {
    setStreamSpecsRaw(defaultStreamTemplate);
    setVinValue("");
    const sample = JSON.parse(defaultStreamTemplate);
    setStreamTitle(sample.title);
    setStreamSlug(streamSlug || `stream-${Date.now()}`);
    toast.success("Sample stream inserted — отредактируй по вкусу");
  }

  // copy stream json
  async function copyStreamJson() {
    try {
      await navigator.clipboard.writeText(streamSpecsRaw);
      toast.success("Stream JSON скопирован в буфер обмена");
    } catch (e) {
      toast.error("Не удалось скопировать в буфер обмена");
    }
  }

  // generate prompt for bot
  function generateJsonForBot() {
    const payload = {
      action: "generate_stream_overlay",
      // FIX: was `make || model || id` — `id` never existed in this scope
      // (latent TS2304; surfaced when this file entered the typecheck slice).
      streamer: make || model || "streamer",
      hint: "Создай структуру секций для 30-минутного стрима: intro, main, q&a, outro",
    };
    return JSON.stringify(payload, null, 2);
  }

  async function copyBotPrompt() {
    try {
      await navigator.clipboard.writeText(generateJsonForBot());
      toast.success("Подсказка для бота скопирована");
    } catch (e) {
      toast.error("Не удалось скопировать");
    }
  }

  // clear form
  function clearForm() {
    setType("bike");
    setMake("");
    setModel("");
    setDescription("");
    setDailyPrice("0");
    setImageUrl("");
    setRentLink("");
    setIsTest(true);
    setSpecs([]);
    setGallery([]);
    setImageFile(null);
    setImagePreview(null);
    setBlogTitle("");
    setBlogSlug("");
    setBlogExcerpt("");
    setBlogContent("");
    setBlogTags("");
    setStreamTitle("");
    setStreamSlug("");
    setStreamSpecsRaw(defaultStreamTemplate);
    setVinValue("");
    toast.info("Форма очищена");
  }

  // validation + build specs object
  function buildSpecsObject(): Record<string, any> {
    const obj: Record<string, any> = {};
    // FIX (2026-10-19): each row round-trips with type fidelity — untouched
    // rows restore the exact DB value (editing other fields can no longer
    // overwrite complex jsonb with "[object Object]"), edited complex rows
    // are JSON-parsed with a named validation error, edited primitives keep
    // their original type. SpecJsonError propagates → submit aborts + toast.
    specs.forEach((s) => {
      if (!s.key) return;
      obj[s.key] =
        s.rawValue === undefined
          ? specFromNewRow(s.key, s.value)
          : specFromEditable({
              key: s.key,
              text: s.value,
              isComplex: !!s.isComplex,
              isDirty: !!s.isDirty,
              rawValue: s.rawValue,
            });
    });
    if ((type === "bike" || type === "car") && vinValue.trim()) {
      obj.vin = vinValue.trim();
    }
    const galleryUrls = gallery.map((g) => g.url).filter(Boolean);
    if (galleryUrls.length) obj.gallery = galleryUrls;

    // Events are catalogue entities too; their domain fields live in specs JSONB.
    if (type === "event") {
      obj.title = make.trim() || String(obj.title || "Event").trim();
      obj.event_status = obj.event_status || "draft";
      if (!Array.isArray(obj.occurrences)) obj.occurrences = [];
    }

    // blog type fields override (store inside specs)
    if (type === "blog") {
      obj.title = blogTitle || make || "Blog post";
      obj.slug = blogSlug || model || `${(blogTitle || "post").toLowerCase().replace(/\s+/g, "-")}`;
      obj.excerpt = blogExcerpt;
      obj.content = blogContent;
      obj.tags = blogTags.split(",").map((t) => t.trim()).filter(Boolean);
      if (!obj.cover_url && imageUrl) obj.cover_url = imageUrl;
    }

    // stream type: parse raw JSON if provided, otherwise use streamTitle/sections as minimal
    if (type === "stream") {
      if (streamSpecsRaw) {
        try {
          const parsed = JSON.parse(streamSpecsRaw);
          return { ...obj, ...parsed };
        } catch (e) {
          // if invalid JSON, still include basic fields and a note
          obj._parse_error = "Invalid JSON in stream specs";
          obj.title = streamTitle || make || "Stream";
          obj.slug = streamSlug || model || `stream-${Date.now()}`;
          return obj;
        }
      } else {
        obj.title = streamTitle || make || "Stream";
        obj.slug = streamSlug || model || `stream-${Date.now()}`;
      }
    }

    return obj;
  }

  async function handleSubmit(e?: React.FormEvent) {
    e?.preventDefault();
    setSaving(true);
    toast.info(isEdit ? "Обновляю..." : "Сохраняю...");

    try {
      if (!isEdit && !ownerIdState) {
        throw new Error("ownerId required for creation (login required)");
      }

      // upload image if provided
      let finalImageUrl = imageUrl;
      let specsObject = buildSpecsObject();

      if (type === "event") {
        if (!make.trim()) throw new Error("Укажите название события");
        specsObject.title = make.trim();
        const eventStatus = String(specsObject.event_status || "draft");
        if (!["draft", "published", "cancelled", "archived"].includes(eventStatus)) {
          throw new Error("event_status должен быть draft, published, cancelled или archived");
        }
        const occurrences = Array.isArray(specsObject.occurrences) ? specsObject.occurrences : [];
        const validFutureOccurrences: any[] = [];
        for (const occurrence of occurrences) {
          if (!occurrence || typeof occurrence !== "object") throw new Error("Каждый occurrence должен быть JSON-объектом");
          const startsAt = typeof occurrence.starts_at === "string" ? occurrence.starts_at : "";
          const endsAt = typeof occurrence.ends_at === "string" ? occurrence.ends_at : "";
          if (!startsAt && !endsAt) continue;
          if (!startsAt || !endsAt || !/(Z|[+-]\d{2}:\d{2})$/i.test(startsAt) || !/(Z|[+-]\d{2}:\d{2})$/i.test(endsAt)) {
            throw new Error("starts_at и ends_at должны быть ISO-8601 с часовым смещением");
          }
          const start = Date.parse(startsAt);
          const end = Date.parse(endsAt);
          if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
            throw new Error("Проверьте даты occurrence: окончание должно быть позже начала");
          }
          const timezone = typeof occurrence.timezone === "string" ? occurrence.timezone : "";
          if (!timezone) throw new Error("Укажите timezone для каждого occurrence");
          try { new Intl.DateTimeFormat("ru-RU", { timeZone: timezone }).format(new Date(start)); }
          catch { throw new Error(`Некорректный timezone: ${timezone}`); }
          if (String(occurrence.booking_enabled).toLowerCase() === "true") {
            throw new Error("Ticket checkout ещё не подключён. Оставьте booking_enabled=false");
          }
          if (start > Date.now()) validFutureOccurrences.push(occurrence);
        }
        if (eventStatus === "published" && validFutureOccurrences.length === 0) {
          throw new Error("Для публикации события добавьте хотя бы один будущий occurrence");
        }
        if (specsObject.ticket_price_rub !== undefined && specsObject.ticket_price_rub !== null) {
          const ticketPrice = Number(specsObject.ticket_price_rub);
          if (!Number.isFinite(ticketPrice) || ticketPrice < 0) throw new Error("ticket_price_rub должен быть числом не меньше нуля");
          specsObject.ticket_price_rub = ticketPrice;
        }
      }

      // resolve target id BEFORE upload so the image lands in carpix/<id>/image_1.jpg
      // (bikes use this pattern; the old behavior uploaded to the carpix root with a
      // random UUID filename, making it impossible to find/reuse images by item id)
      const rawMake = make || (type === "blog" ? (specsObject.title ?? "blog") : type === "event" ? "event" : "unknown");
      const rawModel = model || (type === "blog" ? (specsObject.slug ?? `blog-${Date.now()}`) : type === "event" ? `event-${Date.now()}` : `item-${Date.now()}`);
      const safeIdPart = (value: string) => value
        .normalize("NFKC")
        .toLowerCase()
        .replace(/[^\p{L}\p{N}_-]+/gu, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 48) || "item";
      const targetId = isEdit && vehicleToEdit?.id
        ? vehicleToEdit.id
        : `${safeIdPart(String(rawMake))}-${safeIdPart(String(rawModel))}-${uuidv4().slice(0, 8)}`;

      if (imageFile) {
        // Compress image client-side before upload (max 1400px, quality 0.70)
        const compressedBlob = await reduceImageResolution(imageFile, { maxSize: 1400, quality: 0.70 });
        const compressedFile = new File([compressedBlob], "image_1.jpg", { type: 'image/jpeg' });
        // Route through server-side /api/cars/upload-image (uses supabaseAdmin with
        // SUPABASE_SERVICE_ROLE_KEY — the client-side hooks/supabase.ts:uploadImage
        // throws "supabaseAdmin is unavailable" because the env var is stripped
        // from the client bundle).
        const fd = new FormData();
        fd.append("file", compressedFile);
        fd.append("bucket", "carpix");
        fd.append("path", `${targetId}/image_1.jpg`);
        fd.append("upsert", "true");
        fd.append("actorUserId", ownerId ?? "");
        fd.append("ownerId", ownerIdState ?? "");
        fd.append("crewId", crewId ?? "");
        fd.append("initData", getTelegramInitData());
        const upResp = await fetch("/api/cars/upload-image", { method: "POST", body: fd });
        let up: { success: boolean; publicUrl?: string; error?: string } | null = null;
        try { up = upResp.ok ? await upResp.json() : null; } catch { up = null; }
        if (!upResp.ok || !up?.success || !up.publicUrl) {
          throw new Error(up?.error || `Image upload failed (HTTP ${upResp.status})`);
        }
        finalImageUrl = up.publicUrl;
        // keep the freshly uploaded photo first in specs.gallery
        const galleryUrls = Array.isArray(specsObject.gallery) ? specsObject.gallery : [];
        if (!galleryUrls.includes(finalImageUrl)) specsObject.gallery = [finalImageUrl, ...galleryUrls];
        toast.success("Изображение загружено: carpix/" + targetId + "/image_1.jpg");
      }

      if (!finalImageUrl) {
        throw new Error("Укажите изображение (url или загрузку)");
      }

      // build payload
      const payload: Partial<Database["public"]["Tables"]["cars"]["Insert"]> = {
        make: rawMake,
        model: rawModel,
        description: description || (specsObject.excerpt ?? ""),
        specs: specsObject,
        daily_price: type === "event" ? 0 : Number(dailyPrice || 0),
        image_url: finalImageUrl,
        rent_link: type === "event" ? "" : rentLink || "",
        is_test_result: Boolean(isTest),
        type: type,
        owner_id: ownerIdState ?? null,
        crew_id: crewId ?? vehicleToEdit?.crew_id ?? null,
      };

      if (isEdit && vehicleToEdit?.id) {
        // FIX: Previously called supabaseAnon.from("cars").update() directly.
        // The `cars` table has ONLY "Public read" RLS policy — INSERT/UPDATE/DELETE
        // are silently blocked for anon users (Supabase returns no error but ZERO rows updated).
        // This caused the "Успешно обновлено" toast to appear while VIN was never actually saved.
        // Now we route through /api/cars PATCH which uses supabaseAdmin (bypasses RLS).
        const response = await fetch(`/api/cars?id=${encodeURIComponent(vehicleToEdit.id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, actorUserId: ownerId, initData: getTelegramInitData() }),
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.success) {
          throw new Error(result?.error || `HTTP ${response.status}: обновление не удалось`);
        }
        // Defensive: verify a row was actually updated
        if (typeof result.updatedCount === "number" && result.updatedCount === 0) {
          throw new Error("Обновление не применилось ни к одной строке — возможно, нет прав на эту технику.");
        }
        toast.success("Успешно обновлено");
        onSuccess?.(payload);
      } else {
        // id was resolved BEFORE the upload so the image path could use it —
        // reuse the same id for the DB row (carpix/<id>/image_1.jpg ↔ cars.id)
        const id = targetId;
        // FIX: Same RLS issue — use /api/cars POST (uses supabaseAdmin) instead of supabaseAnon.insert()
        const response = await fetch("/api/cars", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id,
            actorUserId: ownerId,
            initData: getTelegramInitData(),
            crew_id: crewId ?? null,
            type: payload.type,
            title: payload.model, // API expects `title` (mapped to model column)
            description: payload.description,
            image_url: payload.image_url,
            rent_link: payload.rent_link,
            daily_price: payload.daily_price,
            specs: payload.specs,
            owner_id: payload.owner_id,
            is_test_result: payload.is_test_result,
            // Pass through make/model explicitly so the API can preserve them
            make: payload.make,
            model: payload.model,
          }),
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.success) {
          throw new Error(result?.error || `HTTP ${response.status}: не удалось создать запись`);
        }
        toast.success("Успешно добавлено в public.cars");
        onSuccess?.({ id, ...payload });
      }
    } catch (err: any) {
      console.error("CarSubmissionForm error:", err);
      toast.error(err?.message || "Ошибка сохранения");
    } finally {
      setSaving(false);
    }
  }

  return (
    <motion.form
      key={formId}
      onSubmit={handleSubmit}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4 rounded-2xl border border-border bg-card/95 p-3 shadow-sm sm:p-4 md:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="text-lg font-orbitron text-foreground">Добавить / Редактировать запись</h3>
        <div className="grid w-full grid-cols-1 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:justify-end">
          <select value={type} onChange={(e) => setType(e.target.value as CarType)} className="input-cyber w-full text-sm sm:min-w-[140px]">
            <option value="car">Car</option>
            <option value="bike">Bike</option>
            <option value="cross">Cross</option>
            <option value="equipment">Equipment</option>
            <option value="service">Service</option>
            <option value="event">Event / Событие</option>
            <option value="sauna">Sauna</option>
            <option value="blog">Blog (post)</option>
            <option value="stream">Stream (overlay)</option>
            <option value="massage">Massage Service</option>
            <option value="massage_master">Massage Master</option>
          </select>
          <Button type="button" variant="ghost" onClick={() => { setOwnerIdState(ownerId ?? ownerIdState); toast.success("Owner ID synced"); }}>
            Sync owner
          </Button>
          <Button type="button" variant="outline" onClick={clearForm}>Сброс формы</Button>
        </div>
      </div>

      {/* generic fields */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="min-w-0">
          <Label className="text-xs text-foreground">{type === "event" ? "Event title / Название события" : "Make / Title"}</Label>
          <Input value={make} onChange={(e) => setMake(e.target.value)} className="input-cyber" placeholder={type === "event" ? "Название события" : type === "blog" ? "Заголовок поста" : "Марка / Title"} />
        </div>
        <div className="min-w-0">
          <Label className="text-xs text-foreground">{type === "event" ? "Event slug (optional)" : "Model / Slug"}</Label>
          <Input value={model} onChange={(e) => setModel(e.target.value)} className="input-cyber" placeholder={type === "event" ? "event-slug" : type === "blog" ? "slug-для-url" : "Модель / slug"} />
        </div>
      </div>

      <div>
        <Label className="text-xs text-foreground">Описание (кратко)</Label> {/* Fixed */}
        <Textarea value={description} onChange={(e) => setDescription(e.target.value)} className="textarea-cyber" placeholder="Короткое описание" />
      </div>

      {/* bike-specific specs editor (also for car/sauna/massage generic extra fields) */}
      {(type === "bike" || type === "cross" || type === "car" || type === "sauna" || type === "massage" || type === "massage_master" || type === "event") && (
        <>
          {type === "event" && (
            <div className="rounded-xl border border-border bg-muted/20 p-3 text-sm">
              <p className="font-semibold">Event catalogue data lives in specs JSONB</p>
              <p className="mt-1 text-xs text-muted-foreground">Добавьте ключи event_status (draft / published / cancelled / archived), event_category, ticket_price_rub и occurrences как JSON-массив с starts_at, ends_at, timezone, capacity и booking_enabled=false.</p>
              <p className="mt-1 text-xs text-muted-foreground">Публикация требует будущий occurrence с явным часовым поясом. Ticket checkout ещё не реализован — не включайте booking_enabled.</p>
            </div>
          )}
          <div>
            <div className="mb-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <h4 className="text-sm font-semibold text-foreground">Характеристики (Specs)</h4>
              <div className="flex gap-2">
                <Button type="button" onClick={() => { setSpecs([]); toast.success("Specs очищены"); }} variant="ghost" size="sm">Очистить</Button>
              </div>
            </div>
            <p className="text-xs text-foreground mb-2">Добавь пар ключ-значение. Галерея тоже поддерживается. Сложные значения (объекты/массивы) редактируются как JSON и сохраняются без искажений.</p> {/* Fixed */}
            {(type === "bike" || type === "car") && (
              <div className="mb-3 grid gap-2 sm:grid-cols-[160px,1fr]">
                <Label className="text-xs text-foreground">VIN (быстрое поле)</Label>
                <Input value={vinValue} onChange={(e) => setVinValue(e.target.value)} placeholder="например JH2PC37A16M301309" className="input-cyber" />
              </div>
            )}
            <div className="space-y-2 overflow-hidden">
              {specs.map((s) => (
                <div key={s.id} className="flex flex-col gap-2 lg:flex-row lg:items-start">
                  <Input value={s.key} onChange={(e) => updateSpec(s.id, "key", e.target.value)} placeholder="ключ (например engine_cc)" className="input-cyber lg:w-[240px] shrink-0" />
                  {s.isComplex ? (
                    <div className="flex-1 min-w-0">
                      <Textarea
                        value={s.value}
                        onChange={(e) => updateSpec(s.id, "value", e.target.value)}
                        placeholder='{ "ключ": "значение" }'
                        className="textarea-cyber min-h-[84px] font-mono text-xs"
                        aria-label={`JSON значение: ${s.key}`}
                      />
                      <p className="text-[10px] text-foreground mt-1 font-mono">JSON-значение из карточки — сохранится без изменений, если не редактировать</p>
                    </div>
                  ) : (
                    <Input value={s.value} onChange={(e) => updateSpec(s.id, "value", e.target.value)} placeholder="значение" className="input-cyber flex-1 min-w-0" />
                  )}
                  <div className="flex gap-2 shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-9 sm:h-10 px-2 font-mono text-[11px]"
                      onClick={() => toggleSpecComplex(s.id)}
                      title={s.isComplex ? "Переключить в обычное поле" : "Редактировать значение как JSON"}
                      aria-label={s.isComplex ? "Переключить в обычное поле" : "Редактировать значение как JSON"}
                    >
                      {s.isComplex ? "{}→abc" : "abc→{}"}
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      className="h-9 sm:h-10 sm:w-auto sm:px-3 px-2"
                      onClick={() => removeSpec(s.id)}
                      aria-label="Удалить характеристику"
                    >
                      <VibeContentRenderer content="::FaTrashCan::" className="h-3.5 w-3.5 sm:mr-1" />
                      <span className="hidden sm:inline">Удалить</span>
                    </Button>
                  </div>
                </div>
              ))}
              <Button type="button" onClick={addSpec} variant="outline">Добавить характеристику</Button>
            </div>
          </div>
        </>
      )}

      {/* Gallery with previews */}
      <div>
        <div className="mb-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h4 className="text-sm font-semibold text-foreground">Gallery (optional)</h4>
          <div className="flex gap-2">
            {type !== "event" && <Button type="button" onClick={addGallery} variant="outline" size="sm">Добавить случайное</Button>}
            {type === "event" && <span className="text-xs text-muted-foreground">Только утверждённые постеры и фотографии</span>}
            <Button type="button" onClick={() => { setGallery([]); toast.info("Галерея очищена"); }} variant="ghost" size="sm">Очистить</Button>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-4">
          {gallery.length === 0 && <div className="text-xs text-foreground col-span-full">Галерея пуста — добавьте изображения</div>} {/* Fixed */}
          {gallery.map((g, i) => (
            <div key={g.id} className="relative h-24 overflow-hidden rounded-xl border border-border bg-muted/20">
              <Image src={g.url} alt={`gallery-${i}`} fill style={{ objectFit: "cover" }} />
              <div className="absolute top-1 right-1 flex gap-1">
                <button type="button" onClick={() => navigator.clipboard?.writeText(g.url).then(() => toast.success("URL скопирован"))} className="p-1 bg-black/50 rounded text-xs">Copy</button>
                <button type="button" onClick={() => removeGallery(g.id)} className="p-1 bg-red-600/70 rounded text-xs">X</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* blog editor */}
      {type === "blog" && (
        <div>
          <h4 className="text-sm font-semibold text-foreground">Blog post — content</h4>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            <div>
              <Label className="text-xs text-foreground">Title</Label> {/* Fixed */}
              <Input value={blogTitle} onChange={(e) => setBlogTitle(e.target.value)} className="input-cyber" />
            </div>
            <div>
              <Label className="text-xs text-foreground">Slug</Label> {/* Fixed */}
              <Input value={blogSlug} onChange={(e) => setBlogSlug(e.target.value)} className="input-cyber" />
            </div>
          </div>
          <div className="mt-2">
            <Label className="text-xs text-foreground">Excerpt</Label> {/* Fixed */}
            <Textarea value={blogExcerpt} onChange={(e) => setBlogExcerpt(e.target.value)} className="textarea-cyber" />
          </div>
          <div className="mt-2">
            <Label className="text-xs text-foreground">Content (HTML allowed)</Label> {/* Fixed */}
            <Textarea value={blogContent} onChange={(e) => setBlogContent(e.target.value)} className="textarea-cyber min-h-[140px]" />
          </div>
          <div className="mt-2">
            <Label className="text-xs text-foreground">Tags (comma separated)</Label> {/* Fixed */}
            <Input value={blogTags} onChange={(e) => setBlogTags(e.target.value)} className="input-cyber" placeholder="vip, sauna, roadmap" />
          </div>
        </div>
      )}

      {/* stream editor */}
      {type === "stream" && (
        <div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h4 className="text-sm font-semibold text-foreground">Stream overlay — config</h4>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="ghost" onClick={insertSampleStream}>Insert sample</Button>
              <Button type="button" variant="ghost" onClick={copyStreamJson}>Copy JSON</Button>
              <Button type="button" variant="ghost" onClick={copyBotPrompt}>Copy bot prompt</Button>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            <div>
              <Label className="text-xs text-foreground">Stream title</Label> {/* Fixed */}
              <Input value={streamTitle} onChange={(e) => setStreamTitle(e.target.value)} className="input-cyber" />
            </div>
            <div>
              <Label className="text-xs text-foreground">Slug</Label> {/* Fixed */}
              <Input value={streamSlug} onChange={(e) => setStreamSlug(e.target.value)} className="input-cyber" />
            </div>
          </div>
          <div className="mt-2">
            <Label className="text-xs text-foreground">Raw JSON specs (sections, media...)</Label> {/* Fixed */}
            <Textarea value={streamSpecsRaw} onChange={(e) => setStreamSpecsRaw(e.target.value)} className="textarea-cyber min-h-[180px]" />
            <p className="text-xs text-foreground mt-1">Если JSON некорректен — он будет сохранен с пометкой. Можно вставлять ответ бота прямо сюда.</p> {/* Fixed */}
          </div>
        </div>
      )}

      {/* common media / price */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div>
          <Label className="text-xs text-foreground">{type === "event" ? "Daily price (unused for events)" : "Price"}</Label>
          <Input type="number" value={type === "event" ? "0" : dailyPrice} onChange={(e) => setDailyPrice(e.target.value)} className="input-cyber" disabled={type === "event"} />
          {type === "event" && <p className="mt-1 text-xs text-muted-foreground">Цена билета хранится в specs.ticket_price_rub. daily_price сохраняется как 0.</p>}
        </div>
        <div>
          <Label className="text-xs text-foreground">{type === "event" ? "Event poster / image" : "Image URL or upload"}</Label>
          <div className="flex flex-col gap-2 lg:flex-row">
            <Input value={imageUrl} onChange={(e) => { setImageUrl(e.target.value); setImagePreview(e.target.value); }} className="input-cyber flex-1" placeholder={type === "event" ? "URL утверждённого постера или фото" : "https://..."} />
            <div className="flex flex-wrap gap-2">
              {type !== "event" && <Button type="button" variant="ghost" className="w-full sm:w-auto" onClick={() => { const newUrl = RANDOM_UNSPLASH("hero"); setImageUrl(newUrl); setImagePreview(newUrl); toast.info("Случайная обложка обновлена"); }}>
                Random
              </Button>}
              <label htmlFor={`file-${formId}`} className="btn input-cyber cursor-pointer p-2 border border-border rounded-md flex items-center">
              <VibeContentRenderer content="::FaUpload::" />&nbsp;Upload
            </label>
            <input id={`file-${formId}`} type="file" accept="image/*,.heic,.heif" onChange={handleImageChange} className="hidden" />
            </div>
          </div>
        </div>
      </div>

      {imagePreview && (
        <div className="flex items-center justify-center overflow-hidden">
          <Image src={imagePreview} alt={type === "event" ? "Предпросмотр афиши события" : "preview"} width={420} height={240} className="h-auto max-w-full rounded-lg object-cover" />
        </div>
      )}

      <div className="flex flex-col gap-2 md:flex-row md:items-center">
        <Button type="submit" disabled={saving} className="w-full">
          {saving ? <><VibeContentRenderer content="::FaSpinner className='animate-spin mr-2'::" /> Сохраняю...</> :
            isEdit ? "Обновить запись" : "Поддержать в public.cars"}
        </Button>

        <Button type="button" variant="secondary" className="w-full md:w-auto" onClick={() => { setIsTest((s) => !s); }} >
          {isTest ? "Marked Test" : "Mark test"}
        </Button>

        <div className="text-xs text-foreground md:ml-auto">
          {isEdit ? "Редактирование" : "Новая запись"} • type: <span className="font-mono ml-1">{type}</span>
        </div>
      </div>
    </motion.form>
  );
}

export default CarSubmissionForm;
