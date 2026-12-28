"use client";

import type { ReactNode } from "react";

import { Button, Card } from "@heroui/react";
import { useEffect, useId, useRef } from "react";

import { StatusMessage } from "@/shared/ui";

import { AccountSurface } from "./surface.comp";

export type SecurityCardProps = {
  actionLabel: string;
  /** The open form; null while the card only shows the current state. */
  children: ReactNode;
  description: ReactNode;
  icon: ReactNode;
  onOpen: () => void;
  /** What the last change did, until the card opens again. */
  successText: null | string;
  title: string;
};

/**
 * One sign-in detail of the account: its state, and the form that changes it in the same card. When the form closes, the
 * focus goes to the result of the change, or back to the button that opened it.
 */
export function SecurityCard({
  actionLabel,
  children,
  description,
  icon,
  onOpen,
  successText,
  title,
}: SecurityCardProps) {
  const isOpen = children !== null;
  const wasOpen = useRef(false);
  const opener = useRef<HTMLButtonElement>(null);
  const resultId = useId();
  const result = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Another card that opens closes this one and holds the focus: the page body holds it only after this form is gone.
    if (wasOpen.current && !isOpen && document.activeElement === document.body)
      (result.current ?? opener.current)?.focus();
    wasOpen.current = isOpen;
  }, [isOpen]);

  return (
    <AccountSurface className="form-card gap-5 p-5 sm:p-6">
      <Card.Header className="flex-row items-start gap-4">
        <span
          aria-hidden="true"
          className="bg-accent/10 text-accent rounded-soft size-control grid shrink-0 place-items-center"
        >
          {icon}
        </span>
        <div className="grid min-w-0 flex-1 gap-1">
          <Card.Title>{title}</Card.Title>
          <div className="type-body text-muted">{description}</div>
        </div>
      </Card.Header>
      <Card.Content className="gap-4">
        {isOpen ? (
          children
        ) : (
          <>
            {successText ? (
              <div
                aria-labelledby={resultId}
                // The focus indicator follows the corners of the message inside.
                className="rounded-soft-lg"
                ref={result}
                role="group"
                tabIndex={-1}
              >
                <StatusMessage isLiveRegion={false} tone="success">
                  <span id={resultId}>{successText}</span>
                </StatusMessage>
              </div>
            ) : null}
            <Button
              className="self-start"
              onPress={onOpen}
              ref={opener}
              variant="secondary"
            >
              {actionLabel}
            </Button>
          </>
        )}
      </Card.Content>
    </AccountSurface>
  );
}
