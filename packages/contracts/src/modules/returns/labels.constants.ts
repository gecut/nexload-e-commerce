/**
 * Browser-safe words and limits of a return request. The full contracts pull in the entity's Payload field factories,
 * so client components import from this entry instead.
 */
export {
  orderReturnBounds,
  type ReturnReason,
  returnReasonLabels,
  returnReasons,
  type ReturnStatus,
  returnStatuses,
  returnStatusLabels
} from "@repo/schema/returns/labels";
