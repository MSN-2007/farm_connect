import mongoose from 'mongoose';

const shopSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true, maxlength: 150 },
    category: {
        type: String,
        enum: [
            'Seeds & Fertilizers',
            'Equipment & Tools',
            'Organic Inputs',
            'Irrigation',
            'Animal Feed',
            'Pesticides',
            'General Store'
        ],
        default: 'Seeds & Fertilizers'
    },
    location: { type: String, required: true, trim: true, maxlength: 300 },
    phone: { type: String, trim: true, maxlength: 30 },
    products: [{ type: String, trim: true }],
    hours: { type: String, default: 'Hours not listed', trim: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    verified: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now }
});

shopSchema.index({ lat: 1, lng: 1 });
shopSchema.index({ category: 1 });

export const Shop = mongoose.model('Shop', shopSchema);
