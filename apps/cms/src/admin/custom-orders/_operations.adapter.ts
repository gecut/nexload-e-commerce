import { cmsOperations } from "@repo/contracts/cms";

import { UnsentError } from "@/shared/lib/unsent.errors";
import { createOperationsClient } from "@nexload-sdk/payload-operations/client";

/** Calls the CMS custom-order operations from the admin panel with the staff session cookie of this origin. */
export function customOrderOperationsClient() {
  return createOperationsClient({
    basePath: "/commerce",
    baseURL: `${window.location.origin}/api`,
    operations: cmsOperations,
  });
}

type CustomOrdersClient = ReturnType<typeof customOrderOperationsClient>["customOrders"];
type InputOf<Name extends keyof CustomOrdersClient> = Parameters<CustomOrdersClient[Name]>[0];

/** Takes a custom order one step forward; only a shipping brings a tracking code. */
export const moveCustomOrder = (input: InputOf<"transition">) => customOrderOperationsClient().customOrders.transition(input);

export const cancelCustomOrder = (input: InputOf<"cancel">) => customOrderOperationsClient().customOrders.cancel(input);

/** Before the shipping it only saves the code; after it, it corrects the one that the customer has. */
export const saveTrackingCode = (input: InputOf<"setTrackingCode">) => customOrderOperationsClient().customOrders.setTrackingCode(input);

export const addAdjustment = (input: InputOf<"addAdjustment">) => customOrderOperationsClient().customOrders.addAdjustment(input);

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";

      resolve(dataUrl.slice(dataUrl.indexOf(",") + 1));
    };
    reader.onerror = () => {
      reject(new UnsentError("این فایل خوانده نشد. دوباره انتخابش کنید.", { cause: reader.error }));
    };
    reader.readAsDataURL(file);
  });
}

type ReplaceArtworkInput = Pick<InputOf<"replaceFile">, "customOrderId" | "fileId" | "reason"> & {
  file: File;
  placementCode: string;
};

/** Sends the new file in the place of `fileId`. The old one stays among the earlier files. */
export async function replaceArtwork({ file, placementCode, ...input }: ReplaceArtworkInput) {
  const contentBase64 = await readFileAsBase64(file);

  return customOrderOperationsClient().customOrders.replaceFile({
    ...input,
    file: { contentBase64, filename: file.name, placementCode },
  });
}
