import {
  afterAll,
  describe,
  expect,
  mock,
  test
} from "bun:test";

type ReviewSubmission = {
  body: string
  customer: string | number
  product: string | number
  rating: number
  title?: string | null
};

let submittedInput: ReviewSubmission | undefined;
let submittedOptions: unknown;
const submitReview = mock(async (
  input: ReviewSubmission,
  options?: unknown
) => {
  submittedInput = input;
  submittedOptions = options;
  return {
    body: "کیفیت خوبی دارد.",
    id: 3,
    rating: 5,
    reviewer: { displayName: "مریم", id: 12, },
    title: null,
    verifiedPurchase: true,
  };
});

mock.module(
  "./lib/cms", () => ({ cms: { operations: { reviews: { submit: submitReview, }, }, }, })
);

describe(
  "review API boundary", () => {
    afterAll(() => {
      mock.restore();
    });

    test(
      "injects the signed-in customer into the CMS review submission", async () => {
        const [
          { rpcHandler, },
          { signSession, }
        ] = await Promise.all([
          import("./rpc"),
          import("./lib/session")
        ]);
        const token = signSession({
          displayName: "مریم",
          phone: "+989121234567",
          userId: 12,
        });
        const { matched, response, } = await rpcHandler.handle(
          new Request(
            "http://localhost/rpc/products/8/reviews", {
              body: JSON.stringify({
                body: "کیفیت خوبی دارد.",
                rating: 5,
              }),
              headers: {
                "content-type": "application/json",
                cookie: `nexload_session=${token}`,
              },
              method: "POST",
            }
          ), {
            context: {},
            prefix: "/rpc",
          }
        );

        expect(matched).toBe(true);
        expect(response).toBeDefined();
        if (!response) throw new Error("Expected the review route to return a response.");
        expect(response.status).toBe(200);
        expect(submitReview).toHaveBeenCalledTimes(1);
        expect(submittedInput).toEqual({
          body: "کیفیت خوبی دارد.",
          customer: 12,
          product: "8",
          rating: 5,
          title: undefined,
        });
        expect(submittedOptions).toEqual({ headers: expect.objectContaining({ "x-customer-id": "12", }), });
      }
    );
  }
);
