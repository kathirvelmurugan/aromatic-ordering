# Ram Aromatics Order Tool

A React-based interactive order management system for Ram Aromatics, designed to streamline the B2B ordering process with real-time WhatsApp notifications.

## Features

- **Role-based Access**: Toggle between Customer and Admin views
- **4-Phase Workflow**: 
  1. Customer product selection
  2. Admin pricing
  3. Customer adjustment
  4. Admin review
- **Real-time Updates**: Instant total calculation during quantity adjustments
- **WhatsApp Integration**: Automated notifications at key workflow transitions
- **Audit Trail**: Track order modifications with reasons
- **Responsive Design**: Works on desktop and mobile devices
- **Persistent State**: Uses localStorage to maintain session data

## Technical Stack

- React 18 with Hooks
- Vite for build tooling
- Tailwind CSS for styling
- localStorage for state persistence

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm run dev
   ```

3. Open your browser to http://localhost:5174

## Workflow Overview

### Phase 0: Initial Load
- Start a new order sequence

### Phase 1: Customer Product Selection
- Customer selects products and quantities
- Contact details are captured

### Phase 2: Admin Pricing
- Admin sets unit prices for products
- Optional quantity revisions with mandatory reasons

### Phase 3: Customer Adjustment
- Customer can adjust quantities in real-time
- Total updates instantly with visual feedback

### Phase 4: Admin Review
- Final order confirmation
- Comparison with original request
- Fulfillment initiation

## WhatsApp Integration

The application integrates with an external WhatsApp service:
- **Endpoint**: `https://savetron.2440066.xyz/savetron_123`
- **Authentication**: Instance ID and Access Token
- **Messaging**: Script injection technique to avoid CORS issues
- **Notifications**: Automated messages at key workflow transitions

## Customization

The application can be customized by modifying:
- Product catalog in the initialState
- WhatsApp API credentials
- Styling through Tailwind CSS classes
- Branding colors in tailwind.config.js