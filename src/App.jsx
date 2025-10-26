import { useState, useEffect } from 'react';
import './App.css';

function App() {
  // Global Constants
  const CURRENCY_CODE = 'en-IN';
  const CURRENCY_SYMBOL = 'INR';

  const WA_API = "https://savetron.2440066.xyz/savetron_123";
  const WA_INSTANCE_ID = "687FBFF84AF09";
  const WA_ACCESS_TOKEN = "66d137a48208a";

  // --- Utility Functions ---
  /**
   * Formats a number as Indian Rupees (₹).
   * @param {number} amount
   * @returns {string} Formatted currency string.
   */
  const formatCurrency = (amount) => {
    if (isNaN(amount) || amount === null) return '₹0';
    return new Intl.NumberFormat(CURRENCY_CODE, {
      style: 'currency',
      currency: CURRENCY_SYMBOL,
      maximumFractionDigits: 0
    }).format(amount);
  };

  /**
   * Product-to-Icon Mapping for Gamified UI
   */
  const PRODUCT_ICONS = {
    'RM01': '🔥', // Charcoal/Smoke
    'RM03': '🥥', // Coconut
    'RM07': '🪵', // Sawdust/Wood
    'RM10': '📊', // Joss Powder/Viscosity
    'RM13': '⚡', // Potassium Nitrate/Fire
    'RM19': '🍯', // Gum Damar/Resin
    'RM25': '🌸', // Vanillin/Sweetness
  };

  // --- State Management ---
  const initialState = {
    role: 'customer', 
    phase: 0, 
    isWhatsappEnabled: false,
    
    // Expanded product list
    products: [
      { id: 'RM01', name: 'Weightless Charcoal', basePrice: 4000, description: 'Ash 15-20%, Pack Size: 40 Kg' },
      { id: 'RM03', name: 'Coconut Shell Charcoal', basePrice: 3500, description: 'Ash 25-35%, Pack Size: 50 Kg' },
      { id: 'RM07', name: 'White Saw Dust', basePrice: 1200, description: 'Ash 0-5%, Bulk Density 0.25-0.35. Pack: 50 Kg' },
      { id: 'RM10', name: 'Joss Powder', basePrice: 7500, description: 'Ash 0-5%, Viscosity 42 Cups. Pack: 50 Kg' },
      { id: 'RM13', name: 'Potassium Nitrate', basePrice: 5800, description: '100% Solubility, Fire House Grade. Pack: 50 Kg' },
      { id: 'RM19', name: 'Gum Damar (Various Grades)', basePrice: 18000, description: 'Ash 0-5%. Grades: Crumbs, ABC, Dust. Pack: 25 Kg' },
      { id: 'RM25', name: 'Vanillin (China Origin)', basePrice: 25000, description: 'Aromatic Chemical, Pack sizes: 1, 5, 25 Kg' },
    ],
    
    order: [], // {id, name, requestedQty, unitPrice, finalQty}
    isFinalized: false, 
    customerDetails: { name: '', phone: '' },
    adminRevisionReason: null
  };

  const [state, setState] = useState(() => {
    const savedState = localStorage.getItem('pricingToolState');
    return savedState ? JSON.parse(savedState) : initialState;
  });

  // Contact modal state
  const [showContactModal, setShowContactModal] = useState(false);
  const [tempCustomerDetails, setTempCustomerDetails] = useState({ name: '', phone: '' });
  const [contactError, setContactError] = useState('');

  // Revision modal state
  const [showRevisionModal, setShowRevisionModal] = useState(false);
  const [revisionItem, setRevisionItem] = useState(null);
  const [revisionNewQuantity, setRevisionNewQuantity] = useState('');
  const [revisionReason, setRevisionReason] = useState('');
  const [revisionError, setRevisionError] = useState('');

  useEffect(() => {
    localStorage.setItem('pricingToolState', JSON.stringify(state));
  }, [state]);

  /**
   * Saves current state to localStorage and triggers a re-render.
   */
  const updateState = (newState) => {
    const oldPhase = state.phase;
    const updatedState = { ...state, ...newState };
    
    // Send notification on phase change
    if (updatedState.phase !== oldPhase) {
      sendWhatsAppNotification(oldPhase, updatedState.phase, updatedState);
    }
    
    setState(updatedState);
    localStorage.setItem('pricingToolState', JSON.stringify(updatedState));
  };

  // --- WhatsApp Messaging ---
  /**
   * Constructs and sends the WhatsApp message using script injection to bypass CORS.
   * @param {string} phone 10-digit phone number.
   * @param {string} rawMessage The message content.
   */
  const sendWhatsAppMessage = (phone, rawMessage) => {
    if (!state.isWhatsappEnabled) {
      console.log("WhatsApp sending is currently DISABLED by Admin.");
      return;
    }

    if (!phone || phone.length !== 10) {
      console.error("Invalid phone number for WhatsApp message.");
      return;
    }

    // Add footer to all messages
    const messageWithFooter = `${rawMessage}\n\nPowered by *Everyday Ai Labs* | +91-7314851888`;

    const encodedMessage = encodeURIComponent(messageWithFooter);
    const cacheBuster = new Date().getTime(); 

    // Construct the API URL
    const apiUrl = `${WA_API}?phone=${phone}&instance_id=${WA_INSTANCE_ID}&access_token=${WA_ACCESS_TOKEN}&message=${encodedMessage}&_t=${cacheBuster}`;
    
    console.log(`Attempting to send WhatsApp message to ${phone} via script injection...`);
    
    // --- Script Injection Method to resolve "Failed to fetch" CORS issue ---
    const script = document.createElement('script');
    script.src = apiUrl;
    
    // Clean up the injected script element after load/error
    script.onload = () => {
      console.log('WhatsApp request script loaded successfully (request sent).');
      script.remove();
    };
    script.onerror = (e) => {
      console.error('WhatsApp request script failed to load (possible server/network error on external API):', e);
      script.remove();
    };
    
    // Append the script to the document body to trigger the GET request
    document.body.appendChild(script);
  };

  /**
   * Creates the message based on the current phase and triggers the sender.
   * @param {string} oldPhase 
   * @param {string} newPhase 
   * @param {object} currentState 
   */
  const sendWhatsAppNotification = (oldPhase, newPhase, currentState) => {
    const { customerDetails, order, adminRevisionReason } = currentState;
    
    // CRITICAL CHECK: If disabled, don't build the message or show animation
    if (!currentState.isWhatsappEnabled) {
      console.log("WhatsApp notifications disabled. Skipping message.");
      return;
    }

    if (!customerDetails || !customerDetails.phone || customerDetails.phone.length !== 10) {
      console.warn("Customer details missing or phone number invalid. Skipping WhatsApp notification.");
      return;
    }

    let message = '';
    const customerName = customerDetails.name || 'Valued Client';
    const { currentTotal } = calculateTotals(order);
    // Human-friendly timestamp
    const timestamp = new Date().toLocaleString(CURRENCY_CODE, { dateStyle: 'medium', timeStyle: 'short' });

    // Phase 1 message (No pricing details needed)
    const draftSummary = order.map(item => `*${item.name}*: ${item.requestedQty} packs`).join('\n');

    // Phase 2/3 message (Includes prices/totals)
    const quoteSummary = order.map(item => {
      const qty = item.finalQty !== undefined ? item.finalQty : item.requestedQty || 0;
      const price = item.unitPrice || 0;
      return `*${item.name}*: ${qty} packs @ ${formatCurrency(price)}/pack`;
    }).join('\n');

    // --- Define Messages based on Phase Change ---
    if (oldPhase < 2 && newPhase === 2) {
      // Phase 1 -> Phase 2: Order Submission (Humanized)
      message = `*Ram Aromatics Order Submitted* 
---
Hello ${customerName},

Thank you for placing your order! 

*Order Details (${timestamp}):*
${draftSummary}

Our team is now applying the best market pricing. We'll send your interactive quote link and total *very soon*!`;
    } else if (oldPhase < 3 && newPhase === 3 && order.some(i => i.unitPrice > 0)) {
      // Phase 2 -> Phase 3: Price Quote Sent (Humanized)
      let revisionText = '';
      if (adminRevisionReason) {
        revisionText = `\n\n*! IMPORTANT: REVISED ORDER ALERT !*\nThe Admin had to adjust the quantity for feasibility due to: _${adminRevisionReason}_. Please review the updated quantities below.`;
      }

      const status = adminRevisionReason ? 'Revised Quote Ready!' : 'Your Quote is Ready!';

      message = `*Ram Aromatics: ${status}* 
---
Hello ${customerName},

Your *Interactive Quote* is now ready for your review and adjustment! ${revisionText}

*Quote Summary:*
${quoteSummary}

*Initial Total:* ${formatCurrency(currentTotal)}

Please click through to adjust quantities until you're satisfied, then click 'Finalize Order'.`;
    } else if (oldPhase < 4 && newPhase === 4 && currentState.isFinalized) {
      // Phase 3 -> Phase 4: Order Finalized (Humanized)
      message = `*Order Confirmation: Locked* 
---
Hello ${customerName},

Your *Final Confirmed Order* has been successfully locked for processing at ${timestamp}.

*Final Order Breakdown:*
${quoteSummary}

*FINAL TRANSACTION TOTAL:* ${formatCurrency(currentTotal)}

_System Status: Order is secured. We are initiating the fulfillment process now!_`;
    }

    if (message) {
      sendWhatsAppMessage(customerDetails.phone, message);
    }
  };

  /**
   * Calculates the current total.
   */
  const calculateTotals = (orderItems) => {
    const items = orderItems || state.order;
    const currentTotal = items.reduce((acc, item) => {
      const qty = item.finalQty !== undefined ? item.finalQty : item.requestedQty || 0;
      return acc + (qty * (item.unitPrice || 0));
    }, 0);

    return { currentTotal };
  };

  // --- Core Interactions ---
  const toggleRole = () => {
    const newRole = state.role === 'customer' ? 'admin' : 'customer';
    updateState({ role: newRole });
  };

  const startNewOrder = () => {
    localStorage.removeItem('pricingToolState');
    // Keep WA status from initial load but reset everything else
    updateState({ ...initialState, isWhatsappEnabled: state.isWhatsappEnabled, phase: 1, order: [], isFinalized: false, adminRevisionReason: null }); 
  };

  // --- WhatsApp Toggle Handler ---
  const toggleWhatsapp = () => {
    const newStatus = !state.isWhatsappEnabled;
    updateState({ isWhatsappEnabled: newStatus });
  };

  // --- Contact Modal Handlers ---
  const openContactModal = () => {
    setTempCustomerDetails({ 
      name: state.customerDetails.name || '', 
      phone: state.customerDetails.phone || '' 
    });
    setContactError('');
    setShowContactModal(true);
  };

  const closeContactModal = () => {
    setShowContactModal(false);
    setContactError('');
  };

  const handleContactSubmit = (e) => {
    e.preventDefault();
    const { name, phone } = tempCustomerDetails;
    
    if (!name.trim()) {
      setContactError('Please enter a valid name');
      return;
    }
    
    if (!phone || phone.length !== 10 || !/^\d{10}$/.test(phone)) {
      setContactError('Please enter a valid 10-digit phone number');
      return;
    }
    
    updateState({ customerDetails: { name, phone } });
    closeContactModal();
    
    // If we're in phase 1, move to phase 2 after saving details
    if (state.phase === 1) {
      updateState({ phase: 2 });
    }
  };

  // --- Revision Modal Handlers ---
  const openRevisionModal = (item) => {
    setRevisionItem(item);
    setRevisionNewQuantity(item.requestedQty);
    setRevisionReason(state.adminRevisionReason || '');
    setRevisionError('');
    setShowRevisionModal(true);
  };

  const closeRevisionModal = () => {
    setShowRevisionModal(false);
    setRevisionItem(null);
    setRevisionNewQuantity('');
    setRevisionReason('');
    setRevisionError('');
  };

  const handleRevisionSubmit = (e) => {
    e.preventDefault();
    
    if (!revisionReason.trim()) {
      setRevisionError('Revision reason is mandatory');
      return;
    }
    
    const newQty = parseInt(revisionNewQuantity);
    if (isNaN(newQty) || newQty < 0 || newQty > 99999) {
      setRevisionError('Quantity must be between 0 and 99999');
      return;
    }
    
    const newOrder = state.order.map(item => {
      if (item.id === revisionItem.id) {
        return { 
          ...item, 
          requestedQty: newQty, 
          isRevised: true, 
          revisionReason: revisionReason
        };
      }
      return item;
    }).filter(item => item.requestedQty > 0);
    
    closeRevisionModal();
    updateState({ order: newOrder, adminRevisionReason: revisionReason });
  };

  // --- View Logic ---
  /**
   * Renders the view for the current state and role.
   */
  const renderInitialLoad = () => {
    return (
      <div className="text-center py-8 max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-extrabold header-gradient py-2">
            RAM AROMATICS
          </h1>
          <p className="text-lg text-gray-600 mt-2">
            Order Matrix Interface
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="glossy-card p-4">
            <div className="text-2xl mb-2">🚀</div>
            <h3 className="font-bold text-blue-600 mb-1">Fast Ordering</h3>
            <p className="text-sm text-gray-600">Submit orders in seconds</p>
          </div>
          <div className="glossy-card p-4">
            <div className="text-2xl mb-2">📱</div>
            <h3 className="font-bold text-green-600 mb-1">Real-time Updates</h3>
            <p className="text-sm text-gray-600">WhatsApp notifications</p>
          </div>
          <div className="glossy-card p-4">
            <div className="text-2xl mb-2">🎯</div>
            <h3 className="font-bold text-blue-600 mb-1">Precision Pricing</h3>
            <p className="text-sm text-gray-600">Accurate quotes</p>
          </div>
        </div>
        
        <button 
          onClick={startNewOrder}
          className="glossy-button px-8 py-4 text-xl rounded-xl font-bold"
        >
          <span className="mr-2">📋</span>
          START NEW ORDER
        </button>
      </div>
    );
  };

  // --- Phase 1: Customer Initial Order Placement ---
  const renderCustomerDraftPhase = () => {
    const { products, order } = state;

    const updateDraft = (id, qty) => {
      let newOrder = [...order];
      const existingItemIndex = newOrder.findIndex(item => item.id === id);
      
      if (existingItemIndex >= 0) {
        if (qty > 0) {
          newOrder[existingItemIndex].requestedQty = qty;
        } else {
          newOrder = newOrder.filter(item => item.id !== id);
        }
      } else if (qty > 0) {
        const product = products.find(p => p.id === id);
        newOrder.push({
          id,
          name: product.name,
          requestedQty: qty,
        });
      }
      
      updateState({ order: newOrder, isFinalized: false });
    };

    const productListHTML = products.map(p => {
      const currentItem = order.find(i => i.id === p.id);
      const quantity = currentItem ? currentItem.requestedQty : ''; 
      return (
        <div key={p.id} className="glossy-card p-4 mb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="text-2xl mr-3">{PRODUCT_ICONS[p.id]}</div>
              <div>
                <p className="font-bold text-gray-800">{p.name}</p>
                <p className="text-xs text-gray-600">{p.description}</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <input 
                type="number" 
                value={quantity || ''} 
                min="0" 
                max="99999" 
                className="glossy-input w-24 text-center" 
                placeholder="Qty" 
                onChange={(e) => updateDraft(p.id, parseInt(e.target.value) || 0)}
              />
              <span className="text-xs text-gray-500">packs</span>
            </div>
          </div>
        </div>
      );
    });

    const handleSubmitDraft = () => {
      if (state.order.length > 0) {
        if (!state.customerDetails.name || !state.customerDetails.phone) {
          openContactModal();
        } else {
          updateState({ phase: 2 });
        }
      }
    };

    return (
      <div className="max-w-4xl mx-auto w-full px-4">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold header-gradient">
            <span className="mr-2">📋</span>
            PHASE 1: Raw Material Selection
          </h2>
          <div className="glossy-badge text-xs">
            REQUEST MODE
          </div>
        </div>

        {/* Customer Details Display */}
        {state.customerDetails.name && state.customerDetails.phone && (
          <div className="glossy-card p-3 mb-4 flex flex-col sm:flex-row items-center justify-between gap-2">
            <div className="flex items-center text-sm">
              <span className="text-blue-600 mr-1">👤</span>
              <span className="font-medium text-gray-700">Client:</span>
              <span className="font-bold text-gray-800 ml-1">{state.customerDetails.name}</span>
              <span className="mx-2 text-gray-400">|</span>
              <span className="text-blue-600 mr-1">📱</span>
              <span className="font-medium text-gray-700">Mobile:</span>
              <span className="font-bold text-gray-800 ml-1">{state.customerDetails.phone}</span>
            </div>
            <button 
              onClick={openContactModal}
              className="text-blue-600 hover:text-blue-800 transition-colors text-sm flex items-center"
            >
              <span className="mr-1">✏️</span>
              Edit
            </button>
          </div>
        )}

        <div className="glossy-card p-4 mb-6">
          <p className="text-gray-600 text-sm">
            Enter desired packs for required materials. Your selections will be sent to our pricing team.
          </p>
        </div>

        <div className="max-h-[50vh] overflow-y-auto p-1 space-y-2 mb-6">
          {productListHTML}
        </div>

        <div className="text-center">
          <button 
            onClick={handleSubmitDraft}
            disabled={state.order.length === 0}
            className={`glossy-button px-6 py-3 text-lg rounded-lg ${
              state.order.length === 0 
                ? 'opacity-50 cursor-not-allowed bg-gray-400' 
                : ''
            }`}
          >
            <span className="mr-2">📤</span>
            SUBMIT FOR PRICING
          </button>
        </div>
      </div>
    );
  };

  // --- Phase 2: Customer Waiting for Admin ---
  const renderCustomerWaitingPhase = () => {
    return (
      <div className="text-center py-12 max-w-2xl mx-auto">
        <div className="text-5xl animate-pulse mb-6">⏳</div>
        
        <h2 className="text-3xl font-bold text-gray-800 mb-4">
          SYSTEM PROCESSING
        </h2>
        
        {/* Customer Details Display */}
        {state.customerDetails.name && state.customerDetails.phone && (
          <div className="glossy-card p-3 mb-6 inline-flex items-center text-sm">
            <span className="text-blue-600 mr-1">👤</span>
            <span className="font-medium text-gray-700">Client:</span>
            <span className="font-bold text-gray-800 ml-1">{state.customerDetails.name}</span>
            <span className="mx-2 text-gray-400">|</span>
            <span className="text-blue-600 mr-1">📱</span>
            <span className="font-medium text-gray-700">Mobile:</span>
            <span className="font-bold text-gray-800 ml-1">{state.customerDetails.phone}</span>
          </div>
        )}
        
        <div className="glossy-card p-6">
          <p className="text-gray-600 mb-4">
            Your order request has been logged. Our pricing team is currently processing market prices.
          </p>
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
            <p className="font-medium text-blue-700">
              📊 STATUS: PRICE MATRIX ENGAGED
            </p>
            <p className="text-gray-600 text-sm mt-1">
              (Admin access required to proceed)
            </p>
          </div>
        </div>
      </div>
    );
  };

  // --- Phase 2: Admin Pricing Input ---
  const renderAdminPricingPhase = () => {
    const { order } = state;
    const productDataMap = state.products.reduce((map, p) => {
      map[p.id] = p;
      return map;
    }, {});

    const updateOrderPrice = (id, price) => {
      const newOrder = state.order.map(item => {
        if (item.id === id) {
          return { ...item, unitPrice: price };
        }
        return item;
      });
      setState(prevState => ({ ...prevState, order: newOrder }));
    };

    const orderListHTML = order.map(item => (
      <tr key={item.id} className="border-b border-gray-200 hover:bg-gray-50">
        <td className="px-4 py-3">
          <div className="flex items-center">
            <span className="text-xl mr-2">{PRODUCT_ICONS[item.id]}</span>
            <div>
              <span className="font-bold text-gray-800">{item.name}</span>
            </div>
          </div>
        </td>
        <td className="px-4 py-3 text-center font-bold text-blue-700">
          <div className="flex items-center justify-center">
            <span>{item.requestedQty}</span>
            {item.isRevised && <span className="text-xs font-normal ml-1 text-yellow-600">(Revised)</span>}
            <button 
              onClick={() => openRevisionModal(item)}
              className="ml-2 text-yellow-600 hover:text-yellow-800"
              title="Edit quantity"
            >
              ✏️
            </button>
          </div>
        </td>
        <td className="px-4 py-3">
          <div className="relative">
            <input 
              type="number" 
              min="1" 
              step="1" 
              value={item.unitPrice || productDataMap[item.id]?.basePrice || ''} 
              className="glossy-input w-full text-right" 
              placeholder="Price" 
              onChange={(e) => updateOrderPrice(item.id, parseInt(e.target.value) || 0)}
            />
            <div className="absolute inset-y-0 left-2 flex items-center text-gray-500 text-sm">
              ₹
            </div>
          </div>
        </td>
        <td className="px-4 py-3 text-right font-bold text-green-700">
          {item.unitPrice ? formatCurrency(item.requestedQty * item.unitPrice) : '---'}
        </td>
      </tr>
    ));

    const handleApplyPrices = () => {
      const finalOrder = state.order.map(item => ({ ...item, finalQty: item.requestedQty }));
      updateState({ phase: 3, order: finalOrder, isFinalized: false });
    };

    const allPriced = state.order.every(item => item.unitPrice > 0);
    const { currentTotal } = calculateTotals();

    return (
      <div className="max-w-4xl mx-auto w-full px-4">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold header-gradient">
            <span className="mr-2">🏷️</span>
            PHASE 2: ADMIN PRICING
          </h2>
          <div className="glossy-badge bg-gradient-to-r from-blue-100 to-green-100 border-blue-200 text-xs">
            DATA INPUT MODE
          </div>
        </div>

        {/* Customer Details Display */}
        {state.customerDetails.name && state.customerDetails.phone && (
          <div className="glossy-card p-3 mb-4 flex items-center text-sm">
            <span className="text-blue-600 mr-1">👤</span>
            <span className="font-medium text-gray-700">Client:</span>
            <span className="font-bold text-gray-800 ml-1">{state.customerDetails.name}</span>
            <span className="mx-2 text-gray-400">|</span>
            <span className="text-blue-600 mr-1">📱</span>
            <span className="font-medium text-gray-700">Mobile:</span>
            <span className="font-bold text-gray-800 ml-1">{state.customerDetails.phone}</span>
          </div>
        )}

        <div className="glossy-card p-4 mb-6">
          <p className="text-gray-600 text-sm">
            Set the current unit price for each product. You can revise quantities if necessary (requires mandatory reason).
          </p>
        </div>

        <div className="glossy-card overflow-hidden mb-6">
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Product</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase">Qty</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Unit Price</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {orderListHTML}
              </tbody>
              <tfoot className="bg-gray-100 border-t-2 border-blue-200">
                <tr>
                  <td colSpan="3" className="px-4 py-3 text-right font-bold text-gray-800">
                    TOTAL:
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-green-700">
                    {formatCurrency(currentTotal)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        <div className="text-center">
          <button 
            onClick={handleApplyPrices}
            disabled={!allPriced}
            className={`glossy-button px-6 py-3 text-lg rounded-lg ${
              !allPriced 
                ? 'opacity-50 cursor-not-allowed bg-gray-400' 
                : ''
            }`}
          >
            <span className="mr-2">📡</span>
            TRANSMIT QUOTE
          </button>
        </div>
      </div>
    );
  };

  // --- Phase 3/4: Customer Interactive Adjustment & Finalization ---
  const renderCustomerAdjustmentPhase = () => {
    const { order, isFinalized, adminRevisionReason } = state;
    const { currentTotal } = calculateTotals();

    const handleAdjustment = (id, action) => {
      if (isFinalized) return;

      let newOrder = [...state.order];
      const itemIndex = newOrder.findIndex(item => item.id === id);

      if (itemIndex === -1) return;

      let newQty = newOrder[itemIndex].finalQty;

      if (action === 'increment') {
        newQty = Math.min(newQty + 1, 99999);
      } else if (action === 'decrement' && newQty > 0) {
        newQty -= 1;
      } else if (action === 'remove') {
        newOrder = newOrder.filter(item => item.id !== id);
        updateState({ order: newOrder, isFinalized: false });
        return;
      }

      if (newQty === 0) {
        newOrder = newOrder.filter(item => item.id !== id);
      } else {
        newOrder[itemIndex].finalQty = newQty;
      }

      updateState({ order: newOrder, isFinalized: false });
    };

    const orderListHTML = order.map(item => (
      <div key={item.id} className="glossy-card p-4 mb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <span className="text-2xl mr-3">{PRODUCT_ICONS[item.id]}</span>
            <div>
              <p className="font-bold text-gray-800">{item.name}</p>
              <p className="text-sm text-gray-600">
                UNIT PRICE: <span className="font-semibold text-green-700">{formatCurrency(item.unitPrice)}/Pack</span>
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <div className={`flex items-center space-x-2 ${isFinalized ? 'opacity-50 pointer-events-none' : ''}`}>
              <button 
                onClick={() => handleAdjustment(item.id, 'decrement')}
                className="w-8 h-8 bg-red-500 hover:bg-red-600 text-white rounded-full font-bold text-sm"
                title="Decrease Quantity"
              >
                -
              </button>
              <span className="w-12 text-center font-bold text-yellow-600">{item.finalQty}</span>
              <button 
                onClick={() => handleAdjustment(item.id, 'increment')}
                className="w-8 h-8 bg-green-500 hover:bg-green-600 text-white rounded-full font-bold text-sm"
                title="Increase Quantity"
              >
                +
              </button>
            </div>

            <div className="text-right min-w-[80px]">
              <div className="text-xs text-gray-600">SUBTOTAL</div>
              <div className="font-bold text-green-700">{formatCurrency(item.finalQty * item.unitPrice)}</div>
            </div>

            {!isFinalized && (
              <button 
                onClick={() => handleAdjustment(item.id, 'remove')}
                className="w-6 h-6 text-gray-500 hover:text-red-500"
                title="Remove Item"
              >
                🗑️
              </button>
            )}
          </div>
        </div>
      </div>
    ));

    return (
      <div className="max-w-4xl mx-auto w-full px-4">
        <div className="flex items-center justify-between mb-6">
          <h2 className={`text-2xl font-bold ${isFinalized ? 'header-gradient' : 'text-yellow-700'}`}>
            <span className="mr-2">{isFinalized ? '🔒' : '🎮'}</span>
            {isFinalized ? 'ORDER LOCKED' : 'PHASE 3: ADJUSTMENT'}
          </h2>
          <div className={`glossy-badge text-xs ${isFinalized ? 'bg-gradient-to-r from-green-100 to-blue-100 border-green-200' : 'bg-gradient-to-r from-yellow-100 to-orange-100 border-yellow-200'}`}>
            {isFinalized ? 'PROCESSING' : 'CLIENT CONTROL'}
          </div>
        </div>
        
        {/* Customer Details Display */}
        {state.customerDetails.name && state.customerDetails.phone && (
          <div className="glossy-card p-3 mb-4 flex flex-col sm:flex-row items-center justify-between gap-2">
            <div className="flex items-center text-sm">
              <span className="text-blue-600 mr-1">👤</span>
              <span className="font-medium text-gray-700">Client:</span>
              <span className="font-bold text-gray-800 ml-1">{state.customerDetails.name}</span>
              <span className="mx-2 text-gray-400">|</span>
              <span className="text-blue-600 mr-1">📱</span>
              <span className="font-medium text-gray-700">Mobile:</span>
              <span className="font-bold text-gray-800 ml-1">{state.customerDetails.phone}</span>
            </div>
            <button 
              onClick={openContactModal}
              className="text-blue-600 hover:text-blue-800 transition-colors text-sm flex items-center"
            >
              <span className="mr-1">✏️</span>
              Edit
            </button>
          </div>
        )}
        
        {/* Status/Revision Alert Box */}
        {isFinalized ? (
          <div className="glossy-card p-4 mb-6 border-l-4 border-green-500 bg-gradient-to-r from-green-50 to-transparent">
            <div className="flex flex-col md:flex-row justify-between items-center">
              <div className="flex items-center mb-2 md:mb-0">
                <span className="text-xl mr-2 text-green-600">✅</span>
                <div>
                  <p className="font-bold text-green-700">
                    ORDER SUBMITTED SUCCESSFULLY
                  </p>
                </div>
              </div>
              <button 
                onClick={() => updateState({ phase: 3, isFinalized: false })}
                className="glossy-button px-4 py-2 bg-gradient-to-r from-gray-500 to-gray-600 hover:from-yellow-500 hover:to-yellow-600 text-sm"
              >
                <span className="mr-1">↩️</span>
                RE-OPEN
              </button>
            </div>
          </div>
        ) : adminRevisionReason ? (
          <div className="glossy-card p-4 mb-6 border-l-4 border-yellow-500 bg-gradient-to-r from-yellow-50 to-transparent">
            <div className="flex items-start">
              <span className="text-lg mr-2 text-yellow-600">⚠️</span>
              <div>
                <p className="font-bold text-yellow-700 mb-1">
                  ADMIN REVISION: Order was revised by Admin
                </p>
                <p className="text-sm text-gray-700">
                  Reason: <span className="italic text-blue-600">{adminRevisionReason}</span>
                </p>
              </div>
            </div>
          </div>
        ) : null}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Quote Adjustment Panel */}
          <div className="lg:col-span-2">
            <div className="glossy-card p-4 mb-4">
              <p className="text-gray-600 text-sm">
                {isFinalized ? 'Final order details for fulfillment' : 'Adjust quantities until satisfied, then finalize'}
              </p>
            </div>

            <div className="max-h-[50vh] overflow-y-auto p-1 space-y-2">
              {orderListHTML}
              {order.length === 0 && (
                <div className="glossy-card p-8 text-center">
                  <span className="text-3xl mb-2 block">📦</span>
                  <p className="text-gray-600">
                    NO ACTIVE ITEMS. Begin a new request.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Summary Panel */}
          <div className="sticky top-4 h-fit">
            <div className="glossy-card p-4">
              <div className="space-y-3 mb-4">
                <div className="flex justify-between items-center pb-2 border-b border-gray-200">
                  <span className="text-gray-700">ITEMS:</span>
                  <span className="font-bold text-blue-700">{order.length}</span>
                </div>
                
                <div className="flex justify-between items-center pb-2 border-b border-gray-200">
                  <span className="text-gray-700">TOTAL PACKS:</span>
                  <span className="font-bold text-green-700">
                    {order.reduce((acc, item) => acc + (item.finalQty || 0), 0)}
                  </span>
                </div>
                
                <div className="flex justify-between items-center pt-2">
                  <span className="text-gray-700">TOTAL:</span>
                  <span className="font-bold text-xl header-gradient">
                    {formatCurrency(currentTotal)}
                  </span>
                </div>
              </div>

              <button 
                onClick={() => updateState({ phase: 4, isFinalized: true })}
                disabled={order.length === 0 || isFinalized}
                className={`glossy-button w-full py-3 text-lg rounded-lg ${
                  order.length === 0 || isFinalized
                    ? 'opacity-50 cursor-not-allowed bg-gray-400' 
                    : ''
                }`}
              >
                <span className="mr-2">🔒</span>
                FINALIZE ORDER
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // --- Admin Waiting Phase (Phase 1 Customer Draft) ---
  const renderAdminWaitingPhase = () => {
    return (
      <div className="text-center py-12 max-w-2xl mx-auto">
        <div className="text-5xl animate-bounce mb-6">📦</div>
        
        <h2 className="text-3xl font-bold text-gray-800 mb-4">
          AWAITING CLIENT REQUEST
        </h2>
        
        <div className="glossy-card p-6">
          <p className="text-gray-600 mb-4">
            Client is currently selecting the materials they require.
          </p>
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
            <p className="font-medium text-blue-700">
              📊 STATUS: MONITORING CLIENT INPUT
            </p>
          </div>
        </div>
      </div>
    );
  };

  // --- Admin Review Phase (Phase 3/4) ---
  const renderAdminReviewPhase = () => {
    const { order, isFinalized } = state;
    const adminRevisionReason = state.adminRevisionReason;

    // Get original request quantities (before client adjustments)
    const originalRequest = state.order.map(item => ({
      id: item.id,
      name: item.name,
      requestedQty: item.requestedQty,
      unitPrice: item.unitPrice, 
      subtotal: item.requestedQty * (item.unitPrice || 0)
    }));
    const originalTotal = originalRequest.reduce((acc, item) => acc + item.subtotal, 0);

    // Get final confirmed order
    const finalConfirmed = order.filter(item => item.finalQty > 0);
    const finalTotal = finalConfirmed.reduce((acc, item) => acc + (item.finalQty * item.unitPrice), 0);

    const finalOrderHTML = finalConfirmed.map(item => (
      <tr key={item.id} className="border-b border-gray-200 hover:bg-gray-50">
        <td className="px-4 py-3">
          <div className="flex items-center">
            <span className="text-xl mr-2">{PRODUCT_ICONS[item.id]}</span>
            <span className="font-bold text-gray-800">{item.name}</span>
          </div>
        </td>
        <td className="px-4 py-3 text-center font-bold text-green-700">
          {item.finalQty}
        </td>
        <td className="px-4 py-3 text-right text-blue-700">
          {formatCurrency(item.unitPrice)}
        </td>
        <td className="px-4 py-3 text-right font-bold text-green-700">
          {formatCurrency(item.finalQty * item.unitPrice)}
        </td>
      </tr>
    ));

    const originalRequestHTML = originalRequest.map(item => {
      const finalItem = finalConfirmed.find(f => f.id === item.id);
      let qtyDiff = item.requestedQty - (finalItem ? finalItem.finalQty : 0);
      let diffText;

      if (item.unitPrice === undefined) {
        diffText = '(Not Priced)';
      } else if (qtyDiff === item.requestedQty) {
        diffText = `(-${item.requestedQty} REMOVED)`;
      } else if (qtyDiff > 0) {
        diffText = `(-${qtyDiff} Packs)`;
      } else if (qtyDiff < 0) {
        diffText = `(+${Math.abs(qtyDiff)} Packs)`;
      } else {
        diffText = '';
      }

      return (
        <tr key={item.id} className="text-gray-600 border-b border-gray-200 hover:bg-gray-50">
          <td className="px-3 py-2">
            <div className="flex items-center">
              <span className="text-sm mr-1">{PRODUCT_ICONS[item.id]}</span>
              {item.name}
            </div>
          </td>
          <td className="px-3 py-2 text-center">
            <div className="font-medium text-gray-800">{item.requestedQty}</div>
            <div className={`text-xs font-semibold mt-1 ${
              diffText.includes('-') ? 'text-red-500' : 
              (diffText.includes('+') ? 'text-green-600' : 'text-gray-500')
            }`}>
              {diffText}
            </div>
          </td>
          <td className="px-3 py-2 text-right">
            {item.unitPrice ? formatCurrency(item.unitPrice) : '---'}
          </td>
          <td className="px-3 py-2 text-right font-medium">
            {formatCurrency(item.subtotal)}
          </td>
        </tr>
      );
    });

    return (
      <div className="max-w-6xl mx-auto w-full px-4">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold header-gradient">
            <span className="mr-2">✅</span>
            PHASE 4: ADMIN REVIEW
          </h2>
          <div className="glossy-badge bg-gradient-to-r from-purple-100 to-blue-100 border-purple-200 text-xs">
            TRANSACTION LOG
          </div>
        </div>
        
        {/* Customer Details Display */}
        {state.customerDetails.name && state.customerDetails.phone && (
          <div className="glossy-card p-3 mb-4 flex items-center text-sm">
            <span className="text-blue-600 mr-1">👤</span>
            <span className="font-medium text-gray-700">Client:</span>
            <span className="font-bold text-gray-800 ml-1">{state.customerDetails.name}</span>
            <span className="mx-2 text-gray-400">|</span>
            <span className="text-blue-600 mr-1">📱</span>
            <span className="font-medium text-gray-700">Mobile:</span>
            <span className="font-bold text-gray-800 ml-1">{state.customerDetails.phone}</span>
          </div>
        )}
        
        {/* Status Bar */}
        <div className={`glossy-card p-4 mb-6 border-l-4 ${
          isFinalized ? 'border-green-500 bg-gradient-to-r from-green-50 to-transparent' : 'border-yellow-500 bg-gradient-to-r from-yellow-50 to-transparent'
        }`}>
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="flex items-center mb-2 md:mb-0">
              <span className="text-xl mr-2">
                {isFinalized ? '📦' : '⏳'}
              </span>
              <div>
                <p className={`font-bold ${
                  isFinalized ? 'text-green-700' : 'text-yellow-700'
                }`}>
                  STATUS: {isFinalized ? 'ORDER LOCKED' : 'CLIENT ADJUSTMENT ACTIVE'}
                </p>
              </div>
            </div>
            {adminRevisionReason && (
              <div className="mt-2 md:mt-0 p-2 bg-yellow-100 rounded border border-yellow-200">
                <p className="text-xs text-yellow-700">
                  <span className="font-bold">REVISION:</span> {adminRevisionReason}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Final Confirmed Order */}
          <div>
            <div className="glossy-card p-4 mb-4">
              <div className="flex items-center">
                <span className="text-lg mr-2 text-green-600">📋</span>
                <h3 className="font-extrabold text-gray-800">FINAL CONFIRMED ORDER</h3>
              </div>
            </div>
            
            <div className="glossy-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Product</th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700">Qty</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700">Unit Price</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {finalOrderHTML}
                  </tbody>
                  <tfoot className="bg-gray-100 border-t-2 border-green-200">
                    <tr>
                      <td colSpan="3" className="px-4 py-3 text-right font-bold text-gray-800">
                        FINAL TOTAL:
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-green-700">
                        {formatCurrency(finalTotal)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>

          {/* Original Request Comparison */}
          <div>
            <div className="glossy-card p-4 mb-4">
              <div className="flex items-center">
                <span className="text-lg mr-2 text-yellow-600">📋</span>
                <h3 className="font-extrabold text-gray-800">ORIGINAL REQUEST</h3>
              </div>
            </div>
            
            <div className="glossy-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">Product</th>
                      <th className="px-3 py-2 text-center text-xs font-semibold text-gray-700">Qty</th>
                      <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700">Price</th>
                      <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {originalRequestHTML}
                  </tbody>
                  <tfoot className="bg-gray-100 border-t-2 border-yellow-200">
                    <tr>
                      <td colSpan="3" className="px-3 py-2 text-right font-bold text-gray-800">
                        ORIGINAL TOTAL:
                      </td>
                      <td className="px-3 py-2 text-right font-bold text-red-500">
                        {formatCurrency(originalTotal)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        </div>

        <div className="text-center mt-8">
          <button 
            onClick={startNewOrder}
            className="glossy-button px-6 py-3 text-lg bg-gradient-to-r from-gray-500 to-gray-600 hover:from-red-600 hover:to-red-700 rounded-lg"
          >
            <span className="mr-2">💳</span>
            FINAL FULFILLMENT
          </button>
        </div>
      </div>
    );
  };

  const renderApp = () => {
    const { role, phase } = state;
    
    if (phase === 0) {
      return renderInitialLoad();
    } else if (role === 'customer') {
      if (phase === 1) return renderCustomerDraftPhase();
      else if (phase === 2) return renderCustomerWaitingPhase();
      else if (phase === 3 || phase === 4) return renderCustomerAdjustmentPhase(); 
    } else if (role === 'admin') {
      if (phase === 1) return renderAdminWaitingPhase();
      else if (phase === 2) return renderAdminPricingPhase();
      else if (phase === 3 || phase === 4) return renderAdminReviewPhase();
    }
  };

  return (
    <div className="min-h-screen flex flex-col antialiased bg-white text-gray-800">
      {/* Main Application Container */}
      <div className="relative flex-grow flex flex-col">
        
        {/* Header and Role Toggle - Branded */}
        <header className="mb-4">
          <div className="glossy-card p-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div>
                <h1 className="text-2xl font-extrabold header-gradient">
                  <span className="inline-block mr-2">🌿</span>
                  RAM AROMATICS
                </h1>
              </div>
              
              <div className="flex flex-wrap items-center gap-3">
                {/* WhatsApp Toggle */}
                <button 
                  onClick={toggleWhatsapp}
                  className="flex items-center space-x-1 text-xs font-semibold px-3 py-1.5 rounded-full transition bg-gray-100 border border-gray-300"
                >
                  <span className={`text-lg ${state.isWhatsappEnabled ? 'text-green-600 animate-pulse' : 'text-red-500'}`}>
                    {state.isWhatsappEnabled ? '🟢' : '🔴'}
                  </span>
                  <span className={state.isWhatsappEnabled ? 'text-green-700' : 'text-gray-600'}>
                    {state.isWhatsappEnabled ? 'WA On' : 'WA Off'}
                  </span>
                </button>
                
                {/* Role Toggle */}
                <button 
                  onClick={toggleRole}
                  className="glossy-button px-4 py-1.5 font-medium rounded-full text-sm flex items-center"
                >
                  <span className="mr-1">🔄</span>
                  {state.role === 'customer' ? 'ADMIN' : 'CLIENT'}
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-grow">
          {renderApp()}
        </main>
        
        {/* Footer */}
        <footer className="mt-6 text-center text-xs text-gray-600">
          <div className="glossy-card p-3">
            <p>
              Powered by <span className="font-bold">Everyday Ai Labs</span> | +91-7314851888
            </p>
          </div>
        </footer>
      </div>
      
      {/* Contact Modal */}
      {showContactModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="glossy-card p-6 max-w-sm w-full rounded-xl">
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
              <span className="mr-2">👤</span>
              CLIENT DETAILS
            </h3>
            <form onSubmit={handleContactSubmit}>
              <div className="mb-4">
                <label htmlFor="customerName" className="block text-sm font-medium text-gray-700 mb-1">
                  Client Name
                </label>
                <input
                  type="text"
                  id="customerName"
                  value={tempCustomerDetails.name}
                  onChange={(e) => setTempCustomerDetails({...tempCustomerDetails, name: e.target.value})}
                  className="glossy-input w-full"
                  placeholder="Enter client name"
                  required
                />
              </div>
              <div className="mb-4">
                <label htmlFor="customerPhone" className="block text-sm font-medium text-gray-700 mb-1">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  id="customerPhone"
                  value={tempCustomerDetails.phone}
                  onChange={(e) => setTempCustomerDetails({...tempCustomerDetails, phone: e.target.value})}
                  className="glossy-input w-full"
                  placeholder="Enter 10-digit mobile number"
                  pattern="[0-9]{10}"
                  maxLength="10"
                  required
                />
              </div>
              {contactError && (
                <div className="mb-3 text-red-500 text-sm text-center">
                  {contactError}
                </div>
              )}
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={closeContactModal}
                  className="flex-1 px-3 py-2 bg-gray-200 text-gray-700 font-medium rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 glossy-button px-3 py-2 font-medium rounded-lg"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      
      {/* Revision Modal */}
      {showRevisionModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="glossy-card p-6 max-w-md w-full rounded-xl">
            <h3 className="text-lg font-bold text-gray-800 mb-3 flex items-center">
              <span className="mr-2">✏️</span>
              REVISE QUANTITY
            </h3>
            <p className="text-sm text-gray-600 mb-2">
              Adjusting quantity for: <span className="font-bold text-blue-700">{revisionItem?.name}</span>
            </p>
            <form onSubmit={handleRevisionSubmit}>
              <div className="mb-4">
                <label htmlFor="revisionNewQuantity" className="block text-sm font-medium text-gray-700 mb-1">
                  New Quantity (Packs)
                </label>
                <input
                  type="number"
                  id="revisionNewQuantity"
                  value={revisionNewQuantity}
                  onChange={(e) => setRevisionNewQuantity(e.target.value)}
                  className="glossy-input w-full"
                  placeholder="Enter new quantity"
                  min="0"
                  max="99999"
                  required
                />
              </div>
              <div className="mb-4">
                <label htmlFor="revisionReason" className="block text-sm font-medium text-gray-700 mb-1">
                  Reason for Revision (Mandatory)
                </label>
                <textarea
                  id="revisionReason"
                  value={revisionReason}
                  onChange={(e) => setRevisionReason(e.target.value)}
                  className="glossy-input w-full"
                  placeholder="e.g., Inventory stock minimum, Batch production limit"
                  rows="3"
                  required
                />
              </div>
              {revisionError && (
                <div className="mb-3 text-red-500 text-sm text-center">
                  {revisionError}
                </div>
              )}
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={closeRevisionModal}
                  className="flex-1 px-3 py-2 bg-gray-200 text-gray-700 font-medium rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 glossy-button px-3 py-2 font-medium rounded-lg bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700"
                >
                  Apply Revision
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;