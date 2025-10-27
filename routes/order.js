const express = require('express');
const router = express.Router();
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Coupon = require('../models/Coupon');
const Product = require('../models/Product');
const protect = require('../middleware/auth');

// Checkout
router.post('/', protect, async (req, res) => {
    const { couponCode } = req.body;

    const cart = await Cart.findOne({ user: req.user._id });
    if(!cart || cart.items.length === 0) return res.status(400).json({ message: 'Cart is empty' });

    let total = cart.items.reduce((acc, item) => acc + item.price * item.quantity, 0);

    let coupon = null;
    if(couponCode) {
        coupon = await Coupon.findOne({ code: couponCode, active: true });
        if(coupon) total = total - (total * coupon.discount / 100);
        else return res.status(400).json({ message: 'Invalid coupon code' });
    }

    // Check stock
    for(const item of cart.items) {
        const product = await Product.findById(item.productId);
        if(product.stock < item.quantity) {
            return res.status(400).json({ message: `Not enough stock for ${product.name}` });
        }
        product.stock -= item.quantity;
        await product.save();
    }

    const order = new Order({
        user: req.user._id,
        items: cart.items,
        total,
        coupon: couponCode || null
    });

    await order.save();

    cart.items = [];
    await cart.save();

    res.json({ message: 'Order placed successfully', order });
});

module.exports = router;