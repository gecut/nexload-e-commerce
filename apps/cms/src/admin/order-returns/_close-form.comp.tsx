"use client";

import type { StaffReturnView } from "@repo/contracts/cms";

import { orderReturnBounds } from "@repo/schema/returns/labels";
import { useEffect, useId } from "react";

import type { PanelBlock } from "@/shared/ui/panel-block.hook";

import { formatToman } from "@/shared/lib/staff-format.util";
import { parseTypedToman } from "@/shared/lib/typed-toman.util";
import { PanelButton } from "@/shared/ui/panel-button.comp";
import { PanelReasonField } from "@/shared/ui/panel-reason-field.comp";
import { PanelTextField } from "@/shared/ui/panel-text-field.comp";
import { SummaryList } from "@/shared/ui/summary-list.comp";

import type { CloseErrors, CloseFields } from "./_close-check.util";

const REFERENCE_LENGTH = 100;

type MoneyFieldsProps = {
  busy: boolean;
  errors: CloseErrors;
  fields: CloseFields;
  line: StaffReturnView["line"];
  onChange: (field: keyof CloseFields, text: string) => void;
  onClose: () => void;
  refundableAmount: number;
};

/** The amount as it would be stored, or nothing while the text is no amount. */
function amountReading(typed: string): string {
  const amount = parseTypedToman(typed);

  return amount !== null && amount > 0 ? `مبلغی که ثبت می‌شود: ${formatToman(amount)}` : "";
}

/** The transfer that an admin already made in the bank. */
const MoneyFields = ({ busy, errors, fields, line, onChange, onClose, refundableAmount }: MoneyFieldsProps) => {
  const id = useId();

  // The button that opened the boxes is gone, and the keyboard would start at the top of the page again.
  useEffect(() => document.getElementById(`${id}-amount`)?.focus(), [id]);

  return (
    <div aria-labelledby={`${id}-title`} className="panel-block" role="group">
      <h3 className="panel-card__subtitle" id={`${id}-title`}>پولی که واریز کرده‌اید</h3>
      <SummaryList
        rows={[
          { label: "قیمت هر عدد در سفارش", value: formatToman(line.unitPrice) },
          { label: "بیشترین مبلغ قابل بازگشت", value: formatToman(refundableAmount) },
        ]}
      />
      <PanelTextField
        busy={busy}
        error={errors.amount ?? null}
        id={`${id}-amount`}
        label="مبلغ واریز به تومان"
        onChange={(text) => {
          onChange("amount", text);
        }}
        reading={amountReading(fields.amount)}
        value={fields.amount}
      />
      <PanelTextField
        busy={busy}
        error={errors.reference ?? null}
        id={`${id}-reference`}
        label="شماره پیگیری واریز"
        maxLength={REFERENCE_LENGTH}
        onChange={(text) => {
          onChange("reference", text);
        }}
        value={fields.reference}
      />
      <PanelTextField
        busy={busy}
        error={errors.date ?? null}
        help="اگر خالی بماند، تاریخ امروز ثبت می‌شود."
        id={`${id}-date`}
        label="تاریخ واریز"
        onChange={(text) => {
          onChange("date", text);
        }}
        value={fields.date}
      />
      <div className="panel-actions">
        <PanelButton disabled={busy} kind="quiet" onClick={onClose} sendsNothing>پولی واریز نکرده‌ام</PanelButton>
      </div>
    </div>
  );
};

type CloseFormProps = Omit<MoneyFieldsProps, "onClose"> & {
  /** From `usePanelBlock` of the panel: the boxes of the money. */
  money: PanelBlock;
};

/** What the end of an approved request needs: the outcome, and the money when some went back. */
export function CloseForm({ money, ...boxes }: CloseFormProps) {
  const { busy, errors, fields, onChange, refundableAmount } = boxes;
  const { close, isOpen, open, opener } = money;
  const id = useId();

  return (
    <>
      <PanelReasonField
        busy={busy}
        id={id}
        isMissing={errors.outcome !== undefined}
        label="نتیجه (مشتری این متن را می‌بیند)"
        maxLength={orderReturnBounds.outcome.maxLength}
        missing={errors.outcome}
        onChange={(text) => {
          onChange("outcome", text);
        }}
        value={fields.outcome}
      />
      <p className="panel-note">
        با بستن درخواست هیچ پولی جابه‌جا نمی‌شود و موجودی کالا هم عوض نمی‌شود. اگر پول مشتری باید برگردد، اول آن را در بانک
        واریز کنید و بعد این‌جا ثبت کنید.
      </p>
      {refundableAmount === 0 && <p className="panel-note">این سفارش پول قابل بازگشتی ندارد.</p>}
      {isOpen && <MoneyFields {...boxes} onClose={close} />}
      {refundableAmount > 0 && !isOpen && (
        <div className="panel-actions">
          <PanelButton disabled={busy} kind="quiet" onClick={open} ref={opener} sendsNothing>
            پول را واریز کرده‌ام
          </PanelButton>
        </div>
      )}
      <p className="panel-note">بعد از بستن، دیگر نمی‌توانید چیزی را تغییر دهید.</p>
    </>
  );
}
