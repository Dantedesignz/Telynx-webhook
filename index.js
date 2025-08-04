// Simple Telnyx Webhook Handler - Single File Solution
// Deploy this single file to Vercel for instant webhook functionality

const express = require('express');
const cors = require('cors');
const app = express();

// Enable CORS for all routes
app.use(cors());
app.use(express.json());

// In-memory storage (for simplicity)
let incomingMessages = [];
let callEvents = [];

// Main webhook endpoint
app.post('/webhook', (req, res) => {
    console.log('📥 Webhook received:', req.body);
    
    try {
        const event = req.body;
        
        // Handle different types of Telnyx events
        switch (event.data?.event_type) {
            case 'message.received':
                handleIncomingSMS(event);
                break;
                
            case 'call.initiated':
            case 'call.answered':
            case 'call.hangup':
                handleCallEvent(event);
                break;
                
            default:
                console.log('📋 Unhandled event type:', event.data?.event_type);
        }
        
        res.status(200).json({ 
            message: 'Webhook received successfully',
            event_type: event.data?.event_type || 'unknown'
        });
        
    } catch (error) {
        console.error('❌ Webhook error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Health check endpoint
app.get('/webhook', (req, res) => {
    res.json({
        status: 'Webhook is running',
        timestamp: new Date().toISOString(),
        message: 'Telnyx webhook endpoint is active',
        messages_count: incomingMessages.length,
        calls_count: callEvents.length
    });
});

// Get recent messages
app.get('/api/messages/recent', (req, res) => {
    res.json({
        success: true,
        count: incomingMessages.length,
        messages: incomingMessages.slice(0, 20),
        timestamp: new Date().toISOString()
    });
});

// Get recent calls
app.get('/api/calls/recent', (req, res) => {
    res.json({
        success: true,
        count: callEvents.length,
        calls: callEvents.slice(0, 20),
        timestamp: new Date().toISOString()
    });
});

// Handle incoming SMS
function handleIncomingSMS(event) {
    const messageData = event.data.payload;
    
    console.log('📱 Incoming SMS:', {
        from: messageData.from.phone_number,
        to: messageData.to[0].phone_number,
        text: messageData.text
    });
    
    const incomingMessage = {
        id: messageData.id,
        from: messageData.from.phone_number,
        to: messageData.to[0].phone_number,
        text: messageData.text,
        received_at: messageData.received_at,
        timestamp: new Date().toISOString()
    };
    
    incomingMessages.unshift(incomingMessage);
    
    // Keep only last 100 messages
    if (incomingMessages.length > 100) {
        incomingMessages = incomingMessages.slice(0, 100);
    }
    
    console.log('✅ SMS message stored');
}

// Handle call events
function handleCallEvent(event) {
    const callData = event.data.payload;
    
    console.log('📞 Call event:', {
        event_type: event.data.event_type,
        from: callData.from,
        to: callData.to,
        state: callData.state
    });
    
    const callEvent = {
        id: callData.call_control_id,
        event_type: event.data.event_type,
        from: callData.from,
        to: callData.to,
        state: callData.state,
        timestamp: new Date().toISOString()
    };
    
    callEvents.unshift(callEvent);
    
    // Keep only last 50 call events
    if (callEvents.length > 50) {
        callEvents = callEvents.slice(0, 50);
    }
    
    console.log('✅ Call event stored');
}

// For Vercel serverless functions
module.exports = app;

// For local development
if (require.main === module) {
    const port = process.env.PORT || 3000;
    app.listen(port, () => {
        console.log(`🚀 Webhook server running on port ${port}`);
        console.log(`📡 Webhook URL: http://localhost:${port}/webhook`);
    });
}