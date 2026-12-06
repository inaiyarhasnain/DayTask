import { getAuthHeaders, setAuthToken } from './auth';

export type PlanTier = 'STARTER' | 'PRO' | 'TEAM';
export type BillingCycle = 'MONTHLY' | 'ANNUAL';
export type PaymentMethod = 'CARD' | 'UPI' | 'NETBANKING';

export interface SubscriptionInfo {
  plan: PlanTier;
  billingCycle: BillingCycle;
  paymentMethod: string;
  paymentLabel: string;
  amountUsd: number;
  status: string;
}

export async function fetchSubscription(): Promise<SubscriptionInfo> {
  const res = await fetch('/api/billing/subscription', {
    headers: { ...getAuthHeaders() },
  });
  if (res.status === 401) {
    setAuthToken(null);
    throw new Error('Please sign in to view your subscription.');
  }
  if (!res.ok) throw new Error('Unable to load subscription.');
  return (await res.json()) as SubscriptionInfo;
}

export async function submitCheckout(payload: {
  plan: PlanTier;
  billingCycle: BillingCycle;
  paymentMethod: PaymentMethod;
  paymentLabel: string;
}): Promise<SubscriptionInfo> {
  const res = await fetch('/api/billing/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  if (res.status === 401) {
    setAuthToken(null);
    throw new Error('Please sign in before upgrading your plan.');
  }
  if (!res.ok) throw new Error(`Checkout failed (${res.status}).`);
  return (await res.json()) as SubscriptionInfo;
}
