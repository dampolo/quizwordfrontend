import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, useLocation, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import usePurchase from "@quizword/shared/purchase/usePurchase";
import BackButton from "../../../components/BackButton/BackButton";
import PageTitle from "../../../components/PageTitle/PageTitle";
import PreLoader from "../../../components/PreLoader/PreLoader";
import { useAuth } from "../../../context/auth/useAuth";
import "./paypal.scss";

const clientId = import.meta.env.VITE_PAYPAL_CLIENT_ID?.trim();
const sdkUrl =
  import.meta.env.VITE_PAYPAL_LIVE === "true"
    ? "https://www.paypal.com/web-sdk/v6/core"
    : "https://www.sandbox.paypal.com/web-sdk/v6/core";
let sdkScript;

function loadPayPalSdk() {
  sdkScript ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = sdkUrl;
    script.async = true;
    script.onload = () => resolve(window.paypal);
    script.onerror = () => {
      script.remove();
      reject(new Error("Could not load the PayPal SDK"));
    };
    document.head.append(script);
  }).catch((error) => {
    sdkScript = undefined;
    throw error;
  });
  return sdkScript;
}

function PayPalCheckout({ program, discountCode }) {
  const { t } = useTranslation(undefined, { keyPrefix: "PAYMENT" });
  const { postPayPalOrder } = usePurchase();
  const [sdk, setSdk] = useState(null);
  const [unavailable, setUnavailable] = useState(false);
  const [busy, setBusy] = useState(false);
  const [approvedOrderId, setApprovedOrderId] = useState(null);
  const [invoiceId, setInvoiceId] = useState(null);
  const pending = useRef(false);

  useEffect(() => {
    if (!clientId) {
      return;
    }
    let active = true;

    loadPayPalSdk()
      .then(async (paypal) => {
        if (!active) {
          return;
        }
        const instance = await paypal.createInstance({
          clientId,
          components: ["paypal-payments"],
          pageType: "checkout",
        });
        const methods = await instance.findEligibleMethods({
          currencyCode: "EUR",
        });
        if (active) {
          setUnavailable(!methods.isEligible("paypal"));
          setSdk(instance);
        }
      })
      .catch(() => {
        if (active) {
          setUnavailable(true);
          toast.error(t("PAYPAL_UNAVAILABLE"));
        }
      });

    return () => {
      active = false;
    };
  }, [t]);

  async function createOrder() {
    const { orderID } = await postPayPalOrder("create-order", {
      abo_choice: program,
      ...(discountCode ? { discount_code: discountCode } : {}),
    });
    if (!orderID) {
      throw new Error("Missing PayPal order ID");
    }
    return { orderId: orderID };
  }

  async function captureOrder(orderId) {
    try {
      const { status, invoice_id: invoice } = await postPayPalOrder(
        "capture-order",
        { orderID: orderId },
      );
      if (status !== "success" || invoice == null) {
        throw new Error("PayPal capture was not confirmed");
      }
      setInvoiceId(invoice);
    } catch {
      toast.error(t("PAYPAL_CAPTURE_ERROR"));
    }
  }

  async function handlePay() {
    if (pending.current) {
      return;
    }
    pending.current = true;
    setBusy(true);

    let errorReported = false;
    const reportError = () => {
      if (!errorReported) {
        errorReported = true;
        toast.error(t("PAYPAL_ERROR"));
      }
    };

    try {
      if (approvedOrderId) {
        await captureOrder(approvedOrderId);
        return;
      }

      const session = sdk.createPayPalOneTimePaymentSession({
        onApprove({ orderId }) {
          setApprovedOrderId(orderId);
          return captureOrder(orderId);
        },
        onCancel() {
          toast.info(t("PAYPAL_CANCELLED"));
        },
        onError: reportError,
      });
      await session.start({ presentationMode: "auto" }, createOrder());
    } catch {
      reportError();
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  if (invoiceId != null) {
    return <p role="status">{t("PAYPAL_SUCCESS", { invoice: invoiceId })}</p>;
  }
  if (!clientId || unavailable) {
    return <p role="status">{t("PAYPAL_UNAVAILABLE")}</p>;
  }
  if (!sdk) {
    return <p role="status">{t("PAYPAL_LOADING")}</p>;
  }

  return (
    <button
      className="main-quiz-button paypal__buy"
      type="button"
      onClick={handlePay}
      disabled={busy}
    >
      {t(approvedOrderId ? "PAYPAL_RETRY_CAPTURE" : "PAYPAL_PAY")}
    </button>
  );
}

export default function PayPal() {
  const { t, i18n } = useTranslation(undefined, { keyPrefix: "PAYMENT" });
  const { isAuthenticated, loading } = useAuth();
  const [searchParams] = useSearchParams();
  const { state } = useLocation();
  const program = searchParams.get("program");
  const checkoutUrl = `/price/payment?${new URLSearchParams({ program })}`;
  const grossAmount = state?.grossAmount;
  const currency = new Intl.NumberFormat(i18n.resolvedLanguage, {
    style: "currency",
    currency: "EUR",
  });

  if (loading) {
    return <PreLoader />;
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (!program) {
    return <Navigate to="/price" replace />;
  }
  if (!state) {
    return <Navigate to={checkoutUrl} replace />;
  }

  return (
    <main className="paypal" aria-labelledby="paypal-title">
      <div className="paypal__container">
        <PageTitle title="PayPal" />
        <BackButton
          to={checkoutUrl}
          className="back-button"
          label={t("PAYPAL_BACK")}
        />
        <div className="paypal__columns">
          <section className="paypal__summary">
            <h1 id="paypal-title">PayPal</h1>
            <p>
              Quiz Word <span className="paypal__program">{program}</span>
            </p>
            {/* Gross Amount */}
            <div className="checkout__total">
              <dl className="paypal__total">
                <dt>{t("TOTAL")}</dt>
                <dd>
                  {grossAmount != null
                    ? currency.format(Number(grossAmount))
                    : "-"}
                </dd>
              </dl>
            </div>
            <PayPalCheckout
              key={program}
              program={program}
              discountCode={state.discountCode}
            />
          </section>
        </div>
      </div>
    </main>
  );
}
