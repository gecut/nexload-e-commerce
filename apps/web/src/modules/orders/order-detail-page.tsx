"use client";

import { Alert, AlertDialog, Button, Card, Label, TextArea, TextField } from "@heroui/react";
import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { CheckCircle as CheckIcon } from "@solar-icons/react-perf/category/ui/Linear";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { AccountAsyncState, AccountSurface, StatusChip } from "@/modules/profile";
import { api, readableApiError } from "@/shared/lib/api.client";
import { formatMoney, formatNumber } from "@/shared/lib/format";

import { RefundDestinationForm } from "./_refund-destination-form";
import { RefundList } from "./_refund-list";
import { orderStatusLabels } from "./order-status";


type Order = Awaited<ReturnType<typeof api.orders.detail>>;

function statusColor(status: keyof typeof orderStatusLabels): "danger" | "default" | "success" | "warning" {
  if (status === "paid" || status === "delivered") return "success";
  if (status === "cancelled" || status === "expired") return "danger";
  if (status === "pending-payment") return "warning";

  return "default";
}

export function OrderDetailPage({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const paymentKey = useRef<string | null>(null);

  const refresh = useCallback(async () => {
    try { setOrder(await api.orders.detail({ orderId })); setMessage(null); }
    catch (error) { setMessage(readableApiError(error)); }
  }, [orderId]);

  useEffect(() => { let active = true; void api.orders.detail({ orderId }).then((next) => { if (active) setOrder(next); }).catch((error) => { if (active) setMessage(readableApiError(error)); });

 return () => { active = false; }; }, [orderId]);

  async function pay() {
    if (!order) return;
    setPending(true); setMessage(null);
    try { paymentKey.current ??= crypto.randomUUID(); const attempt = await api.payments.createAttempt({ idempotencyKey: paymentKey.current, orderId: order.id }); window.location.assign(attempt.redirectUrl); }
    catch (error) { setMessage(readableApiError(error)); setPending(false); }
  }

  async function cancel() {
    if (!order) return;
    setPending(true); setMessage(null);
    try { await api.orders.cancel({ orderId: order.id, reason }); setReason(""); setCancelOpen(false); await refresh(); setMessage("سفارش لغو شد و موجودی اقلام بازگردانده شد."); }
    catch (error) { setMessage(readableApiError(error)); }
    finally { setPending(false); }
  }

  if (!order) return <AccountAsyncState message={message} />;

  return <div className="grid gap-6"><Link className="inline-flex items-center gap-2 text-sm font-bold text-accent" href="/profile/orders"><ArrowLeftIcon className="size-4 rotate-180" />بازگشت به سفارش‌ها</Link><header className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs text-muted">شماره سفارش</p><h1 className="mt-1 text-2xl font-black md:text-3xl" dir="ltr">#{String(order.id)}</h1></div><StatusChip status={statusColor(order.status)}>{orderStatusLabels[order.status]}</StatusChip></header><div className="grid items-start gap-5 xl:grid-cols-[1.25fr_.75fr]"><section><h2 className="text-lg font-black">اقلام سفارش</h2><ul className="mt-4 grid gap-3">{order.items.map((item) => <li key={String(item.id)}><AccountSurface><Card.Content className="grid gap-3 sm:grid-cols-[1fr_auto]"><div><Link className="font-black hover:text-accent" href={`/shop/${item.productSnapshot.slug}`}>{item.productSnapshot.title}</Link><p className="mt-1 text-xs text-muted">{item.productSnapshot.variantTitle} · {item.productSnapshot.sku}</p></div><div className="sm:text-end"><p className="font-black">{formatMoney(item.lineTotal)}</p><p className="mt-1 text-xs text-muted">{formatNumber(item.quantity)} × {formatMoney(item.unitPrice)}</p></div>{item.pricingSnapshot.source === "tier" ? <StatusChip status="success">قیمت تعدادی اعمال شده</StatusChip> : null}</Card.Content></AccountSurface></li>)}</ul></section><aside className="grid gap-4"><AccountSurface><Card.Header><Card.Title>خلاصه پرداخت</Card.Title></Card.Header><Card.Content className="grid gap-3 text-sm"><div className="flex justify-between"><span className="text-muted">مبلغ نهایی</span><strong>{formatMoney(order.finalAmount)}</strong></div>{order.discountSnapshot ? <div className="flex justify-between text-success-soft-foreground"><span>تخفیف ({order.discountSnapshot.code})</span><strong>{formatMoney(order.discountSnapshot.amount ?? 0)}</strong></div> : null}</Card.Content><Card.Footer>{order.availableActions.includes("pay") ? <Button className="w-full" isDisabled={pending} onPress={() => void pay()} variant="primary">{pending ? "در حال انتقال…" : "پرداخت سفارش"}</Button> : <div className="flex items-center gap-2 text-sm text-muted"><CheckIcon className="size-5 text-success-soft-foreground" />این سفارش نیاز به پرداخت ندارد.</div>}</Card.Footer></AccountSurface><RefundList refunds={order.refunds} />{order.availableActions.includes("submit-refund-destination") ? <RefundDestinationForm onSubmitted={refresh} orderId={order.id} refunds={order.refunds} /> : null}<AccountSurface><Card.Header><Card.Title>نشانی تحویل</Card.Title></Card.Header><Card.Content><p className="font-bold">{order.address.receiverName}</p><p className="mt-2 text-sm leading-7 text-muted">{order.address.province}، {order.address.city}، {order.address.fullAddress}</p><p className="mt-2 text-xs text-muted" dir="ltr">{order.address.phone} · {order.address.postalCode}</p></Card.Content></AccountSurface>{order.availableActions.includes("cancel") ? <Button className="w-full" onPress={() => setCancelOpen(true)} variant="danger">لغو سفارش</Button> : null}</aside></div>{message ? <Alert status="default"><Alert.Content><Alert.Description>{message}</Alert.Description></Alert.Content></Alert> : null}<AlertDialog.Backdrop isDismissable={false} isKeyboardDismissDisabled isOpen={cancelOpen} onOpenChange={setCancelOpen}><AlertDialog.Container><AlertDialog.Dialog className="sm:max-w-md"><AlertDialog.Header><AlertDialog.Icon status="danger" /><AlertDialog.Heading>لغو این سفارش؟</AlertDialog.Heading></AlertDialog.Header><AlertDialog.Body><p className="text-sm leading-7 text-muted">با تأیید شما، سفارش لغو و موجودی اقلام بازگردانده می‌شود.</p><TextField className="mt-4" isRequired name="reason"><Label>دلیل لغو</Label><TextArea className="min-h-24" maxLength={500} minLength={3} onChange={(event) => setReason(event.target.value)} value={reason} /></TextField></AlertDialog.Body><AlertDialog.Footer><Button slot="close" variant="tertiary">انصراف</Button><Button isDisabled={pending || reason.trim().length < 3} onPress={() => void cancel()} variant="danger">{pending ? "در حال ثبت…" : "ثبت لغو سفارش"}</Button></AlertDialog.Footer><AlertDialog.CloseTrigger /></AlertDialog.Dialog></AlertDialog.Container></AlertDialog.Backdrop></div>;
}
