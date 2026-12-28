"use client";

import { Button } from "@heroui/react";
import { ArrowRight } from "@solar-icons/react-perf/category/arrows/Linear";
import { Printer } from "@solar-icons/react-perf/category/devices/Linear";

import { LinkButton } from "@/shared/ui";

/** The way back and the print button of the receipt page. The paper shows neither. */
export function ReceiptActions({ orderHref }: { orderHref: string }) {
  return (
    <nav
      aria-label="فاکتور"
      className="flex flex-wrap items-center justify-between gap-3 print:hidden"
    >
      <LinkButton href={orderHref} variant="ghost">
        <ArrowRight aria-hidden="true" className="size-5" />
        بازگشت به سفارش
      </LinkButton>
      <Button onPress={() => window.print()} variant="primary">
        <Printer aria-hidden="true" className="size-5" />
        چاپ
      </Button>
    </nav>
  );
}
