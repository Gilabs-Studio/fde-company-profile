import * as React from "react";

const WHATSAPP_SUPPORT_NUMBER = "6281367954062";
const WHATSAPP_DISPLAY_NUMBER = "+62 813-6795-4062";

export interface WhatsAppSupportFabProps {
  context?: "consultation" | "request";
  message?: string;
}

/**
 * Circular floating WhatsApp help button (+62 813-6795-4062) with a hover/focus tooltip,
 * displayed on consultation and request pages so clients can ask questions directly.
 */
export function WhatsAppSupportFab({
  context = "request",
  message,
}: WhatsAppSupportFabProps) {
  const tooltipId = React.useId();

  const defaultMessage =
    context === "consultation"
      ? "Halo Tim GiLabs, saya ingin bertanya terkait pengisian konsultasi proyek di portal."
      : "Halo Tim GiLabs, saya ingin bertanya terkait pengisian request proyek di portal.";

  const tooltipTitle =
    context === "consultation"
      ? "Bingung isi konsultasi? Chat WhatsApp"
      : "Ada yang kurang jelas? Chat WhatsApp";

  const finalMessage = message?.trim() || defaultMessage;
  const href = `https://wa.me/${WHATSAPP_SUPPORT_NUMBER}?text=${encodeURIComponent(
    finalMessage
  )}`;

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40 group flex items-center">
      <div
        id={tooltipId}
        role="tooltip"
        className="pointer-events-none hidden sm:block absolute right-full mr-3 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-lg border border-border bg-surface-raised px-3 py-2 text-xs shadow-md opacity-0 translate-x-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 group-focus-within:opacity-100 group-focus-within:translate-x-0"
      >
        <div className="font-medium text-text leading-snug">{tooltipTitle}</div>
        <div className="text-text-muted tabular-nums leading-snug">
          {WHATSAPP_DISPLAY_NUMBER}
        </div>
      </div>

      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Tanya lewat WhatsApp (${WHATSAPP_DISPLAY_NUMBER})`}
        aria-describedby={tooltipId}
        className="inline-flex items-center justify-center h-12 w-12 sm:h-14 sm:w-14 rounded-full bg-success text-success-foreground shadow-lg ring-1 ring-border/20 transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 active:translate-y-0 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface cursor-pointer"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-6 w-6 sm:h-7 sm:w-7 fill-current"
          aria-hidden="true"
        >
          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2m5.81 13.97c-.24.69-1.42 1.32-1.97 1.4-.5.07-1.15.1-1.85-.12-.43-.14-.98-.32-1.68-.62-2.96-1.28-4.89-4.26-5.04-4.46-.15-.2-1.21-1.61-1.21-3.07 0-1.46.77-2.18 1.04-2.48.27-.3.59-.37.79-.37.2 0 .4 0 .57.01.18.01.43-.07.67.51.24.59.84 2.05.91 2.2.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.3.76 1.26 1.64 2.04 1.13 1 2.08 1.31 2.38 1.46.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.73.82 2.03.97.3.15.49.22.57.34.07.13.07.72-.17 1.41" />
        </svg>
      </a>
    </div>
  );
}
