"use client";

import type { ArrayFieldClientProps } from "payload";

import { FieldDescription, FieldError, FieldLabel, useField, useForm } from "@payloadcms/ui";
import { type HomeSectionKey, homeSections } from "@repo/schema/content/home-sections";
import { useEffect, useRef, useState } from "react";

import { moveMessage } from "./_section-move.util";
import { HeroRow, SectionRow } from "./_section-row.comp.client";

/**
 * React takes the row out of the page and puts it back at its new place, so its button can lose the focus. It gets the
 * focus back, and a person can press the same button again.
 */
function useFocusAfterMove(rows: unknown) {
  const pressed = useRef<Element | null>(null);

  useEffect(() => {
    if (pressed.current instanceof HTMLElement && document.activeElement !== pressed.current) pressed.current.focus();
    pressed.current = null;
  }, [rows]);

  return () => { pressed.current = document.activeElement?.closest(".section-list__moves button") ?? null; };
}

/**
 * The closed list of the home page: staff order, shape and hide its sections, and never add or remove one. The first
 * section stands above them in the same list, because it has a shape too, but no other place.
 */
export function SectionList({ field, path: pathFromProps, readOnly }: ArrayFieldClientProps) {
  const { disabled, errorMessage, path, rows = [], showError } = useField({ hasRows: true, potentiallyStalePath: pathFromProps });
  const { getDataByPath, moveFieldRow } = useForm();
  const [message, setMessage] = useState("");
  const keepFocus = useFocusAfterMove(rows);
  const isLocked = Boolean(readOnly || field.admin?.readOnly || disabled);

  const move = (from: number, to: number) => {
    const key = getDataByPath<HomeSectionKey>(`${path}.${from}.key`);

    keepFocus();
    moveFieldRow({ moveFromIndex: from, moveToIndex: to, path });
    setMessage(moveMessage({ label: homeSections[key].label, rowCount: rows.length, to }));
  };

  return (
    <div className="field-type section-list">
      <FieldLabel label={field.label} path={path} />
      {showError && <FieldError message={errorMessage} path={path} showError />}
      <FieldDescription description={field.admin?.description} path={path} />
      <ol className="section-list__rows">
        <HeroRow isLocked={isLocked} />
        {rows.map(({ id }, index) => (
          <SectionRow
            isFirst={index === 0}
            isLast={index === rows.length - 1}
            isLocked={isLocked}
            key={id}
            onMove={(step) => { move(index, index + step); }}
            path={`${path}.${index}`}
          />
        ))}
      </ol>
      <p aria-live="polite" className="section-list__which">{message}</p>
    </div>
  );
}
