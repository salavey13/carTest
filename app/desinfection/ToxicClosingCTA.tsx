import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { DesinfectionTelegramCta } from "./DesinfectionTelegramCta";
import CrewLeadModal from "../franchize/components/CrewLeadModal";

/** Same lead capture engine used by the crew landings; no parallel contact form. */
export function ToxicClosingCTA({ title="Проблема есть?", description="Выберите услугу, уточните детали и обсудите удобное время." }: {title?:string;description?:string}) {
  return <>
    <section className="toxic-cta" aria-label="Связаться с командой">
      <div className="toxic-cta-inner">
        <div><p>☣ / ОПЕРАЦИЯ ЧИСТО</p><h2>{title}</h2><p>{description}</p></div>
        <div className="flex flex-wrap gap-3">
          <button type="button" data-lead-modal-open className="toxic-btn">Оставить заявку <ArrowUpRight size={20}/></button>
          <Link href="/franchize/desinfection?mode=service" className="toxic-btn secondary">Каталог и расчёт <ArrowUpRight size={20}/></Link>
          <DesinfectionTelegramCta className="toxic-acid inline-flex items-center gap-2">Открыть Telegram <ArrowUpRight size={18}/></DesinfectionTelegramCta>
        </div>
      </div>
    </section>
    <CrewLeadModal slug="desinfection" name="ЧИСТО." accent="#e2fa00" accentSoft="#f1ff77" landingPath="/desinfection" copy={{eyebrow:"ОПЕРАЦИЯ ЧИСТО",title:"Обсудить обработку",description:"Оставьте контакты — команда уточнит детали.",successTitle:"Обращение принято",successMessage:"Детали можно уточнить с командой.",submitLabel:"Отправить",consentLabel:"Соглашаюсь на обработку персональных данных для ответа на обращение",telegramHint:"После отправки специалист уточнит детали обращения."}}/>
  </>;
}
