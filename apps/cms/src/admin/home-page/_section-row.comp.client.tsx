"use client";

import { CheckboxInput, SelectInput, useField } from "@payloadcms/ui";
import {
  heroVariantLabels,
  heroVariants,
  type HomeSectionKey,
  homeSections,
  homeVariantLabels,
} from "@repo/schema/content/home-sections";
import { type ReactNode, useId } from "react";

import { PanelButton } from "@/shared/ui/panel-button.comp";

/** The card of one section. It names its controls for a screen reader, because every card has the same words. */
function Row({ children, name }: { children: ReactNode; name: string }) {
  const nameId = useId();

  return (
    <li>
      <div aria-labelledby={nameId} className="section-list__row" role="group">
        <span className="section-list__name" id={nameId}>{name}</span>
        {children}
      </div>
    </li>
  );
}

type VariantSelectProps = { isLocked: boolean; name: string; options: { label: string; value: string }[]; path: string };

function VariantSelect({ isLocked, name, options, path }: VariantSelectProps) {
  const { setValue, value } = useField<string>({ path });

  return (
    <SelectInput
      isClearable={false}
      label={`شکل ${name}`}
      name={path}
      onChange={(option) => {
        if (!Array.isArray(option)) setValue(option.value);
      }}
      options={options}
      path={path}
      readOnly={isLocked}
      value={value}
    />
  );
}

const heroOptions = heroVariants.map((value) => ({ label: heroVariantLabels[value], value }));

/** The first section. Its field stands off the form, so this row is its only place. */
export function HeroRow({ isLocked }: { isLocked: boolean }) {
  return (
    <Row name="بخش اول">
      <VariantSelect isLocked={isLocked} name="بخش اول" options={heroOptions} path="heroVariant" />
      <span className="section-list__fixed">همیشه اول است و پنهان نمی‌شود.</span>
    </Row>
  );
}

type SectionRowProps = {
  isFirst: boolean;
  isLast: boolean;
  isLocked: boolean;
  onMove: (step: -1 | 1) => void;
  path: string;
};

/** One section: its name, its shape when it has more than one, whether the customer sees it, and its place. */
export function SectionRow({ isFirst, isLast, isLocked, onMove, path }: SectionRowProps) {
  const key = useField<HomeSectionKey>({ path: `${path}.key` }).value;
  const visible = useField<boolean>({ path: `${path}.visible` });
  // For a moment after a move the row of the form can be without its values.
  const section = Object.hasOwn(homeSections, key) ? homeSections[key] : undefined;

  if (!section) return null;
  const which = <span className="section-list__which"> {section.label}</span>;

  return (
    <Row name={section.label}>
      {section.variants.length > 1 && (
        <VariantSelect
          isLocked={isLocked}
          name={section.label}
          options={section.variants.map((value) => ({ label: homeVariantLabels[value], value }))}
          path={`${path}.variant`}
        />
      )}
      <CheckboxInput
        checked={visible.value}
        id={`field-${path.replaceAll(".", "__")}__visible`}
        label="در صفحه اصلی دیده شود"
        name={`${path}.visible`}
        onToggle={() => { visible.setValue(!visible.value); }}
        readOnly={isLocked}
      />
      <div className="section-list__moves">
        <PanelButton disabled={isLocked || isFirst} kind="quiet" onClick={() => { onMove(-1); }}>بالاتر{which}</PanelButton>
        <PanelButton disabled={isLocked || isLast} kind="quiet" onClick={() => { onMove(1); }}>پایین‌تر{which}</PanelButton>
      </div>
    </Row>
  );
}
