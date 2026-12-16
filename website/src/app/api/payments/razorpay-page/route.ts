import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const key = searchParams.get("key") || "";
  const orderId = searchParams.get("rpOrderId") || "";
  const amount = searchParams.get("amount") || "0";
  const orderNumber = searchParams.get("orderNumber") || "";
  const name = searchParams.get("name") || "Customer";
  const email = searchParams.get("email") || "";
  const contact = (searchParams.get("contact") || "").replace(/\\D/g, "").slice(-10);
  const method = (searchParams.get("method") || "").toUpperCase();

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>THE VEGGIES — Razorpay Checkout</title>
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
</head>
<body style="font-family: Arial, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; background: #f6fbef; color: #28630e; margin: 0;">
  <p style="font-weight: bold;">Opening Razorpay Secure Checkout...</p>
  <script>
    (function () {
      var options = {
        key: ${JSON.stringify(key)},
        amount: ${JSON.stringify(Math.max(100, Number(amount) || 100))},
        currency: "INR",
        name: "THE VEGGIES",
        description: "Order " + ${JSON.stringify(orderNumber)},
        order_id: ${JSON.stringify(orderId)},
        prefill: {
          name: ${JSON.stringify(name)},
          email: ${JSON.stringify(email)},
          contact: ${JSON.stringify(contact)},
          method: ${JSON.stringify(method === "UPI" ? "upi" : undefined)}
        },
        theme: { color: "#478D19" },
        handler: function (response) {
          var url = "theveggies://payment/callback?status=success"
            + "&razorpay_payment_id=" + encodeURIComponent(response.razorpay_payment_id || "")
            + "&razorpay_order_id=" + encodeURIComponent(response.razorpay_order_id || "")
            + "&razorpay_signature=" + encodeURIComponent(response.razorpay_signature || "");
          window.location.replace(url);
        },
        modal: {
          ondismiss: function () {
            window.location.replace("theveggies://payment/callback?status=cancelled");
          }
        }
      };
      var rzp = new Razorpay(options);
      rzp.on("payment.failed", function (resp) {
        var msg = (resp && resp.error && resp.error.description) || "Payment failed";
        window.location.replace("theveggies://payment/callback?status=failed&error=" + encodeURIComponent(msg));
      });
      rzp.open();
    })();
  </script>
</body>
</html>`;

  return new NextResponse(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
