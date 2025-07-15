

import axios from 'axios';

interface PaymentResponse {
  status: string;
  message?: string;
  data?: any;
}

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
    category 
  }: { 
    user_id: string, 
    amount: number, 
    category: 'deposit_user' | 'loan_user' | 'admin_payback' | 'interest_payment' 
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

      // 1. Send to collections.php
      const collectionsRes = await axios.post(
        `${this.BASE_URL}/collection.php`,
        paymentData
      );
      if (collectionsRes.data.status !== "success") {
        console.log(collectionsRes);
        return {
          status: "error",
          message: collectionsRes.data.message || "Collection failed",
        };
      }

      const internalReference = collectionsRes.data.internal_reference;

      await new Promise((resolve) => setTimeout(resolve, 40000)); // Wait 40 seconds

      const statusCheckRes = await axios.post(
        `${this.BASE_URL}/money_transactions.php`,
        {
          internal_reference: internalReference,
        }
      );
      console.log(
        "[PaymentHelper] Transaction status response:",
        statusCheckRes.data
      );

      if (statusCheckRes.data?.transaction_status == "success") {
        // proceed to next step (make POST request to backend)

        // 4. Route to appropriate endpoint based on category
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

        // Send to the appropriate final endpoint
        const finalRes = await axios.post(`${this.BASE_URL}/${finalEndpoint}`, {
          user_id: real_user_id,
          amount,
          internal_reference: internalReference,
          phone_number: phone_number,
        });
        console.log("[PaymentHelper] Final endpoint response:", finalRes.data);
        if (finalRes.data.status !== "success") {
          return {
            status: "error",
            message: `Backend response: ${JSON.stringify(finalRes.data)}`,
          };
        }

        // All succeeded - reload the page
        window.location.reload();
        return { status: "success", message: "Transaction successful!" };
      } else {
        return {
          status: "error",
          message: `Transaction not completed. Current status: ${
            statusCheckRes.data?.transaction_status || "unknown"
          }`,
        };
      }
    } catch (error) {
      return { status: 'error', message: error instanceof Error ? error.message : 'An unexpected error occurred' };
    }
  }

  // Convenience methods for different payment types
  static async mobileMoneyDeposit({ user_id, amount, category }: { user_id: string, amount: number, category: 'deposit_user' | 'loan_user' | 'admin_payback' | 'interest_payment' }): Promise<PaymentResponse> {
    return this.processPayment({ user_id, amount, category });
  }

  static async payLoan({ user_id, amount }: { user_id: string, amount: number }): Promise<PaymentResponse> {
    return this.processPayment({ user_id, amount, category: 'loan_user' });
  }

  static async adminPayback({ user_id, amount }: { user_id: string, amount: number }): Promise<PaymentResponse> {
    return this.processPayment({ user_id, amount, category: 'admin_payback' });
  }

  static async interestPayment({ user_id, amount }: { user_id: string, amount: number }): Promise<PaymentResponse> {
    return this.processPayment({ user_id, amount, category: 'interest_payment' });
  }
}

export default PaymentHelper; 