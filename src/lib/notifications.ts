import { getDatabase } from './database';
import { ObjectId } from 'mongodb';
import { Notification } from '@/types/database';

// Email service configuration
const sgMail = require('@sendgrid/mail');
sgMail.setApiKey(process.env.SENDGRID_API_KEY);

interface EmailTemplate {
  subject: string;
  html: string;
  text: string;
}

class NotificationService {
  private db = getDatabase();

  // Create notification in database
  async createNotification(
    userId: ObjectId,
    title: string,
    message: string,
    type: 'info' | 'success' | 'warning' | 'error',
    category: 'project' | 'subsidy' | 'milestone' | 'system',
    actionUrl?: string
  ): Promise<ObjectId> {
    try {
      const db = await this.db;
      const notification: Notification = {
        userId,
        title,
        message,
        type,
        category,
        read: false,
        actionUrl,
        createdAt: new Date(),
      };

      const result = await db.collection('notifications').insertOne(notification);
      return result.insertedId;
    } catch (error) {
      console.error('Error creating notification:', error);
      throw error;
    }
  }

  // Send email notification
  async sendEmail(to: string, subject: string, html: string, text?: string): Promise<boolean> {
    try {
      if (!process.env.SENDGRID_API_KEY) {
        console.warn('SendGrid API key not configured, skipping email');
        return false;
      }

      const msg = {
        to,
        from: process.env.EMAIL_FROM || 'noreply@greendemo.com',
        subject,
        html,
        text: text || html.replace(/<[^>]*>/g, ''), // Strip HTML for text version
      };

      await sgMail.send(msg);
      console.log(`Email sent successfully to ${to}`);
      return true;
    } catch (error) {
      console.error('Error sending email:', error);
      return false;
    }
  }

  // Email templates
  private getEmailTemplate(type: string, data: any): EmailTemplate {
    const baseStyles = `
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #059669 0%, #10b981 100%); color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; background: #f9f9f9; }
        .footer { padding: 20px; text-align: center; color: #666; font-size: 12px; }
        .button { display: inline-block; padding: 12px 24px; background: #059669; color: white; text-decoration: none; border-radius: 5px; }
      </style>
    `;

    switch (type) {
      case 'project_submitted':
        return {
          subject: 'Project Submitted Successfully',
          html: `
            ${baseStyles}
            <div class="container">
              <div class="header">
                <h1>Project Submitted</h1>
              </div>
              <div class="content">
                <h2>Dear ${data.userName},</h2>
                <p>Your project "<strong>${data.projectTitle}</strong>" has been successfully submitted for review.</p>
                <p><strong>Project ID:</strong> ${data.projectId}</p>
                <p><strong>Requested Subsidy:</strong> ₹${data.requestedAmount}</p>
                <p>Our team will review your application within 5-7 business days.</p>
                <a href="${data.actionUrl}" class="button">View Project</a>
              </div>
              <div class="footer">
                <p>Green Hydrogen Subsidy Platform</p>
              </div>
            </div>
          `,
          text: `Dear ${data.userName}, your project "${data.projectTitle}" has been submitted successfully.`
        };

      case 'project_approved':
        return {
          subject: 'Project Approved - Congratulations!',
          html: `
            ${baseStyles}
            <div class="container">
              <div class="header">
                <h1>Project Approved!</h1>
              </div>
              <div class="content">
                <h2>Congratulations ${data.userName}!</h2>
                <p>Your project "<strong>${data.projectTitle}</strong>" has been approved.</p>
                <p><strong>Approved Subsidy:</strong> ₹${data.approvedAmount}</p>
                <p>You can now start working on your milestones. Complete each milestone to receive subsidy disbursements.</p>
                <a href="${data.actionUrl}" class="button">View Project Details</a>
              </div>
              <div class="footer">
                <p>Green Hydrogen Subsidy Platform</p>
              </div>
            </div>
          `,
          text: `Congratulations! Your project "${data.projectTitle}" has been approved for ₹${data.approvedAmount}.`
        };

      case 'milestone_completed':
        return {
          subject: 'Milestone Completed - Subsidy Disbursed',
          html: `
            ${baseStyles}
            <div class="container">
              <div class="header">
                <h1>Milestone Completed</h1>
              </div>
              <div class="content">
                <h2>Great progress, ${data.userName}!</h2>
                <p>Milestone "<strong>${data.milestoneTitle}</strong>" for project "${data.projectTitle}" has been verified.</p>
                <p><strong>Subsidy Disbursed:</strong> ₹${data.disbursedAmount}</p>
                <p><strong>Transaction Hash:</strong> ${data.transactionHash}</p>
                <a href="${data.actionUrl}" class="button">View Transaction</a>
              </div>
              <div class="footer">
                <p>Green Hydrogen Subsidy Platform</p>
              </div>
            </div>
          `,
          text: `Milestone "${data.milestoneTitle}" completed. ₹${data.disbursedAmount} disbursed.`
        };

      default:
        return {
          subject: 'Notification from Green Hydrogen Platform',
          html: `
            ${baseStyles}
            <div class="container">
              <div class="header">
                <h1>Notification</h1>
              </div>
              <div class="content">
                <h2>Dear User,</h2>
                <p>${data.message}</p>
              </div>
              <div class="footer">
                <p>Green Hydrogen Subsidy Platform</p>
              </div>
            </div>
          `,
          text: data.message
        };
    }
  }

  // Send notification with email
  async sendNotificationWithEmail(
    userId: ObjectId,
    userEmail: string,
    userName: string,
    type: string,
    data: any
  ): Promise<void> {
    try {
      // Create in-app notification
      const template = this.getEmailTemplate(type, { ...data, userName });

      await this.createNotification(
        userId,
        template.subject,
        template.text,
        data.notificationType || 'info',
        data.category || 'system',
        data.actionUrl
      );

      // Send email
      await this.sendEmail(userEmail, template.subject, template.html, template.text);
    } catch (error) {
      console.error('Error sending notification with email:', error);
      throw error;
    }
  }

  // Get user notifications
  async getUserNotifications(userId: ObjectId, limit: number = 50): Promise<Notification[]> {
    try {
      const db = await this.db;
      const notifications = await db.collection('notifications')
        .find({ userId })
        .sort({ createdAt: -1 })
        .limit(limit)
        .toArray();

      return notifications as Notification[];
    } catch (error) {
      console.error('Error getting user notifications:', error);
      throw error;
    }
  }

  // Mark notification as read
  async markAsRead(notificationId: ObjectId): Promise<boolean> {
    try {
      const db = await this.db;
      const result = await db.collection('notifications').updateOne(
        { _id: notificationId },
        {
          $set: {
            read: true,
            readAt: new Date()
          }
        }
      );

      return result.modifiedCount > 0;
    } catch (error) {
      console.error('Error marking notification as read:', error);
      return false;
    }
  }

  // Get unread notification count
  async getUnreadCount(userId: ObjectId): Promise<number> {
    try {
      const db = await this.db;
      const count = await db.collection('notifications').countDocuments({
        userId,
        read: false
      });

      return count;
    } catch (error) {
      console.error('Error getting unread count:', error);
      return 0;
    }
  }
}

export const notificationService = new NotificationService();
export default notificationService;
