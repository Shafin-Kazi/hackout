import Stripe from 'stripe';
import { getDatabase } from './database';
import { ObjectId } from 'mongodb';
import { Transaction } from '@/types/database';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-06-20',
});

interface PaymentIntent {
  id: string;
  amount: number;
  currency: string;
  status: string;
  clientSecret: string;
}

interface PaymentMethodData {
  type: 'card';
  card: {
    number: string;
    exp_month: number;
    exp_year: number;
    cvc: string;
  };
}

class PaymentService {
  private db = getDatabase();

  // Create payment intent for subsidy fees
  async createPaymentIntent(
    amount: number, // Amount in paise (₹1 = 100 paise)
    currency: string = 'inr',
    metadata: Record<string, string> = {}
  ): Promise<PaymentIntent> {
    try {
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to paise
        currency,
        metadata: {
          platform: 'green-hydrogen-subsidy',
          ...metadata,
        },
      });

      return {
        id: paymentIntent.id,
        amount: paymentIntent.amount,
        currency: paymentIntent.currency,
        status: paymentIntent.status,
        clientSecret: paymentIntent.client_secret!,
      };
    } catch (error) {
      console.error('Error creating payment intent:', error);
      throw new Error('Failed to create payment intent');
    }
  }

  // Confirm payment
  async confirmPayment(
    paymentIntentId: string,
    paymentMethodData: PaymentMethodData
  ): Promise<boolean> {
    try {
      const confirmedPayment = await stripe.paymentIntents.confirm(paymentIntentId, {
        payment_method: {
          type: paymentMethodData.type,
          card: paymentMethodData.card,
        },
      });

      return confirmedPayment.status === 'succeeded';
    } catch (error) {
      console.error('Error confirming payment:', error);
      return false;
    }
  }

  // Process application fee payment
  async processApplicationFee(
    userId: ObjectId,
    projectId: ObjectId,
    amount: number,
    paymentMethodId: string
  ): Promise<{ success: boolean; transactionId?: ObjectId; error?: string }> {
    try {
      // Create payment intent
      const paymentIntent = await this.createPaymentIntent(amount, 'inr', {
        userId: userId.toString(),
        projectId: projectId.toString(),
        type: 'application_fee',
      });

      // Confirm payment
      const payment = await stripe.paymentIntents.confirm(paymentIntent.id, {
        payment_method: paymentMethodId,
      });

      if (payment.status === 'succeeded') {
        // Record transaction in database
        const transaction: Transaction = {
          projectId,
          userId,
          subsidyRequestId: new ObjectId(), // Will be updated when subsidy request is created
          amount,
          type: 'fee_payment',
          status: 'completed',
          transactionHash: payment.id,
          fromAddress: 'stripe',
          toAddress: 'platform',
          createdAt: new Date(),
          completedAt: new Date(),
        };

        const db = await this.db;
        const result = await db.collection('transactions').insertOne(transaction);

        return {
          success: true,
          transactionId: result.insertedId,
        };
      }

      return {
        success: false,
        error: 'Payment failed',
      };
    } catch (error) {
      console.error('Error processing application fee:', error);
      return {
        success: false,
        error: 'Payment processing failed',
      };
    }
  }

  // Create customer
  async createCustomer(email: string, name: string, metadata: Record<string, string> = {}): Promise<string> {
    try {
      const customer = await stripe.customers.create({
        email,
        name,
        metadata: {
          platform: 'green-hydrogen-subsidy',
          ...metadata,
        },
      });

      return customer.id;
    } catch (error) {
      console.error('Error creating customer:', error);
      throw new Error('Failed to create customer');
    }
  }

  // Create setup intent for saving payment methods
  async createSetupIntent(customerId: string): Promise<string> {
    try {
      const setupIntent = await stripe.setupIntents.create({
        customer: customerId,
        payment_method_types: ['card'],
      });

      return setupIntent.client_secret!;
    } catch (error) {
      console.error('Error creating setup intent:', error);
      throw new Error('Failed to create setup intent');
    }
  }

  // Get customer payment methods
  async getCustomerPaymentMethods(customerId: string): Promise<any[]> {
    try {
      const paymentMethods = await stripe.paymentMethods.list({
        customer: customerId,
        type: 'card',
      });

      return paymentMethods.data.map(pm => ({
        id: pm.id,
        type: pm.type,
        card: {
          brand: pm.card?.brand,
          last4: pm.card?.last4,
          expMonth: pm.card?.exp_month,
          expYear: pm.card?.exp_year,
        },
      }));
    } catch (error) {
      console.error('Error getting payment methods:', error);
      return [];
    }
  }

  // Process refund
  async processRefund(
    paymentIntentId: string,
    amount?: number,
    reason: string = 'requested_by_customer'
  ): Promise<{ success: boolean; refundId?: string; error?: string }> {
    try {
      const refund = await stripe.refunds.create({
        payment_intent: paymentIntentId,
        amount: amount ? Math.round(amount * 100) : undefined, // Convert to paise if specified
        reason: reason as any,
      });

      if (refund.status === 'succeeded') {
        return {
          success: true,
          refundId: refund.id,
        };
      }

      return {
        success: false,
        error: 'Refund failed',
      };
    } catch (error) {
      console.error('Error processing refund:', error);
      return {
        success: false,
        error: 'Refund processing failed',
      };
    }
  }

  // Get payment details
  async getPaymentDetails(paymentIntentId: string): Promise<any> {
    try {
      const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

      return {
        id: paymentIntent.id,
        amount: paymentIntent.amount / 100, // Convert from paise to rupees
        currency: paymentIntent.currency,
        status: paymentIntent.status,
        created: new Date(paymentIntent.created * 1000),
        metadata: paymentIntent.metadata,
      };
    } catch (error) {
      console.error('Error getting payment details:', error);
      throw new Error('Failed to get payment details');
    }
  }

  // Handle webhook events
  async handleWebhook(rawBody: string, signature: string): Promise<boolean> {
    try {
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
      if (!webhookSecret) {
        throw new Error('Webhook secret not configured');
      }

      const event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);

      switch (event.type) {
        case 'payment_intent.succeeded':
          await this.handlePaymentSucceeded(event.data.object as any);
          break;
        case 'payment_intent.payment_failed':
          await this.handlePaymentFailed(event.data.object as any);
          break;
        case 'refund.created':
          await this.handleRefundCreated(event.data.object as any);
          break;
        default:
          console.log(`Unhandled event type: ${event.type}`);
      }

      return true;
    } catch (error) {
      console.error('Error handling webhook:', error);
      return false;
    }
  }

  // Handle successful payment
  private async handlePaymentSucceeded(paymentIntent: any): Promise<void> {
    try {
      const db = await this.db;

      // Update transaction status
      await db.collection('transactions').updateOne(
        { transactionHash: paymentIntent.id },
        {
          $set: {
            status: 'completed',
            completedAt: new Date(),
          },
        }
      );

      console.log(`Payment succeeded: ${paymentIntent.id}`);
    } catch (error) {
      console.error('Error handling payment succeeded:', error);
    }
  }

  // Handle failed payment
  private async handlePaymentFailed(paymentIntent: any): Promise<void> {
    try {
      const db = await this.db;

      // Update transaction status
      await db.collection('transactions').updateOne(
        { transactionHash: paymentIntent.id },
        {
          $set: {
            status: 'failed',
          },
        }
      );

      console.log(`Payment failed: ${paymentIntent.id}`);
    } catch (error) {
      console.error('Error handling payment failed:', error);
    }
  }

  // Handle refund created
  private async handleRefundCreated(refund: any): Promise<void> {
    try {
      const db = await this.db;

      // Create refund transaction record
      const refundTransaction: Transaction = {
        projectId: new ObjectId(), // Will be updated based on original transaction
        userId: new ObjectId(), // Will be updated based on original transaction
        subsidyRequestId: new ObjectId(),
        amount: refund.amount / 100, // Convert from paise
        type: 'refund',
        status: 'completed',
        transactionHash: refund.id,
        fromAddress: 'platform',
        toAddress: 'customer',
        createdAt: new Date(),
        completedAt: new Date(),
      };

      await db.collection('transactions').insertOne(refundTransaction);
      console.log(`Refund processed: ${refund.id}`);
    } catch (error) {
      console.error('Error handling refund created:', error);
    }
  }

  // Calculate application fee based on project cost
  calculateApplicationFee(projectCost: number): number {
    // 0.5% of project cost, minimum ₹500, maximum ₹50,000
    const feePercentage = 0.005;
    const calculatedFee = projectCost * feePercentage;
    const minFee = 500;
    const maxFee = 50000;

    return Math.max(minFee, Math.min(maxFee, calculatedFee));
  }

  // Get transaction history
  async getTransactionHistory(userId: ObjectId, limit: number = 50): Promise<Transaction[]> {
    try {
      const db = await this.db;
      const transactions = await db.collection('transactions')
        .find({ userId })
        .sort({ createdAt: -1 })
        .limit(limit)
        .toArray();

      return transactions as Transaction[];
    } catch (error) {
      console.error('Error getting transaction history:', error);
      throw error;
    }
  }
}

export const paymentService = new PaymentService();
export default paymentService;
