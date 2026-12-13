import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Navigate,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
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
const invoicesUrl = "/my-quiz/settings/all-invoices";

/** Checks PayPal availability and manages payment for the selected plan. */
function PayPalCheckout({ program, discountCode, resumedOrder }) {
  const { t } = useTranslation();
  const { postPayPalOrder } = usePurchase();
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const [approvedOrderId, setApprovedOrderId] = useState(
    resumedOrder?.status === "capture_required" ? resumedOrder.orderID : null,
  );
  const pendingInvoiceNumber = useRef(null);
  const [replacementOrderId, setReplacementOrderId] = useState(null);
  const [invoiceNumber, setInvoiceNumber] = useState(null);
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
      navigate("/price/payment-cancelled", {
        state: { invoiceNumber: pendingInvoiceNumber.current },
        replace: true,
      });
    },
    onError: reportPaymentError,
    presentationMode: "auto",
  });
  const sdkError = eligibilityError ?? sessionError;

  // Notify the customer if the SDK cannot load or check payment availability.
  useEffect(() => {
    if (sdkError && !approvedOrderId) {
      toast.error(t("PAYMENT.PAYPAL_UNAVAILABLE"), {
        toastId: "paypal-sdk-unavailable",
      });
    }
  }, [approvedOrderId, sdkError, t]);

  /** Returns the existing order ID or creates an order for a new purchase. */
  async function createOrder() {
    const existingOrderId = replacementOrderId ?? resumedOrder?.orderID;
    if (existingOrderId) {
      return { orderId: existingOrderId };
    }
    const { orderID, invoice_number: createdInvoiceNumber } = await postPayPalOrder("create-order", {
      abo_choice: program,
      ...(discountCode ? { discount_code: discountCode } : {}),
    });
    if (!orderID) {
      throw new Error("Missing PayPal order ID");
    }
    pendingInvoiceNumber.current = createdInvoiceNumber ?? null
    return { orderId: orderID };
  }

  /** Asks the backend to capture the approved order and shows the confirmed invoice ID. */
  async function captureOrder(orderId) {
    try {
      const {
        status,
        invoice_number: invoice,
        orderID,
      } = await postPayPalOrder("capture-order", { orderID: orderId });
      if (status === "approval_required" && orderID) {
        setReplacementOrderId(orderID);
        setApprovedOrderId(null);
        return;
      }
      if (status !== "success" || invoice == null) {
        throw new Error("PayPal capture was not confirmed");
      }
      setInvoiceNumber(invoice);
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

  if (invoiceNumber != null) {
    return (
      <Navigate to="/price/payment-success" replace state={{ invoiceNumber }} />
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

/** Displays the PayPal summary for a new purchase or an existing invoice. */
function PayPalPage({
  checkoutUrl,
  program,
  grossAmount,
  discountCode,
  resumedOrder,
  onRetry,
}) {
  const { t, i18n } = useTranslation();
  const currency = new Intl.NumberFormat(i18n.resolvedLanguage, {
    style: "currency",
    currency: "EUR",
  });

  return (
    <main className="paypal" aria-labelledby="paypal-title">
      <div className="paypal__container">
        <PageTitle title="PayPal" />
        <BackButton
          to={checkoutUrl}
          className="back-button"
          label={
            checkoutUrl === invoicesUrl
              ? "Zur Rechnungsübersicht"
              : t("PAYMENT.PAYPAL_BACK")
          }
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
            {onRetry ? (
              <button
                className="main-quiz-button paypal__buy"
                type="button"
                onClick={onRetry}
              >
                {t("PAYMENT.PAYPAL_RETRY_CAPTURE")}
              </button>
            ) : clientId ? (
              <PayPalProvider
                clientId={clientId}
                environment={environment}
                pageType="checkout"
              >
                <PayPalCheckout
                  key={resumedOrder?.orderID ?? program}
                  program={program}
                  discountCode={discountCode}
                  resumedOrder={resumedOrder}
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

/** Prepares checkout for the invoice identified in the URL. */
function ResumeInvoiceCheckout({ invoiceId }) {
  const { t } = useTranslation();
  const { postPayPalOrder } = usePurchase();
  const [resumedOrder, setResumedOrder] = useState(null);
  const started = useRef(false);
  const prepareOnMount = useEffectEvent(prepareOrder);

  useEffect(() => {
    if (!started.current) {
      started.current = true;
      prepareOnMount();
    }
  }, []);

  async function prepareOrder() {
    try {
      const order = await postPayPalOrder("resume-order", {
        invoice_id: invoiceId,
      });
      const completed = order.status === "paid" && order.invoice_number != null;
      const ready =
        ["approval_required", "capture_required"].includes(order.status) &&
        order.orderID;
      if (!completed && !ready) {
        throw new Error(t("PAYMENT.PAYPAL_ERROR"));
      }
      setResumedOrder(order);
    } catch (error) {
      toast.error(error?.message || t("PAYMENT.PAYPAL_ERROR"));
      setResumedOrder({ status: "error" });
    }
  }

  function retryPreparation() {
    setResumedOrder(null);
    prepareOrder();
  }

  if (resumedOrder === null) {
    return (
      <div className="show-preloader">
        <PreLoader />
      </div>
    )
    
  }
  if (resumedOrder.status === "paid") {
    return (
      <Navigate
        to="/price/payment-success"
        replace
        state={{ invoiceNumber: resumedOrder.invoice_number }}
      />
    );
  }

  return (
    <PayPalPage
      checkoutUrl={invoicesUrl}
      program={resumedOrder.abo_choice}
      grossAmount={resumedOrder.gross_amount}
      resumedOrder={resumedOrder}
      onRetry={resumedOrder.status === "error" ? retryPreparation : undefined}
    />
  );
}

/** Checks sign-in and selects the checkout for a new purchase or an existing invoice. */
export default function PayPal() {
  const { isAuthenticated, loading } = useAuth();
  const [searchParams] = useSearchParams();
  const { state } = useLocation();
  const program = searchParams.get("program");
  const invoiceId = searchParams.get("invoiceId");

  if (loading) {
    return <PreLoader />;
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (invoiceId !== null) {
    return <ResumeInvoiceCheckout key={invoiceId} invoiceId={invoiceId} />;
  }
  if (!program) {
    return <Navigate to="/price" replace />;
  }
  const checkoutUrl = `/price/payment?${new URLSearchParams({ program })}`;
  if (!state) {
    return <Navigate to={checkoutUrl} replace />;
  }

  return (
    <PayPalPage
      checkoutUrl={checkoutUrl}
      program={program}
      grossAmount={state.grossAmount}
      discountCode={state.discountCode}
    />
  );
}
