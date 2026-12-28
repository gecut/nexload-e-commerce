import type { StaffReturnView } from "@repo/contracts/cms";

import { formatStaffNumber } from "@/shared/lib/staff-format.util";

import type { ReturnPhotoUrls } from "./_photos.hook";

type PhotoProps = { name: string; url: string | null | undefined };

/** The box has its size from the start, so nothing moves when the photo comes. */
const Photo = ({ name, url }: PhotoProps) => {
  if (url === undefined) return <p className="panel-note">کمی صبر کنید…</p>;
  if (url === null) return <p className="panel-note">این عکس خوانده نشد. صفحه را دوباره باز کنید.</p>;

  return (
    <a href={url} rel="noreferrer" target="_blank" title="دیدن در اندازه بزرگ">
      {/* A private photo in the memory of this tab: there is nothing for `next/image` to optimize or cache. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img alt={name} src={url} />
    </a>
  );
};

type ReturnPhotosProps = { photoIds: StaffReturnView["request"]["photoIds"]; urls: ReturnPhotoUrls };

/** The photos that the customer sent with the request. */
export function ReturnPhotos({ photoIds, urls }: ReturnPhotosProps) {
  if (photoIds.length === 0) return <p className="panel-note">مشتری عکسی نفرستاده است.</p>;

  return (
    <ul className="return-photos">
      {photoIds.map((photoId, index) => (
        <li key={photoId}><Photo name={`عکس ${formatStaffNumber(index + 1)} از مشتری`} url={urls[photoId]} /></li>
      ))}
    </ul>
  );
}
