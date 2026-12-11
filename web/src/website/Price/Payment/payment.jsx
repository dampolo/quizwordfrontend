import { useTranslation } from "react-i18next";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import "./payment.scss";
import PageTitle from "../../../components/PageTitle/PageTitle";
import BackButton from "../../../components/BackButton/BackButton";
import usePurchase from "@quizword/shared/purchase/usePurchase";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { useAuth } from "../../../context/auth/useAuth";

function Payment() {
  const { t, i18n } = useTranslation(undefined, { keyPrefix: "PAYMENT" });
  const { checkDiscountCode, checkPurchase } = usePurchase();
  const { isAuthenticated, loading } = useAuth();
  const [searchParams] = useSearchParams();
  const program = searchParams.get("program");
  const navigate = useNavigate();

  const initialData = { code: null, abo_choice: program };

  const [discountCode, setDiscountCode] = useState(initialData);
  const [regularServiceData, setRegularServiceData] = useState(null);
  const [discountedServiceData, setDiscountedServiceData] = useState(null);
  const [discountError, setDiscountError] = useState(null);
  const [isCheckingDiscount, setIsCheckingDiscount] = useState(true);
  const [isCheckingPurchase, setIsCheckingPurchase] = useState(false);
  const [profileIncomplete, setProfileIncomplete] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;

    setDiscountError(null);
    setDiscountCode({
      ...discountCode,
      [name]: value,
    });
  }

  async function handleCheckDiscountCode(payload) {
    setDiscountError(null);
    setIsCheckingDiscount(true);

    try {
      const response = await checkDiscountCode(payload);

      if (response?.discount) {
        setDiscountedServiceData(response);
      } else if (response) {
        setRegularServiceData(response);
        setDiscountedServiceData(null);
      }
    } catch (error) {
      const message = error.response?.message || t("VOUCHER_ERROR");
      if (payload.code != null) {
        setDiscountError({ code: payload.code, message });
        setDiscountedServiceData(null);
      }

      toast.error(message);
    } finally {
      setIsCheckingDiscount(false);
    }
  }

  async function submitOrder() {
    if (isSubmitDisabled) {
      return;
    }
    if (!isAuthenticated) {
      toast.info(t("LOGIN_REQUIRED"));
      return;
    }

    setIsCheckingPurchase(true);

    try {
      const conflict = await checkPurchase(program);
      if (conflict) {
        const messageKey =
          conflict.code === "premium_blocked_by_pro"
            ? "PREMIUM_BLOCKED_BY_PRO"
            : "ALREADY_PURCHASED";
        toast.info(t(messageKey));
        return;
      }

      navigate(`/price/paypal?${new URLSearchParams({ program })}`, {
        state: { discountCode: discountedServiceData?.discount?.code ?? null,
          grossAmount
         },
      });
    } catch (error) {
      if (error.response?.code === "profile_incomplete") {
        setProfileIncomplete(true);
        return;
      }
      toast.error(t("PURCHASE_CHECK_ERROR"));
    } finally {
      setIsCheckingPurchase(false);
    }
  }

  useEffect(() => {
    handleCheckDiscountCode(initialData);
  }, []);

  const currency = new Intl.NumberFormat(i18n.resolvedLanguage, {
    style: "currency",
    currency: "EUR",
  });

  const percent = new Intl.NumberFormat(i18n.resolvedLanguage, {
    style: "percent",
    maximumFractionDigits: 2,
  });
  const amounts = (discountedServiceData ?? regularServiceData)?.amounts;
  const netAmount = amounts?.net_amount;
  const taxAmount = amounts?.tax_amount;
  const discountAmount = amounts?.discount_amount;
  const grossAmount = amounts?.gross_amount;
  const isSubmitDisabled =
    loading || isCheckingDiscount || isCheckingPurchase || grossAmount == null;
  const taxPercentage = amounts?.tax_percentage;
  const discountPercentage = amounts?.discount_percentage;
  const voucherError =
    discountError?.code === discountCode.code ? discountError?.message : null;

  return (
    <main className="checkout" aria-labelledby="checkout-title">
      <div className="checkout__container">
        <PageTitle title="Price" />
        <BackButton
          to="/price"
          className="back-button"
          aria-label={t("BACK")}
        />
        <div className="checkout__columns">
          <div className="checkout__details">
            <h1 id="checkout-title">{t("TITLE")}</h1>
            <p className="checkout__subtitle">{t("DESCRIPTION")}</p>

            <section
              className="checkout__method"
              aria-labelledby="payment-method-title"
            >
              <h2 id="payment-method-title">{t("METHOD")}</h2>
              <label className="checkout__option">
                <span className="checkout__badge" aria-hidden="true">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  >
                    <path d="M19 6V4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14v-2" />
                    <rect
                      x="8"
                      y="7"
                      width="13"
                      height="10"
                      rx="2"
                      fill="currentColor"
                    />
                    <circle
                      cx="16"
                      cy="12"
                      r="1"
                      stroke="none"
                      fill="var(--checkout-badge-bg)"
                    />
                  </svg>
                </span>
                <span>
                  <strong>PayPal</strong>
                  <small>{t("PAYPAL_CAPTION")}</small>
                </span>
                <input
                  type="radio"
                  name="payment"
                  value="paypal"
                  aria-describedby="paypal-note"
                  defaultChecked
                />
              </label>
              <p id="paypal-note">{t("PAYPAL_NOTE")}</p>
            </section>

            <section className="checkout__voucher">
              <h2>
                <label htmlFor="checkout-voucher">{t("VOUCHER")}</label>
              </h2>
              <div className="checkout__voucher-fields">
                <div className="checkout__voucher-input">
                  <input
                    id="checkout-voucher"
                    name="code"
                    type="text"
                    value={discountCode.code ?? ""}
                    onChange={handleChange}
                    placeholder={t("VOUCHER_PLACEHOLDER")}
                    aria-invalid={Boolean(voucherError)}
                    aria-describedby={
                      voucherError ? "checkout-voucher-error" : undefined
                    }
                  />
                  {voucherError && (
                    <div id="checkout-voucher-error" className="discount-error">
                      <img
                        width={25}
                        height={25}
                        src="/assets/error.svg"
                        alt=""
                      />
                      {voucherError}
                    </div>
                  )}
                </div>

                <button
                  className="main-quiz-button"
                  type="button"
                  onClick={() => handleCheckDiscountCode(discountCode)}
                  disabled={isCheckingDiscount || isCheckingPurchase}
                >
                  {t("REDEEM")}
                </button>
              </div>
            </section>
          </div>

          <section
            className="checkout__summary"
            aria-labelledby="order-summary-title"
          >
            <h2 id="order-summary-title">{t("SUMMARY")}</h2>
            <div className="checkout__product">
              <span className="checkout__badge" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 3 1 9l11 6 9-4.9V17h2V9L12 3Zm-7 9.2v4L12 20l7-3.8v-4L12 16l-7-3.8Z" />
                </svg>
              </span>
              <div>
                <h3>
                  Quiz Word{" "}
                  <span className="checkout__programm">{program}</span>
                </h3>
                <p>{t("PRODUCT_DESCRIPTION")}</p>
              </div>
            </div>

            <dl className="checkout__prices">
              {/* Netto */}
              <div>
                <dt>{t("COURSE_PRICE")}</dt>
                <dd>
                  {netAmount != null ? currency.format(Number(netAmount)) : "-"}
                </dd>
              </div>

              {/* Tax */}
              <div>
                <dt>
                  {t("TAX", {
                    rate:
                      taxPercentage == null
                        ? "—"
                        : percent.format(taxPercentage / 100),
                  })}
                </dt>
                <dd>
                  {taxAmount != null ? currency.format(Number(taxAmount)) : "-"}
                </dd>
              </div>

              <div
                className={
                  discountedServiceData != null
                    ? "checkout__discount discount_code"
                    : "checkout__discount"
                }
              >
                <dt>
                  {t("DISCOUNT", {
                    rate:
                      discountPercentage == null
                        ? "—"
                        : percent.format(discountPercentage / 100),
                  })}
                </dt>
                <dd>
                  {discountAmount != null
                    ? currency.format(Number(discountAmount))
                    : "-"}
                </dd>
              </div>

              {/* Gross Amount */}
              <div className="checkout__total">
                  <dt>{t("TOTAL")}</dt>
                  <dd>
                    {grossAmount != null
                      ? currency.format(Number(grossAmount))
                      : "-"}
                  </dd>
              </div>
            </dl>

            {profileIncomplete ? (
              <>
                <p role="status">{t("PROFILE_INCOMPLETE")}</p>
                <Link
                  className="main-quiz-button checkout__buy"
                  to="/my-quiz/edit-profile"
                  state={{ checkoutProgram: program }}
                >
                  {t("COMPLETE_BILLING_DETAILS")}
                </Link>
              </>
            ) : (
              <button
                className="main-quiz-button checkout__buy"
                type="button"
                onClick={submitOrder}
                disabled={isSubmitDisabled}
              >
                {t("BUY")} <span aria-hidden="true">⟶</span>
              </button>
            )}

            <ul className="checkout__guarantees">
              <li>
                <span
                  className="checkout__guarantee-icon checkout__guarantee-icon--secure"
                  aria-hidden="true"
                />
                {t("SECURE_PAYMENT")}
              </li>
              <li>
                <span
                  className="checkout__guarantee-icon checkout__guarantee-icon--time"
                  aria-hidden="true"
                />
                {t("GUARANTEE")}
              </li>
            </ul>
          </section>
        </div>
      </div>
    </main>
  );
}

export default Payment;
