/**
 * The 28 states and 8 union territories of India, for address forms. Values are
 * the names sent to the API (Address.state is free text in the M2 contract), so
 * keep the spelling stable.
 */
export const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
] as const;

export const INDIAN_UNION_TERRITORIES = [
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
] as const;

export type IndianState =
  (typeof INDIAN_STATES)[number] | (typeof INDIAN_UNION_TERRITORIES)[number];

export const INDIAN_STATES_AND_UTS: readonly IndianState[] = [
  ...INDIAN_STATES,
  ...INDIAN_UNION_TERRITORIES,
];

export function isIndianState(value: string): value is IndianState {
  return (INDIAN_STATES_AND_UTS as readonly string[]).includes(value);
}
