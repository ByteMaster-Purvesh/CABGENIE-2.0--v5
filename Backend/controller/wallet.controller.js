const Razorpay = require('razorpay');
const crypto = require('crypto');
const User = require('../model/user.model');
const Transaction = require('../model/transaction.model');
const PromoCode = require('../model/promocode.model');

// Initialize Razorpay (using env vars, fallback for development)
const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_YourTestKeyId',
    key_secret: process.env.RAZORPAY_KEY_SECRET || 'YourTestKeySecret'
});

// Fetch user's wallet details and recent transactions
const getWalletDetails = async (req, res) => {
    try {
        const userId = req.user?._id || req.params.userId; // Depending on how auth is handled
        
        if (!userId) {
            return res.status(400).json({ message: "User ID is required" });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const filter = req.query.filter;
        let query = { userId };
        
        if (filter === 'credits') {
            query.type = 'credit';
        } else if (filter === 'debits') {
            query.type = 'debit';
        }

        const transactions = await Transaction.find(query).sort({ createdAt: -1 });

        res.status(200).json({ 
            message: "Wallet fetched successfully", 
            wallet: user.wallet || { balance: 0 },
            transactions 
        });
    } catch (error) {
        console.error("Error fetching wallet:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

// Create a Razorpay order for adding money
const createOrder = async (req, res) => {
    try {
        const { amount } = req.body; // Amount in INR

        if (!amount || amount <= 0) {
            return res.status(400).json({ message: "Valid amount is required" });
        }

        const options = {
            amount: amount * 100, // Razorpay works in paise
            currency: "INR",
            receipt: `receipt_wallet_${Date.now()}`
        };

        const order = await razorpay.orders.create(options);
        res.status(200).json({ success: true, order });
    } catch (error) {
        console.error("Error creating Razorpay order:", error);
        res.status(500).json({ message: "Failed to create order" });
    }
};

// Verify payment and add money to wallet
const verifyPaymentAndAddMoney = async (req, res) => {
    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature, userId, amount } = req.body;

        if (!userId || !amount) {
            return res.status(400).json({ message: "User ID and amount are required" });
        }

        const key_secret = process.env.RAZORPAY_KEY_SECRET || 'YourTestKeySecret';

        // Verify signature
        const generated_signature = crypto
            .createHmac("sha256", key_secret)
            .update(razorpay_order_id + "|" + razorpay_payment_id)
            .digest("hex");

        if (generated_signature !== razorpay_signature) {
            return res.status(400).json({ message: "Invalid payment signature" });
        }

        // Add to user balance
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        if (!user.wallet) user.wallet = { balance: 0 };
        user.wallet.balance += Number(amount);
        await user.save();

        // Record transaction
        const transaction = await Transaction.create({
            userId,
            amount: Number(amount),
            type: 'credit',
            description: 'Wallet Recharge via Razorpay',
            paymentId: razorpay_payment_id,
            orderId: razorpay_order_id,
            status: 'completed'
        });

        res.status(200).json({ 
            success: true, 
            message: "Payment verified and money added to wallet", 
            wallet: user.wallet,
            transaction
        });

    } catch (error) {
        console.error("Error verifying payment:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

// Apply Promo Code
const applyPromoCode = async (req, res) => {
    try {
        const { userId, code } = req.body;

        if (!userId || !code) {
            return res.status(400).json({ message: "User ID and Promo Code are required" });
        }

        const promo = await PromoCode.findOne({ code: code.toUpperCase() });

        if (!promo || !promo.isActive) {
            return res.status(400).json({ message: "Invalid or expired promo code" });
        }

        if (promo.expiryDate && new Date() > promo.expiryDate) {
            return res.status(400).json({ message: "Promo code has expired" });
        }

        if (promo.usedCount >= promo.maxUsage) {
            return res.status(400).json({ message: "Promo code usage limit reached" });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        // Add promo amount to user's wallet
        if (!user.wallet) user.wallet = { balance: 0 };
        user.wallet.balance += promo.discountAmount;
        await user.save();

        // Increment promo usage
        promo.usedCount += 1;
        await promo.save();

        // Record transaction
        const transaction = await Transaction.create({
            userId,
            amount: promo.discountAmount,
            type: 'credit',
            description: `Promo Code Applied: ${promo.code}`,
            status: 'completed'
        });

        res.status(200).json({
            success: true,
            message: `Promo code applied successfully! ₹${promo.discountAmount} added to your wallet.`,
            wallet: user.wallet,
            transaction
        });

    } catch (error) {
        console.error("Error applying promo code:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

module.exports = { getWalletDetails, createOrder, verifyPaymentAndAddMoney, applyPromoCode };
