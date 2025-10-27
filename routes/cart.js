const express = require('express');
const router = express.Router();
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const protect = require('../middleware/auth');

// Add to cart
router.post('/', protect, async (req, res) => {
    const { productId, quantity } = req.body;

    try {
        const product = await Product.findById(productId);
        if(!product) return res.status(404).json({ message: 'Product not found' });
        if(product.stock < quantity) return res.status(400).json({ message: 'Not enough stock' });

        let cart = await Cart.findOne({ user: req.user._id });

        if(cart) {
            const itemIndex = cart.items.findIndex(i => i.productId.toString() === productId);
            if(itemIndex > -1) {
                cart.items[itemIndex].quantity += quantity;
            } else {
                cart.items.push({ productId, name: product.name, price: product.price, quantity });
            }
        } else {
            cart = new Cart({
                user: req.user._id,
                items: [{ productId, name: product.name, price: product.price, quantity }]
            });
        }

        await cart.save();
        res.json(cart);
    } catch(err) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Get cart
router.get('/', protect, async (req, res) => {
    const cart = await Cart.findOne({ user: req.user._id });
    res.json(cart || { items: [] });
});

// Update quantity
router.put('/:productId', protect, async (req, res) => {
    const { quantity } = req.body;
    const productId = req.params.productId;

    const cart = await Cart.findOne({ user: req.user._id });
    if(!cart) return res.status(404).json({ message: 'Cart not found' });

    const itemIndex = cart.items.findIndex(i => i.productId.toString() === productId);
    if(itemIndex === -1) return res.status(404).json({ message: 'Item not in cart' });

    const product = await Product.findById(productId);
    if(product.stock < quantity) return res.status(400).json({ message: 'Not enough stock' });

    cart.items[itemIndex].quantity = quantity;
    await cart.save();
    res.json(cart);
});

// Remove item
router.delete('/:productId', protect, async (req, res) => {
    const productId = req.params.productId;
    const cart = await Cart.findOne({ user: req.user._id });
    if(!cart) return res.status(404).json({ message: 'Cart not found' });

    cart.items = cart.items.filter(i => i.productId.toString() !== productId);
    await cart.save();
    res.json(cart);
});

module.exports = router;