import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, useLocation, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import {
  PayPalProvider,
  useEligibleMethods,
  usePayPalOneTimePaymentSession,
} from "@paypal/react-paypal-js/sdk-v6";
import usePurchase from "@quizword/shared/purchase/usePurchase";
import BackButton from "../../../components/BackButton/BackButton";
import PageTitle from "../../../components/PageTitle/PageTitle";
import PreLoader from "../../../components/PreLoader/PreLoader";
import { useAuth } from "../../../context/auth/useAuth";
import "./paypal.scss";

const clientId = import.meta.env.VITE_PAYPAL_CLIENT_ID?.trim();
const environment =
  import.meta.env.VITE_PAYPAL_LIVE === "true" ? "production" : "sandbox";

/** Checks PayPal availability and manages payment for the selected plan. */
function PayPalCheckout({ program, discountCode }) {
  const { t } = useTranslation();
  const { postPayPalOrder } = usePurchase();
  const [busy, setBusy] = useState(false);
  const [approvedOrderId, setApprovedOrderId] = useState(null);
  const [invoiceId, setInvoiceId] = useState(null);
  const pending = useRef(false);
  const {
    eligiblePaymentMethods,
    isLoading,
    error: eligibilityError,
  } = useEligibleMethods({
    payload: { currencyCode: "EUR" },
  });
  const {
    handleClick,
    isPending,
    error: sessionError,
  } = usePayPalOneTimePaymentSession({
    createOrder,
    /** Saves the approved order ID so the same payment can be retried if capture fails. */
    async onApprove({ orderId }) {
      setApprovedOrderId(orderId);
      await captureOrder(orderId);
    },
    /** Tells the customer that they canceled the PayPal payment. */
    onCancel() {
      toast.info(t("PAYMENT.PAYPAL_CANCELLED"));
    },
    onError: reportPaymentError,
    presentationMode: "auto",
  });
  const sdkError = eligibilityError ?? sessionError;

  // Notify the customer if the SDK cannot load or check payment availability.
  useEffect(() => {
    if (sdkError) {
      toast.error(t("PAYMENT.PAYPAL_UNAVAILABLE"), {
        toastId: "paypal-sdk-unavailable",
      });
    }
  }, [sdkError, t]);

  /** Sends the plan and optional voucher to the backend and returns the order ID to PayPal. */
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

  /** Asks the backend to capture the approved order and shows the confirmed invoice ID. */
  async function captureOrder(orderId) {
    try {
      const { status, invoice_number: invoice } = await postPayPalOrder(
        "capture-order",
        { orderID: orderId },
      );
      if (status !== "success" || invoice == null) {
        throw new Error("PayPal capture was not confirmed");
      }
      setInvoiceId(invoice);
    } catch {
      toast.error(t("PAYMENT.PAYPAL_CAPTURE_ERROR"));
    }
  }

  /** Shows one notification even when the SDK and the click handler report the same error. */
  function reportPaymentError() {
    toast.error(t("PAYMENT.PAYPAL_ERROR"), { toastId: "paypal-payment-error" });
  }

  /** Starts PayPal checkout or retries capture of the approved order while blocking duplicate clicks. */
  async function handlePay() {
    if (pending.current) {
      return;
    }
    pending.current = true;
    setBusy(true);

    try {
      if (approvedOrderId) {
        await captureOrder(approvedOrderId);
      } else {
        await handleClick();
      }
    } catch {
      reportPaymentError();
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  if (invoiceId != null) {
    return (
      <Navigate
        to="/price/payment-success"
        replace
        state={{ invoiceNumber: invoiceId }}
      />
    );
  }

  if (!approvedOrderId) {
    if (sdkError) {
      return <p role="status">{t("PAYMENT.PAYPAL_UNAVAILABLE")}</p>;
    }
    if (isPending || isLoading) {
      return <p role="status">{t("PAYMENT.PAYPAL_LOADING")}</p>;
    }
    if (!eligiblePaymentMethods?.isEligible("paypal")) {
      return <p role="status">{t("PAYMENT.PAYPAL_UNAVAILABLE")}</p>;
    }
  }

  return (
    <button
      className="main-quiz-button paypal__buy"
      type="button"
      onClick={handlePay}
      disabled={busy}
    >
      {t(
        approvedOrderId ? "PAYMENT.PAYPAL_RETRY_CAPTURE" : "PAYMENT.PAYPAL_PAY",
      )}
    </button>
  );
}

/** Checks sign-in and checkout details, then renders the order summary and PayPal controls. */
export default function PayPal() {
  const { t, i18n } = useTranslation();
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
          label={t("PAYMENT.PAYPAL_BACK")}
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
                <dt>{t("PAYMENT.TOTAL")}</dt>
                <dd>
                  {grossAmount != null
                    ? currency.format(Number(grossAmount))
                    : "-"}
                </dd>
              </dl>
            </div>
            {clientId ? (
              <PayPalProvider
                clientId={clientId}
                environment={environment}
                pageType="checkout"
              >
                <PayPalCheckout
                  key={program}
                  program={program}
                  discountCode={state.discountCode}
                />
              </PayPalProvider>
            ) : (
              <p role="status">{t("PAYMENT.PAYPAL_UNAVAILABLE")}</p>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
