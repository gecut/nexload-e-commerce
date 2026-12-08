import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "store_settings" ADD COLUMN "product_page_purchase_notes" varchar;
  ALTER TABLE "store_settings" ADD COLUMN "product_page_care_guide" varchar;`)

  // Backfill: the copy the product page shipped hardcoded until now, so a saved store keeps showing it.
  const purchaseNotes = [
    'ارسال به سراسر کشور با پست پیشتاز، تیپاکس یا پیک',
    'بسته‌بندی در جعبه محافظ ضدضربه',
    '۷ روز ضمانت بازگشت',
    'ضمانت اصالت کالا',
    'پرداخت امن با کارت‌های شتاب',
  ].join('\n')
  const careGuide = [
    'سگک یا بند تنظیم پشت کلاه، آن را برای دور سر ۵۴ تا ۶۲ سانتی‌متر اندازه می‌کند.',
    'برای ماندگاری فرم نقاب و دوخت گلدوزی، کلاه را با آب ولرم (کمتر از ۳۰ درجه) و ابر نرم بشویید و در ماشین لباسشویی نگذارید.',
    'اگر کلاه خیس شد، داخل آن را با حوله نرم پر کنید تا بدون تغییر فرم خشک شود.',
  ].join('\n')
  await db.execute(sql`
   UPDATE "store_settings" SET "product_page_purchase_notes" = ${purchaseNotes}, "product_page_care_guide" = ${careGuide}
   WHERE "product_page_purchase_notes" IS NULL AND "product_page_care_guide" IS NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "store_settings" DROP COLUMN "product_page_purchase_notes";
  ALTER TABLE "store_settings" DROP COLUMN "product_page_care_guide";`)
}
