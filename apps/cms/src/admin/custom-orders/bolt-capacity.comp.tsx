"use client";

import { useFormFields } from "@payloadcms/ui";
import { boltCapacity, CustomOrderPricingError } from "@repo/schema/custom-orders/pricing";
import { useEffect, useMemo, useState } from "react";

import { formatNumber } from "@nexload-sdk/persian/digits";

type FabricSummary = {
  boltLengthCm: number;
  id: number | string;
  title: string;
};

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

function formatCapacity(boltLengthCm: number, consumptionCm: unknown): string {
  if (typeof consumptionCm !== "number" || !Number.isSafeInteger(consumptionCm) || consumptionCm < 1) {
    return "ابتدا مصرف پارچه معتبر وارد کنید.";
  }

  try {
    const capacity = boltCapacity(boltLengthCm, consumptionCm);

    return `${formatNumber(capacity)} عدد در هر طاقه`;
  } catch (error) {
    if (error instanceof CustomOrderPricingError && error.code === "INVALID_CAPACITY") {
      return "۰ (نامعتبر — طول طاقه کمتر از مصرف مدل است)";
    }

    return "نامشخص";
  }
}

export const BoltCapacityField = () => {
  const consumptionCm = useFormFields(([fields]) => fields.consumptionCm?.value);
  const allowedFabricsValue = useFormFields(([fields]) => fields.allowedFabrics?.value);

  const fabricIds = useMemo(() => extractFabricIds(allowedFabricsValue), [allowedFabricsValue]);
  const fabricKey = fabricIds.map(String).join(",");

  const [loaded, setLoaded] = useState<{ docs: FabricSummary[]; key: string }>({ docs: [], key: "" });
  const loading = fabricKey !== "" && loaded.key !== fabricKey;
  const fabrics = loaded.key === fabricKey ? loaded.docs : [];

  useEffect(() => {
    if (fabricKey === "") return;

    let active = true;
    const params = new URLSearchParams({ depth: "0", limit: "100" });

    for (const [index, id] of fabricKey.split(",").entries()) {
      params.set(`where[id][in][${index}]`, id);
    }

    void fetch(`/api/fabrics?${params.toString()}`, { credentials: "include" })
      .then(async (response) => {
        if (!response.ok) return [];
        const body = (await response.json()) as { docs?: FabricSummary[] };

        return Array.isArray(body.docs) ? body.docs : [];
      })
      .catch((): FabricSummary[] => [])
      .then((docs) => {
        if (active) setLoaded({ docs, key: fabricKey });
      });

    return () => {
      active = false;
    };
  }, [fabricKey]);

  return (
    <div className="field-type">
      <div className="field-label">ظرفیت هر طاقه برای پارچه‌های مجاز</div>
      {fabricIds.length === 0 ? (
        <p>پارچه‌ای انتخاب نشده است.</p>
      ) : loading ? (
        <p>در حال محاسبه…</p>
      ) : (
        <ul>
          {fabrics.map((fabric) => (
            <li key={String(fabric.id)}>
              {fabric.title}: {formatCapacity(fabric.boltLengthCm, consumptionCm)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
