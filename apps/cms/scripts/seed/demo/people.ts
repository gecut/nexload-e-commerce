/** The customers of the demo shop: invented people. The first four are the ones to sign in with. */
type DemoPerson = {
  address: { addressLine: string; city: string; plaque: string; postalCode: string; province: string }
  firstName: string
  joinedDaysAgo: number
  lastName: string
  phone: string
};

const tehran = { city: "تهران", province: "تهران", } as const;

const buyers: readonly DemoPerson[] = [
  { address: { ...tehran, addressLine: "خیابان ولیعصر، بالاتر از میدان ونک، کوچه سرو", plaque: "۲۴", postalCode: "1435874612", }, firstName: "مریم", joinedDaysAgo: 190, lastName: "رضایی", phone: "+989130000001", },
  { address: { addressLine: "بلوار سجاد، خیابان بهارستان، کوچه یاس", city: "مشهد", plaque: "۱۱", postalCode: "9186743521", province: "خراسان رضوی", }, firstName: "علی", joinedDaysAgo: 176, lastName: "محمدی", phone: "+989120000011", },
  { address: { addressLine: "بلوار چمران، خیابان نیایش، کوچه نارنج", city: "شیراز", plaque: "۷", postalCode: "7184632951", province: "فارس", }, firstName: "سارا", joinedDaysAgo: 151, lastName: "کریمی", phone: "+989350000021", },
  { address: { addressLine: "چهارباغ بالا، خیابان توحید، کوچه سپیدار", city: "اصفهان", plaque: "۳۲", postalCode: "8165742391", province: "اصفهان", }, firstName: "امیر", joinedDaysAgo: 143, lastName: "حسینی", phone: "+989150000031", },
  { address: { addressLine: "خیابان امام، کوچه گلستان", city: "تبریز", plaque: "۱۸", postalCode: "5166614785", province: "آذربایجان شرقی", }, firstName: "نگار", joinedDaysAgo: 120, lastName: "جعفری", phone: "+989130000005", },
  { address: { ...tehran, addressLine: "خیابان شریعتی، نرسیده به پل صدر، کوچه بهار", plaque: "۶۵", postalCode: "1939614782", }, firstName: "حمید", joinedDaysAgo: 104, lastName: "نوری", phone: "+989130000006", },
  { address: { addressLine: "بلوار گیلان، خیابان ۱۸۲", city: "رشت", plaque: "۴۰", postalCode: "4193713579", province: "گیلان", }, firstName: "الهام", joinedDaysAgo: 98, lastName: "پورمحمد", phone: "+989130000007", },
  { address: { addressLine: "کیان‌پارس، خیابان نهم غربی", city: "اهواز", plaque: "۱۲", postalCode: "6155743219", province: "خوزستان", }, firstName: "رضا", joinedDaysAgo: 90, lastName: "موسوی", phone: "+989130000008", },
  { address: { addressLine: "عظیمیه، میدان مهران، کوچه نسترن", city: "کرج", plaque: "۳", postalCode: "3155614723", province: "البرز", }, firstName: "زهرا", joinedDaysAgo: 82, lastName: "قاسمی", phone: "+989130000009", },
  { address: { addressLine: "بلوار امین، کوچه ۲۱", city: "قم", plaque: "۵۶", postalCode: "3715764821", province: "قم", }, firstName: "محسن", joinedDaysAgo: 77, lastName: "اکبری", phone: "+989130000010", },
];

const visitorNames: ReadonlyArray<readonly [firstName: string, lastName: string]> = [
  ["فاطمه", "عباسی"], ["پویا", "شریفی"], ["لیلا", "رستمی"], ["آرش", "کاظمی"], ["مینا", "احمدی"], ["بهنام", "سلطانی"],
  ["شیما", "فرهادی"], ["کیان", "ابراهیمی"], ["نازنین", "مرادی"], ["سعید", "حیدری"], ["پریسا", "نجفی"], ["امید", "یوسفی"],
  ["هانیه", "میرزایی"], ["یاسر", "قربانی"], ["ریحانه", "طاهری"], ["داوود", "بهرامی"], ["ساناز", "صالحی"], ["مجید", "امینی"],
];

/** People who look around and wait for a sold-out product, without an order yet. */
const visitors: readonly DemoPerson[] = visitorNames.map(([firstName, lastName], index) => ({
  address: { ...tehran, addressLine: `خیابان آزادی، کوچه ${lastName}`, plaque: "۱۰", postalCode: "1345678912", },
  firstName,
  joinedDaysAgo: 62 - index * 3,
  lastName,
  phone: `+9891300001${String(index + 1).padStart(2, "0")}`,
}));

export const demoBuyers = buyers;
export const demoVisitors = visitors;
