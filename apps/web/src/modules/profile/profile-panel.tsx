"use client";

import { useEffect, useState } from "react";

import { api, readableApiError } from "@/shared/lib/api.client";

type Address = Awaited<ReturnType<typeof api.customers.listAddresses>>[number];
type Order = Awaited<ReturnType<typeof api.orders.list>>["items"][number];
type WishedProduct = Awaited<ReturnType<typeof api.wishlist.list>>[number];

const emptyAddress = {
  city: "",
  fullAddress: "",
  label: "",
  phone: "",
  postalCode: "",
  province: "",
  receiverName: "",
};

export function ProfilePanel() {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [wishlist, setWishlist] = useState<WishedProduct[]>([]);
  const [address, setAddress] = useState(emptyAddress);
  const [message, setMessage] = useState("در حال دریافت اطلاعات…");

  async function refresh() {
    try {
      const [nextAddresses, nextOrders, nextWishlist] = await Promise.all([
        api.customers.listAddresses({}),
        api.orders.list({ page: 1, pageSize: 20 }),
        api.wishlist.list({}),
      ]);
      setAddresses(nextAddresses);
      setOrders(nextOrders.items);
      setWishlist(nextWishlist);
      setMessage("");
    } catch (error) {
      setMessage(readableApiError(error));
    }
  }

  useEffect(() => {
    void Promise.all([
      api.customers.listAddresses({}),
      api.orders.list({ page: 1, pageSize: 20 }),
      api.wishlist.list({}),
    ]).then(([nextAddresses, nextOrders, nextWishlist]) => {
      setAddresses(nextAddresses);
      setOrders(nextOrders.items);
      setWishlist(nextWishlist);
      setMessage("");
    }).catch((error) => setMessage(readableApiError(error)));
  }, []);

  async function createAddress() {
    try {
      await api.customers.createAddress(address);
      setAddress(emptyAddress);
      await refresh();
    } catch (error) {
      setMessage(readableApiError(error));
    }
  }

  return (
    <div className="space-y-10">
      {message ? <p aria-live="polite">{message}</p> : null}
      <section className="space-y-4">
        <h2 className="text-xl font-bold">نشانی‌ها</h2>
        <ul className="grid gap-3 md:grid-cols-2">
          {addresses.map((item) => (
            <li key={String(item.id)} className="rounded-2xl border bg-white p-4">
              <p className="font-semibold">{item.label || item.receiverName}</p>
              <p className="mt-2 text-sm text-zinc-600">{item.province}، {item.city}، {item.fullAddress}</p>
              <div className="mt-3 flex gap-3 text-sm">
                {!item.isDefault ? (
                  <button
                    onClick={() => void api.customers.setDefaultAddress({ addressId: item.id }).then(refresh)}
                    type="button"
                  >
                    انتخاب به‌عنوان پیش‌فرض
                  </button>
                ) : <span>نشانی پیش‌فرض</span>}
                <button
                  className="text-red-700"
                  onClick={() => void api.customers.removeAddress({ addressId: item.id }).then(refresh)}
                  type="button"
                >
                  حذف
                </button>
              </div>
            </li>
          ))}
        </ul>
        <div className="grid gap-3 rounded-2xl border bg-white p-4 sm:grid-cols-2">
          {Object.entries(address).map(([key, value]) => (
            <input
              key={key}
              className="rounded-xl border px-3 py-2"
              onChange={(event) => setAddress((current) => ({
                ...current,
                [key]: event.target.value,
              }))}
              placeholder={{
                city: "شهر",
                fullAddress: "نشانی کامل",
                label: "عنوان نشانی",
                phone: "شماره تماس",
                postalCode: "کد پستی",
                province: "استان",
                receiverName: "نام گیرنده",
              }[key]}
              value={value}
            />
          ))}
          <button
            className="rounded-xl bg-zinc-900 px-4 py-3 text-white sm:col-span-2"
            onClick={() => void createAddress()}
            type="button"
          >
            افزودن نشانی
          </button>
        </div>
      </section>
      <section className="space-y-4">
        <h2 className="text-xl font-bold">سفارش‌ها</h2>
        <ul className="space-y-3">
          {orders.map((order) => (
            <li key={String(order.id)} className="flex justify-between rounded-2xl border bg-white p-4">
              <span>سفارش {String(order.id)}</span>
              <span>{order.finalAmount.toLocaleString("fa-IR")} ریال — {order.status}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="space-y-4">
        <h2 className="text-xl font-bold">علاقه‌مندی‌ها</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {wishlist.map((product) => (
            <li key={String(product.id)} className="rounded-2xl border bg-white p-4">
              {product.title}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
