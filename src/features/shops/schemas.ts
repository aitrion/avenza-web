import { z } from "zod";

import { pinCodeSchema } from "@/validations/common";

export const pinCodeFormSchema = z.object({
  pinCode: pinCodeSchema,
});
export type PinCodeFormValues = z.infer<typeof pinCodeFormSchema>;
