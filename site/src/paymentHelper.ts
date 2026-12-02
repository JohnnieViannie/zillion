

import axios from 'axios';

interface PaymentResponse {
  /** 'pending' = Relworx has not given a final answer yet (do not pay again). */
  status: 'success' | 'error' | 'pending';
  message?: string;
  /** Relworx's own text, e.g. "Transaction Expired" or "Request payment completed successfully." */
  relworxMessage?: string | null;
  reference?: string;
  data?: any;
}

type PaymentUpdate = { stage: 'prompt-sent'; message: string; phone: string };

const POLL_EVERY_MS = 5000;
const POLL_FOR_MS = 180000; // members sometimes take a while to find their phone and enter the PIN
// Relworx sends the confirmation webhook about a minute after the prompt.
// Checking before that used to record the deposit before the webhook arrived.
const WEBHOOK_GRACE_MS = 60000;

class PaymentHelper {
  private static readonly BASE_URL = 'https://zillioncapital.app/server';

  // Helper function to ensure phone number has + prefix
  private static ensurePhoneNumberFormat(phoneNumber: string): string {
    if (!phoneNumber) return '';
    
    // Remove any existing + and spaces, then add +
    const cleanedNumber = phoneNumber.replace(/^\+|\s/g, '');
    return cleanedNumber ? `+${cleanedNumber}` : '';
  }

  static async processPayment({
    user_id,
    amount,
    category,
    onUpdate,
  }: {
    user_id: string,
    amount: number,
    category: 'deposit_user' | 'loan_user' | 'admin_payback' | 'interest_payment',
    onUpdate?: (u: PaymentUpdate) => void,
  }): Promise<PaymentResponse> {
    try {
      // Retrieve user data from localStorage
      const storedUserData = localStorage.getItem("userData");
      if (!storedUserData)
        throw new Error("User data not found in local storage.");
      const parsedUserData = JSON.parse(storedUserData);
      const rawPhoneNumber = parsedUserData.user?.phone_number || "";
      const phone_number = this.ensurePhoneNumberFormat(rawPhoneNumber);
      const real_user_id = parsedUserData.user?.user_id || user_id;

      // Generate reference and tx_ref
      const timestamp = Date.now();
      const reference = `REF-${timestamp}-${Math.floor(Math.random() * 10000)}`;
      const tx_ref = `zilion-payment-${category}-${timestamp}`;

      // Build paymentData
      const paymentData = {
        account_no: "REL4F0B5510CF",
        reference,
        msisdn: phone_number,
        currency: "UGX",
        amount: amount.toFixed(2),
        description: "Payment Request",
        tx_ref,
        type: category,
        user_id: real_user_id,
      };

      // 1. Ask Relworx to send the PIN prompt to the member's phone.
      const collectionsRes = await axios.post(`${this.BASE_URL}/collection.php`, paymentData, { timeout: 90000 });
      if (collectionsRes.data?.status !== "success") {
        return {
          status: "error",
          message: collectionsRes.data?.message || "Relworx could not start the payment.",
          relworxMessage: collectionsRes.data?.message ?? null,
          reference,
        };
      }

      const internalReference = collectionsRes.data.internal_reference;
      onUpdate?.({ stage: "prompt-sent", message: collectionsRes.data.message || "Request payment in progress.", phone: phone_number });

      // 2. Wait for Relworx's final answer (saved by the webhook, verifyPay.php). Stop as soon as there is one.
      let finalStatus = "pending";
      let relworxMessage: string | null = null;
      const started = Date.now();
      while (Date.now() - started < POLL_FOR_MS) {
        const elapsed = Date.now() - started;
        const delay = elapsed < WEBHOOK_GRACE_MS ? WEBHOOK_GRACE_MS - elapsed : POLL_EVERY_MS;
        await new Promise((resolve) => setTimeout(resolve, delay));
        try {
          const statusCheckRes = await axios.post(
            `${this.BASE_URL}/money_transactions.php`,
            { internal_reference: internalReference },
            { timeout: 20000 }
          );
          const st = String(statusCheckRes.data?.transaction_status ?? "pending").toLowerCase();
          relworxMessage = statusCheckRes.data?.relworx_message ?? relworxMessage;
          if (st && st !== "pending") {
            finalStatus = st;
            break;
          }
        } catch {
          // A failed status check is not a failed payment; keep waiting.
        }
      }

      if (finalStatus === "pending") {
        return {
          status: "pending",
          message: "Relworx has not confirmed this payment yet. If you approved it on your phone, it will show once Relworx confirms.",
          relworxMessage,
          reference,
        };
      }

      if (finalStatus !== "success") {
        return {
          status: "error",
          message: relworxMessage || `Relworx marked the payment as ${finalStatus}.`,
          relworxMessage,
          reference,
        };
      }

      // 3. Relworx confirmed the money. Record it in the right place.
      let finalEndpoint = "";
      switch (category) {
        case "deposit_user":
          finalEndpoint = "deposit.php";
          break;
        case "loan_user":
          finalEndpoint = "payLoan.php";
          break;
        case "admin_payback":
          finalEndpoint = "adminPayback.php";
          break;
        case "interest_payment":
          finalEndpoint = "addIntrest.php";
          break;
        default:
          return { status: "error", message: "Unknown category" };
      }

      const finalRes = await axios.post(`${this.BASE_URL}/${finalEndpoint}`, {
        user_id: real_user_id,
        amount,
        internal_reference: internalReference,
        phone_number: phone_number,
      });
      if (finalRes.data?.status !== "success") {
        return {
          status: "error",
          message:
            "Relworx received the money, but saving it failed: " +
            (finalRes.data?.message || "unknown error") +
            ". Please contact the admin with the reference below. Do not pay again.",
          relworxMessage,
          reference,
        };
      }

      return { status: "success", message: "Transaction successful!", relworxMessage, reference };
    } catch (error) {
      const timedOut = axios.isAxiosError(error) && error.code === 'ECONNABORTED';
      return {
        status: 'error',
        message: timedOut
          ? 'The server took too long to answer. Check your mobile money messages before trying again.'
          : error instanceof Error ? error.message : 'An unexpected error occurred',
      };
    }
  }

  // Convenience methods for different payment types
  static async mobileMoneyDeposit({ user_id, amount, category, onUpdate }: { user_id: string, amount: number, category: 'deposit_user' | 'loan_user' | 'admin_payback' | 'interest_payment', onUpdate?: (u: PaymentUpdate) => void }): Promise<PaymentResponse> {
    return this.processPayment({ user_id, amount, category, onUpdate });
  }

  static async payLoan({ user_id, amount, onUpdate }: { user_id: string, amount: number, onUpdate?: (u: PaymentUpdate) => void }): Promise<PaymentResponse> {
    return this.processPayment({ user_id, amount, category: 'loan_user', onUpdate });
  }

  static async adminPayback({ user_id, amount }: { user_id: string, amount: number }): Promise<PaymentResponse> {
    return this.processPayment({ user_id, amount, category: 'admin_payback' });
  }

  static async interestPayment({ user_id, amount }: { user_id: string, amount: number }): Promise<PaymentResponse> {
    return this.processPayment({ user_id, amount, category: 'interest_payment' });
  }
}

export type { PaymentResponse, PaymentUpdate };
export default PaymentHelper; 