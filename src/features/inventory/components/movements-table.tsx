import Link from "next/link";

import { CardDetail, DesktopTable, MobileCard, MobileList } from "@/components/data/mobile-list";
import { productHref } from "@/features/catalog/components/catalog-tabs";
import { formatDateTime } from "@/lib/format/date";

import { movementSourceLabel, type StockMovement } from "../schemas";
import { MovementDelta, MovementTypeBadge } from "./movement-bits";

/** Reason and note as one line ("Water leak · Back room"). */
function details(movement: StockMovement): string {
  return [movement.reason, movement.note].filter(Boolean).join(" · ");
}

/** Stock movements as cards on phones and a table from `md` (movements page, product detail). */
export function MovementsTable({
  shopId,
  movements,
  showProduct = true,
  caption = "Stock movements",
}: {
  shopId: string;
  movements: StockMovement[];
  showProduct?: boolean;
  caption?: string;
}) {
  return (
    <>
      <MobileList label={caption}>
        {movements.map((movement) => (
          <MobileCard
            key={movement.id}
            title={showProduct ? movement.productName : formatDateTime(movement.createdAt)}
            subtitle={showProduct ? formatDateTime(movement.createdAt) : undefined}
            badge={<MovementTypeBadge type={movement.type} />}
          >
            <CardDetail label="Change">
              <MovementDelta movement={movement} />
            </CardDetail>
            <CardDetail label="Balance after">
              <span className="tabular-nums">{movement.balanceAfter.toLocaleString("en-IN")}</span>
            </CardDetail>
            <CardDetail label="Source">{movementSourceLabel(movement)}</CardDetail>
            {movement.actorName ? <CardDetail label="By">{movement.actorName}</CardDetail> : null}
            {details(movement) ? (
              <CardDetail label="Note" wide>
                {details(movement)}
              </CardDetail>
            ) : null}
          </MobileCard>
        ))}
      </MobileList>
      <DesktopTable>
        <table>
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              <th scope="col">When</th>
              {showProduct ? <th scope="col">Product</th> : null}
              <th scope="col">Type</th>
              <th scope="col" className="text-right!">
                Change
              </th>
              <th scope="col" className="text-right!">
                Balance after
              </th>
              <th scope="col">Source</th>
              <th scope="col">By / note</th>
            </tr>
          </thead>
          <tbody>
            {movements.map((movement) => (
              <tr key={movement.id}>
                <td className="whitespace-nowrap text-muted-foreground">
                  {formatDateTime(movement.createdAt)}
                </td>
                {showProduct ? (
                  <td>
                    <Link
                      href={productHref(shopId, movement.productId)}
                      className="font-semibold text-foreground hover:text-primary-dark"
                    >
                      {movement.productName}
                    </Link>
                  </td>
                ) : null}
                <td>
                  <MovementTypeBadge type={movement.type} />
                </td>
                <td className="text-right">
                  <MovementDelta movement={movement} />
                </td>
                <td className="text-right font-semibold text-foreground tabular-nums">
                  {movement.balanceAfter.toLocaleString("en-IN")}
                </td>
                <td className="text-foreground">{movementSourceLabel(movement)}</td>
                <td>
                  {movement.actorName ? (
                    <p className="text-foreground">{movement.actorName}</p>
                  ) : null}
                  {details(movement) ? (
                    <p className="text-xs text-muted-foreground">{details(movement)}</p>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </DesktopTable>
    </>
  );
}
