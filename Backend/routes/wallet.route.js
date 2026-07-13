const express = require('express');
const { getWalletDetails, createOrder, verifyPaymentAndAddMoney, applyPromoCode } = require('../controller/wallet.controller');

const walletRouter = express.Router();

// Fetch wallet data
walletRouter.get('/:userId', getWalletDetails);

// Razorpay flows
walletRouter.post('/create-order', createOrder);
walletRouter.post('/verify-payment', verifyPaymentAndAddMoney);

// Promo code
walletRouter.post('/apply-promo', applyPromoCode);

module.exports = walletRouter;
