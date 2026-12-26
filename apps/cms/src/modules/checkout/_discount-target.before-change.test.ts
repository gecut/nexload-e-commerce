import assert from "node:assert/strict";
import test from "node:test";

import { validateDiscountTargetChange } from "./_discount-target.before-change";

const UNSUITABLE = "این مورد برای این کد تخفیف قابل انتخاب نیست. آن را بردارید و مورد دیگری انتخاب کنید.";
const UNSAVED_CHOICE = "انتخاب تازه شما برای کالاهای این کد هنوز ذخیره نشده است. اول کد را ذخیره کنید، بعد کالا یا دسته‌بندی را اضافه کنید.";

/** Adds a product to a code with this scope, and gives back how the code was read. */
async function addProduct(scope: string) {
  const reads: Record<string, unknown>[] = [];
  const req = {
    payload: {
      findByID: (read: Record<string, unknown>) => {
        reads.push(read);

        return Promise.resolve({ id: 7, scope });
      },
    },
    user: null,
  };

  await validateDiscountTargetChange("products")({
    data: { discount: 7, product: 3 },
    operation: "create",
    req,
  } as never);

  return reads;
}

test("the code of a new target is read without its tables", async () => {
  const [read, ...others] = await addProduct("products");

  assert.deepEqual(others, []);
  assert.equal(read?.collection, "discounts");
  assert.equal(read.id, 7);
  assert.equal(read.joins, false);
});

test("a product is refused for a code that runs for all goods or for categories", async () => {
  await assert.rejects(addProduct("all"), { message: UNSAVED_CHOICE });
  await assert.rejects(addProduct("categories"), { message: UNSAVED_CHOICE });
});

test("a target keeps its code and its product", async () => {
  const change = (data: object) => validateDiscountTargetChange("products")({
    data,
    operation: "update",
    originalDoc: { discount: 7, product: 3 },
    req: {},
  } as never);

  await assert.rejects(async () => { await change({ product: 4 }); }, { message: UNSUITABLE });
  await assert.rejects(async () => { await change({ discount: 8 }); }, { message: UNSUITABLE });
});
