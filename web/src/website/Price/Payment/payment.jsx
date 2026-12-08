import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import "./payment.scss";
import PageTitle from "../../../components/PageTitle/PageTitle";
import BackButton from "../../../components/BackButton/BackButton";
import usePurchase from "@quizword/shared/purchase/usePurchase";
import { useState } from "react";
import { toast } from "react-toastify";

const previewOrder = {
  price: 9.99,
  tax: 1.9,
  taxRate: 0.19,
  total: 11.89,
};

function Payment() {
  const { t, i18n } = useTranslation(undefined, { keyPrefix: "PAYMENT" });
  const { checkDiscountCode } = usePurchase();

  const [discountCode, setDiscountCode] = useState("");

  function handleChange(e) {
    const { name, value } = e.target;
    console.log(name);

    setDiscountCode({
      ...discountCode,
      [name]: value,
    });
  }

  async function handleCheckDiscountCode() {
    try {
      const response = await checkDiscountCode(discountCode);
      if (!response) return;

      console.log(response);
    } catch (error) {
      const message = error.response?.message;
    
      toast.error(message || t("LOGIN.ERROR"));
    }
  }

  const currency = new Intl.NumberFormat(i18n.resolvedLanguage, {
    style: "currency",
    currency: "EUR",
  });

  const percent = new Intl.NumberFormat(i18n.resolvedLanguage, {
    style: "percent",
    minimumFractionDigits: 2,
  });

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
                <input
                  id="checkout-voucher"
                  name="code"
                  type="text"
                  value={discountCode.code}
                  onChange={handleChange}
                  placeholder={t("VOUCHER_PLACEHOLDER")}
                />

                <button className="main-quiz-button" type="button"  onClick={handleCheckDiscountCode}>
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
                <h3>Quiz Word Premium</h3>
                <p>{t("PRODUCT_DESCRIPTION")}</p>
              </div>
            </div>

            <dl className="checkout__prices">
              <div>
                <dt>{t("COURSE_PRICE")}</dt>
                <dd>{currency.format(previewOrder.price)}</dd>
              </div>
              <div>
                <dt>
                  {t("TAX", { rate: percent.format(previewOrder.taxRate) })}
                </dt>
                <dd>{currency.format(previewOrder.tax)}</dd>
              </div>
              <div className="checkout__total">
                <dt>{t("TOTAL")}</dt>
                <dd>{currency.format(previewOrder.total)}</dd>
              </div>
            </dl>

            <button className="main-quiz-button checkout__buy" type="button">
              {t("BUY")} <span aria-hidden="true">⟶</span>
            </button>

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
