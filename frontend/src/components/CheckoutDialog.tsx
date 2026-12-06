import { useEffect, useId, useRef, useState } from 'react';
import {
  submitCheckout,
  type BillingCycle,
  type PaymentMethod,
  type PlanTier,
  type SubscriptionInfo,
} from '../api/billing';

interface CheckoutDialogProps {
  open: boolean;
  initialPlan: PlanTier;
  onClose: () => void;
  onSuccess: (sub: SubscriptionInfo) => void;
}

export function CheckoutDialog({
  open,
  initialPlan,
  onClose,
  onSuccess,
}: CheckoutDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();

  const [plan, setPlan] = useState<PlanTier>(initialPlan);
  const [cycle, setCycle] = useState<BillingCycle>('MONTHLY');
  const [method, setMethod] = useState<PaymentMethod>('CARD');

  // Card fields (only masked last-4 is sent to backend)
  const [cardName, setCardName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExp, setCardExp] = useState('');
  const [cardCvc, setCardCvc] = useState('');

  // UPI & NetBanking
  const [upiId, setUpiId] = useState('');
  const [bankName, setBankName] = useState('HDFC Bank');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      setPlan(initialPlan === 'STARTER' ? 'PRO' : initialPlan);
      setCycle('MONTHLY');
      setMethod('CARD');
      setError(null);
      setIsSubmitting(false);
      if (!dialog.open) {
        dialog.showModal();
      }
      firstInputRef.current?.focus();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open, initialPlan]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };
    dialog.addEventListener('close', handleClose);

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!('closedBy' in HTMLDialogElement.prototype)) {
        pressedOutside = isOutside(e);
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!('closedBy' in HTMLDialogElement.prototype) && pressedOutside && isOutside(e)) {
        dialog.close();
      }
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);

    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, [onClose]);

  const monthlyPrice = plan === 'TEAM' ? 18 : plan === 'PRO' ? 8 : 0;
  const amount = cycle === 'ANNUAL' ? monthlyPrice * 10 : monthlyPrice;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    let paymentLabel = '';

    if (method === 'CARD') {
      const digits = cardNumber.replace(/\D/g, '');
      if (!cardName.trim()) {
        setError('Please enter the cardholder name.');
        return;
      }
      if (digits.length < 12) {
        setError('Please enter a valid card number.');
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExp.trim())) {
        setError('Please enter expiry in MM/YY format.');
        return;
      }
      if (cardCvc.replace(/\D/g, '').length < 3) {
        setError('Please enter a valid 3 or 4 digit security code.');
        return;
      }
      paymentLabel = `Card •••• ${digits.slice(-4)}`;
    } else if (method === 'UPI') {
      if (!upiId.trim() || !upiId.includes('@')) {
        setError('Please enter a valid UPI ID (e.g., name@upi).');
        return;
      }
      paymentLabel = `UPI · ${upiId.trim()}`;
    } else {
      paymentLabel = `NetBanking · ${bankName}`;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const sub = await submitCheckout({
        plan,
        billingCycle: cycle,
        paymentMethod: method,
        paymentLabel,
      });
      onSuccess(sub);
      dialogRef.current?.close();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="task-dialog checkout-dialog"
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="dialog-header">
        <div>
          <span className="burgundy-pill">Plan Checkout</span>
          <h1 id={titleId} className="dialog-title">
            Upgrade to DayTask {plan === 'TEAM' ? 'Team' : 'Pro'}
          </h1>
        </div>
        <button
          type="button"
          className="icon-btn"
          aria-label="Close dialog"
          onClick={() => dialogRef.current?.close()}
        >
          ✕
        </button>
      </div>

      {/* Plan & Billing Cycle Selection */}
      <div className="checkout-plan-row">
        <div className="method-pills" role="group" aria-label="Select plan">
          <button
            type="button"
            className={`method-pill ${plan === 'PRO' ? 'is-active' : ''}`}
            onClick={() => setPlan('PRO')}
          >
            Pro ($8/mo)
          </button>
          <button
            type="button"
            className={`method-pill ${plan === 'TEAM' ? 'is-active' : ''}`}
            onClick={() => setPlan('TEAM')}
          >
            Team ($18/seat)
          </button>
        </div>

        <div className="method-pills" role="group" aria-label="Billing cycle">
          <button
            type="button"
            className={`method-pill ${cycle === 'MONTHLY' ? 'is-active' : ''}`}
            onClick={() => setCycle('MONTHLY')}
          >
            Monthly
          </button>
          <button
            type="button"
            className={`method-pill ${cycle === 'ANNUAL' ? 'is-active' : ''}`}
            onClick={() => setCycle('ANNUAL')}
          >
            Annual (2 mo free)
          </button>
        </div>
      </div>

      {/* Payment Method Selector */}
      <div className="payment-methods-bar" role="group" aria-label="Payment method">
        <button
          type="button"
          className={`method-pill ${method === 'CARD' ? 'is-active' : ''}`}
          onClick={() => {
            setMethod('CARD');
            setError(null);
          }}
        >
          Card
        </button>
        <button
          type="button"
          className={`method-pill ${method === 'UPI' ? 'is-active' : ''}`}
          onClick={() => {
            setMethod('UPI');
            setError(null);
          }}
        >
          UPI
        </button>
        <button
          type="button"
          className={`method-pill ${method === 'NETBANKING' ? 'is-active' : ''}`}
          onClick={() => {
            setMethod('NETBANKING');
            setError(null);
          }}
        >
          NetBanking
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        {method === 'CARD' && (
          <>
            <div className="form-field">
              <label htmlFor="cc-name">Cardholder name</label>
              <input
                ref={firstInputRef}
                id="cc-name"
                name="cc-name"
                type="text"
                required
                autoComplete="cc-name"
                value={cardName}
                onChange={(e) => setCardName(e.target.value)}
                placeholder="Alex Morgan"
              />
            </div>

            <div className="form-field">
              <label htmlFor="cc-number">Card number</label>
              <input
                id="cc-number"
                name="cc-number"
                type="text"
                required
                inputMode="numeric"
                autoComplete="cc-number"
                maxLength={19}
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                placeholder="4242 4242 4242 4242"
              />
            </div>

            <div className="form-row">
              <div className="form-field">
                <label htmlFor="cc-exp">Expiry (MM/YY)</label>
                <input
                  id="cc-exp"
                  name="cc-exp"
                  type="text"
                  required
                  inputMode="numeric"
                  autoComplete="cc-exp"
                  maxLength={5}
                  value={cardExp}
                  onChange={(e) => setCardExp(e.target.value)}
                  placeholder="08/29"
                />
              </div>

              <div className="form-field">
                <label htmlFor="cc-csc">Security code</label>
                <input
                  id="cc-csc"
                  name="cc-csc"
                  type="text"
                  required
                  inputMode="numeric"
                  autoComplete="cc-csc"
                  maxLength={4}
                  value={cardCvc}
                  onChange={(e) => setCardCvc(e.target.value)}
                  placeholder="123"
                />
              </div>
            </div>
          </>
        )}

        {method === 'UPI' && (
          <div className="form-field">
            <label htmlFor="upi-id">UPI ID</label>
            <input
              ref={firstInputRef}
              id="upi-id"
              name="upi-id"
              type="text"
              required
              autoCapitalize="none"
              spellCheck={false}
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="name@okaxis"
            />
          </div>
        )}

        {method === 'NETBANKING' && (
          <div className="form-field">
            <label htmlFor="bank-select">Select bank</label>
            <select
              id="bank-select"
              name="bank"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
            >
              <option value="HDFC Bank">HDFC Bank</option>
              <option value="ICICI Bank">ICICI Bank</option>
              <option value="State Bank of India">State Bank of India</option>
              <option value="Axis Bank">Axis Bank</option>
              <option value="Kotak Mahindra Bank">Kotak Mahindra Bank</option>
            </select>
          </div>
        )}

        <p className="checkout-note">
          Only your selected plan and masked payment method ({method}) are saved to your
          account. Raw card details are never stored on our servers.
        </p>

        {error && (
          <div className="error-banner" role="alert">
            {error}
          </div>
        )}

        <div className="dialog-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => dialogRef.current?.close()}
          >
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting
              ? 'Processing...'
              : `Pay $${amount}.00 ${cycle === 'ANNUAL' ? '/ yr' : '/ mo'}`}
          </button>
        </div>
      </form>
    </dialog>
  );
}
