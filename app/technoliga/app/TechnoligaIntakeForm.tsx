"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const SYMPTOMS = [
  "Повышенный расход масла",
  "Снижение компрессии",
  "Шум или вибрации",
  "Повышенный расход топлива",
  "Снижение мощности",
  "Вопрос по профилактической обработке",
  "Другое",
];

type TelegramWindow = Window & {
  Telegram?: { WebApp?: { ready?: () => void; expand?: () => void; colorScheme?: string } };
};

export default function TechnoligaIntakeForm() {
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [mileage, setMileage] = useState("");
  const [engine, setEngine] = useState("");
  const [target, setTarget] = useState("Двигатель");
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [comment, setComment] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [phase, setPhase] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    const webApp = (window as TelegramWindow).Telegram?.WebApp;
    webApp?.ready?.();
    webApp?.expand?.();
  }, []);

  const toggleSymptom = (value: string) => {
    setSymptoms((current) => current.includes(value) ? current.filter((item) => item !== value) : [...current, value]);
  };

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!make.trim() || !model.trim() || !name.trim() || phone.replace(/\D/g, "").length < 10) {
      setPhase("error");
      setError("Заполните марку, модель, имя и корректный номер телефона.");
      return;
    }
    if (!consent) {
      setPhase("error");
      setError("Необходимо согласие на обработку персональных данных.");
      return;
    }
    setPhase("sending");
    const vehicle = [make, model, year, engine, mileage ? `${mileage} км` : ""].filter(Boolean).join(" · ");
    try {
      const response = await fetch("/api/franchize/callback-lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: "technoliga",
          name: name.trim(),
          phone: phone.trim(),
          consent: true,
          bikeTitle: vehicle,
          formSource: "technoliga-webapp",
          landingPath: "/technoliga/app",
          quiz: {
            vehicle_make: make.trim(),
            vehicle_model: model.trim(),
            year: year || null,
            mileage_km: mileage || null,
            engine: engine.trim() || null,
            treatment_target: target,
            symptoms: symptoms.join("; ") || "Не указаны",
            comment: comment.trim() || null,
          },
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.success === false) throw new Error(data.error || "Не удалось отправить заявку. Попробуйте ещё раз.");
      setPhase("success");
    } catch (err) {
      setPhase("error");
      setError(err instanceof Error ? err.message : "Ошибка отправки. Попробуйте ещё раз.");
    }
  }

  return (
    <main className="min-h-screen bg-[#160D11] px-4 py-6 text-[#F7F0EC] sm:px-6">
      <div className="mx-auto max-w-xl">
        <Link href="/franchize/technoliga/landing" className="text-xs font-semibold tracking-wide text-[#D69AA5]">← ООО «Технолига»</Link>
        <header className="mt-5 rounded-3xl border border-[#56313B] bg-gradient-to-br from-[#321C25] to-[#211219] p-6">
          <p className="text-[10px] font-bold uppercase tracking-[.22em] text-[#D69AA5]">Нижний Новгород · ГТМ-технология</p>
          <h1 className="mt-3 text-3xl font-black leading-tight">Подберём решение для вашего автомобиля</h1>
          <p className="mt-3 text-sm leading-6 text-[#C7B6B2]">Заполните несколько полей. Специалист уточнит применимость технологии и расскажет о возможных вариантах. Форма не заменяет техническую диагностику.</p>
        </header>

        {phase === "success" ? (
          <section className="mt-5 rounded-3xl border border-[#7C9D75] bg-[#1B2A20] p-6">
            <div className="text-xs font-bold uppercase tracking-[.2em] text-[#A9D19D]">Заявка отправлена</div>
            <h2 className="mt-3 text-2xl font-extrabold">Спасибо, {name}!</h2>
            <p className="mt-2 text-sm leading-6 text-[#D6E4D1]">Данные автомобиля переданы специалисту ООО «Технолига». С вами свяжутся по указанному телефону.</p>
            <a href="tel:+79200336333" className="mt-5 inline-flex rounded-xl bg-[#9E3048] px-5 py-3 text-sm font-bold text-white">Позвонить: +7 (920) 033-63-33</a>
          </section>
        ) : (
          <form onSubmit={submit} className="mt-5 space-y-5">
            <section className="rounded-3xl border border-[#56313B] bg-[#24151B] p-5">
              <h2 className="text-lg font-extrabold">1. Автомобиль</h2>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <label className="col-span-2 text-xs font-semibold text-[#D8C8C4]">Марка *
                  <input value={make} onChange={(e) => setMake(e.target.value)} placeholder="Например, Toyota" required className="mt-2 min-h-12 w-full rounded-xl border border-[#56313B] bg-[#160D11] px-4 text-base text-white outline-none focus:border-[#C04A60]" />
                </label>
                <label className="col-span-2 text-xs font-semibold text-[#D8C8C4]">Модель *
                  <input value={model} onChange={(e) => setModel(e.target.value)} placeholder="Например, Camry" required className="mt-2 min-h-12 w-full rounded-xl border border-[#56313B] bg-[#160D11] px-4 text-base text-white outline-none focus:border-[#C04A60]" />
                </label>
                <label className="text-xs font-semibold text-[#D8C8C4]">Год выпуска
                  <input value={year} onChange={(e) => setYear(e.target.value)} inputMode="numeric" placeholder="2018" className="mt-2 min-h-12 w-full rounded-xl border border-[#56313B] bg-[#160D11] px-3 text-base text-white outline-none focus:border-[#C04A60]" />
                </label>
                <label className="text-xs font-semibold text-[#D8C8C4]">Пробег, км
                  <input value={mileage} onChange={(e) => setMileage(e.target.value)} inputMode="numeric" placeholder="120000" className="mt-2 min-h-12 w-full rounded-xl border border-[#56313B] bg-[#160D11] px-3 text-base text-white outline-none focus:border-[#C04A60]" />
                </label>
                <label className="col-span-2 text-xs font-semibold text-[#D8C8C4]">Двигатель (если знаете)
                  <input value={engine} onChange={(e) => setEngine(e.target.value)} placeholder="Объём, тип топлива, код двигателя" className="mt-2 min-h-12 w-full rounded-xl border border-[#56313B] bg-[#160D11] px-4 text-base text-white outline-none focus:border-[#C04A60]" />
                </label>
              </div>
            </section>

            <section className="rounded-3xl border border-[#56313B] bg-[#24151B] p-5">
              <h2 className="text-lg font-extrabold">2. Что хотите обработать?</h2>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {["Двигатель", "Трансмиссию", "Оба узла"].map((item) => (
                  <button key={item} type="button" onClick={() => setTarget(item)} className={`rounded-xl border px-2 py-3 text-xs font-bold ${target === item ? "border-[#C04A60] bg-[#6D2638] text-white" : "border-[#56313B] bg-[#160D11] text-[#C7B6B2]"}`}>{item}</button>
                ))}
              </div>
              <h3 className="mt-5 text-sm font-bold">Что вас беспокоит?</h3>
              <div className="mt-3 space-y-2">
                {SYMPTOMS.map((item) => (
                  <label key={item} className="flex items-center gap-3 rounded-xl border border-[#56313B] bg-[#160D11] px-3 py-3 text-sm text-[#E7DCD8]">
                    <input type="checkbox" checked={symptoms.includes(item)} onChange={() => toggleSymptom(item)} className="h-4 w-4 accent-[#B23C55]" />
                    {item}
                  </label>
                ))}
              </div>
              <label className="mt-4 block text-xs font-semibold text-[#D8C8C4]">Дополнительная информация
                <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={3} placeholder="Опишите симптомы или задайте вопрос" className="mt-2 w-full rounded-xl border border-[#56313B] bg-[#160D11] p-3 text-sm text-white outline-none focus:border-[#C04A60]" />
              </label>
            </section>

            <section className="rounded-3xl border border-[#56313B] bg-[#24151B] p-5">
              <h2 className="text-lg font-extrabold">3. Как с вами связаться?</h2>
              <label className="mt-4 block text-xs font-semibold text-[#D8C8C4]">Ваше имя *
                <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} placeholder="Имя" className="mt-2 min-h-12 w-full rounded-xl border border-[#56313B] bg-[#160D11] px-4 text-base text-white outline-none focus:border-[#C04A60]" />
              </label>
              <label className="mt-3 block text-xs font-semibold text-[#D8C8C4]">Телефон *
                <input value={phone} onChange={(e) => setPhone(e.target.value)} required type="tel" placeholder="+7 900 000-00-00" className="mt-2 min-h-12 w-full rounded-xl border border-[#56313B] bg-[#160D11] px-4 text-base text-white outline-none focus:border-[#C04A60]" />
              </label>
              <label className="mt-4 flex items-start gap-3 text-xs leading-5 text-[#C7B6B2]">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-4 w-4 accent-[#B23C55]" />
                <span>Согласен(на) на обработку персональных данных для ответа на мой запрос. Политика конфиденциальности должна быть опубликована владельцем сайта до запуска формы.</span>
              </label>
            </section>

            {error && <p role="alert" className="rounded-xl border border-red-400/40 bg-red-950/50 p-3 text-sm text-red-200">{error}</p>}
            <button type="submit" disabled={phase === "sending"} className="min-h-14 w-full rounded-2xl bg-gradient-to-r from-[#9E3048] to-[#C04A60] px-6 py-4 text-sm font-extrabold text-white shadow-lg disabled:cursor-wait disabled:opacity-60">
              {phase === "sending" ? "Отправляем заявку…" : "Отправить заявку"}
            </button>
            <p className="px-2 text-center text-[11px] leading-5 text-[#A99591]">Отправка заявки не означает, что технология подходит автомобилю или гарантирует определённый результат. Применимость определяет специалист.</p>
          </form>
        )}
        <footer className="mt-6 flex flex-wrap justify-center gap-4 pb-4 text-xs text-[#BDAAA6]">
          <a href="tel:+79200336333">+7 (920) 033-63-33</a>
          <a href="tel:+78314236077">423-60-77</a>
          <Link href="/franchize/technoliga/landing">О технологии</Link>
        </footer>
      </div>
    </main>
  );
}
