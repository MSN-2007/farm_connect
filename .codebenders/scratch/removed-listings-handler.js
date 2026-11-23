// Removed from server.js as an unreachable duplicate of GET /api/listings. Kept for reference.
// 10. Enhanced Listings with Filters
app.get('/api/listings', async (req, res) => {
    try {
        const {
            category,
            state,
            minPrice,
            maxPrice,
            sortBy = 'recent',
            search
        } = req.query;

        let query = {};

        if (category && category !== 'All Categories') query.category = category;
        if (state && state !== 'All States') query.state = state;
        if (minPrice || maxPrice) {
            query.price = {};
            if (minPrice) query.price.$gte = parseInt(minPrice);
            if (maxPrice) query.price.$lte = parseInt(maxPrice);
        }
        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } },
                { location: { $regex: search, $options: 'i' } }
            ];
        }

        let sortOptions = {};
        switch (sortBy) {
            case 'price-low':
                sortOptions = { price: 1 };
                break;
            case 'price-high':
                sortOptions = { price: -1 };
                break;
            case 'recent':
            default:
                sortOptions = { createdAt: -1 };
        }

        const listings = await Listing.find(query)
            .sort(sortOptions)
            .limit(100);

        res.json(listings);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch listings' });
    }
});
