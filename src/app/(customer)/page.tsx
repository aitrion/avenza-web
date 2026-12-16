import { AreaPlaceholder } from "@/components/layout/area-placeholder";
import { PinCodeForm } from "@/features/shops/components/pin-code-form";

export default function CustomerHomePage() {
  return (
    <AreaPlaceholder
      title="Shop local, pick up in store"
      description="Find shops near you, reserve what you need and pay when you collect it."
      plannedFor="Shop discovery, catalogues, cart and pickup orders arrive with the customer marketplace phase."
    >
      <PinCodeForm />
    </AreaPlaceholder>
  );
}
