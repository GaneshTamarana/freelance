# Infrastructure & Shared Services

Eduprova relies on several shared services to maintain real-time performance and reliability.

## 🔐 Authentication & Security
- **JWT Strategy**: Backend uses Passport and JWT for stateless authentication.
- **RBAC**: Role-Based Access Control is enforced via the `@Roles()` decorator. Roles include `student`, `seller`, `client`, and `admin`.
- **HMAC Verification**: Razorpay webhooks and payment verifications use `crypto.createHmac('sha256', secret)`.

## 🔔 Notifications
- **Real-time**: Local Socket.io events for in-app toast notifications.
- **Push**: `Firebase Admin SDK` for mobile/browser push notifications.
- **Email**: Nodemailer (or equivalent) for transactional emails (e.g., password reset).

## 📅 Scheduler (Cron Jobs)
Managed via `@nestjs/schedule`:
- **Order Auto-Accept**: Runs daily to complete orders delivered > 3 days ago.
- **Fund Clearance**: Runs daily to clear pending seller payouts.
- **At-Risk Detection**: Scans active orders approaching deadlines and flags them for admin review.

## 📁 Media Management
- **Cloudinary**: Primary storage for images and small assets.
- **Mux**: Dedicated for premium video hosting and streaming.
- **Media Optimization**: Integrated cropping and transformation logic on upload.
 stone tracking.
- Dispute thread updates.
