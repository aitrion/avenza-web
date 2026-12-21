import { FormAlert } from "@/components/forms/form-alert";
import type { Membership } from "@/features/auth/schemas";

import { isShopUsable } from "./shop-status";

/**
 * Shown above every business page while the active shop can't be worked in
 * (D8: suspended, pending setup or outside its validity dates). The API refuses
 * shop requests with shop_inactive / shop_expired meanwhile.
 */
export function ShopAccessBanner({
  membership,
}: {
  membership: Pick<Membership, "shopStatus" | "shopValid">;
}) {
  if (isShopUsable(membership)) return null;
  return (
    <FormAlert tone="error" title="This shop is not active" className="mb-4 sm:mb-6">
      {membership.shopStatus === "suspended"
        ? "The AVENZA team has suspended this shop. Contact them to restore access."
        : membership.shopStatus === "pending_setup"
          ? "This shop is still being set up."
          : "This shop's validity period has ended. Contact the AVENZA team to renew it."}
    </FormAlert>
  );
}
