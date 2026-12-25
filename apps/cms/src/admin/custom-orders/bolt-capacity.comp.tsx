"use client";

import { useFormFields } from "@payloadcms/ui";
import { boltCapacity, CustomOrderPricingError } from "@repo/schema/custom-orders/pricing";
import { useEffect, useState } from "react";
import { match } from "ts-pattern";

import { formatNumber } from "@nexload-sdk/persian/digits";

type FabricSummary = {
  boltLengthCm: number;
  id: number | string;
  title: string;
};

/** The chosen fabrics, or the reason why they are not there. */
type FabricRead = { fabrics: FabricSummary[]; kind: "read" } | { kind: "failed" } | { kind: "loading" };

const FAILED = "حساب نشد. صفحه را دوباره باز کنید.";

const isLength = (value: unknown): value is number => (
  typeof value === "number" && Number.isSafeInteger(value) && value >= 1
);

function extractFabricIds(value: unknown): (number | string)[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((item) => {
    if (typeof item === "number" || typeof item === "string") return [item];
    if (typeof item === "object" && item !== null && "id" in item) {
      const id = (item as { id: unknown }).id;

      if (typeof id === "number" || typeof id === "string") return [id];
    }

    return [];
  });
}

async function readFabrics(ids: string[]): Promise<FabricRead> {
  const params = new URLSearchParams({ depth: "0", limit: "100" });

  for (const [index, id] of ids.entries()) {
    params.set(`where[id][in][${index}]`, id);
  }

  try {
    const response = await fetch(`/api/fabrics?${params.toString()}`, { credentials: "include" });
    const { docs } = (await response.json()) as { docs?: FabricSummary[] };

    return response.ok && Array.isArray(docs) ? { fabrics: docs, kind: "read" } : { kind: "failed" };
  } catch {
    // The API of the CMS logs its own failure; the panel only says that there is no result.
    return { kind: "failed" };
  }
}

function hatsOfBolt(boltLengthCm: number, consumptionCm: number): string {
  try {
    return `${formatNumber(boltCapacity(boltLengthCm, consumptionCm))} کلاه از هر طاقه`;
  } catch (error) {
    return error instanceof CustomOrderPricingError && error.code === "INVALID_CAPACITY"
      ? "هیچ؛ این طاقه برای یک کلاه هم کافی نیست."
      : FAILED;
  }
}

/** One line on the page of a hat model: how many hats each chosen fabric gives per bolt. It stores nothing. */
export const BoltCapacityField = () => {
  const consumptionCm = useFormFields(([fields]) => fields.consumptionCm?.value);
  const allowedFabrics = useFormFields(([fields]) => fields.allowedFabrics?.value);
  const fabricKey = extractFabricIds(allowedFabrics).join(",");
  const [loaded, setLoaded] = useState<{ key: string; read: FabricRead }>({ key: "", read: { kind: "loading" } });
  const read: FabricRead = loaded.key === fabricKey ? loaded.read : { kind: "loading" };

  useEffect(() => {
    if (fabricKey === "") return;

    let active = true;

    void readFabrics(fabricKey.split(",")).then((next) => {
      if (active) setLoaded({ key: fabricKey, read: next });
    });

    return () => {
      active = false;
    };
  }, [fabricKey]);

  const answer = () => {
    if (fabricKey === "") return <p>اول پارچه‌ها را انتخاب کنید.</p>;
    if (!isLength(consumptionCm)) return <p>اول «پارچه لازم برای هر کلاه» را وارد کنید.</p>;

    return match(read)
      .with({ kind: "loading" }, () => <p>کمی صبر کنید…</p>)
      .with({ kind: "failed" }, () => <p>{FAILED}</p>)
      .with({ kind: "read" }, ({ fabrics }) => (
        <ul>
          {fabrics.map(({ boltLengthCm, id, title }) => (
            <li key={id}>
              {title}: {hatsOfBolt(boltLengthCm, consumptionCm)}
            </li>
          ))}
        </ul>
      ))
      .exhaustive();
  };

  return (
    <div className="field-type bolt-capacity">
      <div className="field-label">از هر طاقه چند کلاه درمی‌آید؟</div>
      {answer()}
    </div>
  );
};
