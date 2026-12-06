import Script from "next/script";
import TechnoligaIntakeForm from "./TechnoligaIntakeForm";

export const metadata = {
  title: "Подбор ГТМ-обработки автомобиля · ООО «Технолига»",
  description: "Оставьте данные автомобиля и симптомы для предварительной консультации по применимости ГТМ-технологии.",
  robots: { index: false, follow: false },
};

export default function TechnoligaAppPage() {
  return (
    <>
      <Script src="https://telegram.org/js/telegram-web-app.js" strategy="beforeInteractive" />
      <TechnoligaIntakeForm />
    </>
  );
}
