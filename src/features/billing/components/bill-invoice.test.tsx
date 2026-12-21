import { render, screen, within } from "@testing-library/react";

import { makeBill } from "@/test/billing-fixtures";

import { BillInvoice } from "./bill-invoice";

const DUE_PAYMENT = {
  method: "cash",
  paidPaise: 3000,
  duePaise: 2000,
  status: "partial",
  reference: null,
} as const;
const UPI = { upiId: "sharmastore@okaxis", upiName: "Sharma Store", bank: null };

describe("BillInvoice", () => {
  it("renders the seller, invoice number, items, totals and amount in words", () => {
    render(<BillInvoice bill={makeBill()} />);
    const invoice = screen.getByRole("article", { name: "Invoice INV/2026-27/00042" });
    expect(within(invoice).getByText("Sharma General Store")).toBeInTheDocument();
    expect(within(invoice).getByText("GSTIN: 27ABCDE1234F1Z5")).toBeInTheDocument();
    expect(within(invoice).getByText("Tax invoice")).toBeInTheDocument();
    expect(within(invoice).getAllByText("Parle-G Biscuits").length).toBeGreaterThan(0);
    expect(screen.getByTestId("amount-in-words")).toHaveTextContent("Rupees Fifty Only");
    expect(within(invoice).getByText("Created by Ravi Sharma")).toBeInTheDocument();
    expect(within(invoice).getByText("Goods once sold are not taken back.")).toBeInTheDocument();
  });

  it("shows the GST breakup only when the shop enables it", () => {
    const { rerender } = render(<BillInvoice bill={makeBill()} />);
    expect(screen.getByTestId("gst-breakup")).toBeInTheDocument();
    const bill = makeBill();
    rerender(
      <BillInvoice
        bill={{
          ...bill,
          seller: { ...bill.seller, invoice: { ...bill.seller.invoice, showGstBreakup: false } },
        }}
      />,
    );
    expect(screen.queryByTestId("gst-breakup")).not.toBeInTheDocument();
  });

  it("shows a UPI QR for the due only when there is a due and a UPI ID", () => {
    const { rerender } = render(<BillInvoice bill={makeBill()} paymentDetails={UPI} />);
    expect(screen.queryByTestId("upi-qr")).not.toBeInTheDocument();

    rerender(<BillInvoice bill={makeBill({ payment: DUE_PAYMENT })} paymentDetails={null} />);
    expect(screen.queryByTestId("upi-qr")).not.toBeInTheDocument();

    rerender(<BillInvoice bill={makeBill({ payment: DUE_PAYMENT })} paymentDetails={UPI} />);
    const qr = screen.getByTestId("upi-qr");
    expect(within(qr).getByText("Scan to pay ₹20.00")).toBeInTheDocument();
    expect(
      within(qr).getByRole("img", { name: "UPI QR code to pay ₹20.00 to Sharma General Store" }),
    ).toBeInTheDocument();
  });

  it("stamps a cancelled bill and shows no QR", () => {
    render(
      <BillInvoice
        bill={makeBill({
          status: "cancelled",
          payment: DUE_PAYMENT,
          cancelReason: "Wrong items",
          cancelledBy: { userId: "u", name: "Ravi Sharma" },
        })}
        paymentDetails={UPI}
      />,
    );
    expect(screen.getByText("Status: Cancelled")).toBeInTheDocument();
    expect(screen.getByText(/Reason: Wrong items/)).toBeInTheDocument();
    expect(screen.queryByTestId("upi-qr")).not.toBeInTheDocument();
  });

  it("prints bank details when set", () => {
    render(
      <BillInvoice
        bill={makeBill()}
        paymentDetails={{
          upiId: null,
          upiName: null,
          bank: {
            accountName: "Sharma Store",
            accountNumber: "123456789012",
            ifsc: "HDFC0001234",
            bankName: "HDFC Bank",
            branch: null,
          },
        }}
      />,
    );
    expect(screen.getByTestId("bank-details")).toHaveTextContent("IFSC HDFC0001234");
  });
});
