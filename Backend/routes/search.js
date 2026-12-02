var express = require('express');
var router = express.Router();
const { connectToDB, ObjectId } = require('../utils/db');

router.get('/', async function (req, res) {
    const db = await connectToDB();
    try {
        let page = parseInt(req.query.page) || 1;
        let limit = parseInt(req.query.limit) || 6;

        if (isNaN(page) || page < 1) {
            return res.status(400).json({ message: "Invalid pagination parameters" });
        }
        if (isNaN(limit) || limit < 1 || limit > 20) {
            return res.status(400).json({ message: "Invalid pagination parameters" });
        }

        let filter = {};
        if (req.query.keyword) {
            const keyword = req.query.keyword;
            filter.$or = [
                { title: { $regex: keyword, $options: 'i' } },
                { author: { $regex: keyword, $options: 'i' } },
                { isbn: { $regex: keyword, $options: 'i' } },
                { description: { $regex: keyword, $options: 'i' } }
            ];
        }
        if (req.query.category) filter.category = req.query.category;
        if (req.query.location) filter.location = req.query.location;
        if (req.query.isHighlighted != undefined) {
            filter.isHighlighted = req.query.isHighlighted === 'true';
        }

        const sortField = ['title', 'author', 'year', 'createdAt'];
        const requestedSort = req.query.sortBy;
        let sortBy = 'createdAt';
        if (requestedSort && sortField.includes(requestedSort)) {
            sortBy = requestedSort;
        }
        const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;
        const sort = { [sortBy]: sortOrder };

        let skip = (page - 1) * limit;

        let total = await db.collection("books").countDocuments(filter);
        let result = await db.collection("books")
            .find(filter)
            .sort(sort)
            .skip(skip)
            .limit(limit)
            .toArray();

        let totalPages = Math.ceil(total / limit);

        res.json({
            books: result,
            total: total,
            page: page,
            limit: limit,
            totalPages: totalPages,
            hasNext: page < totalPages,
            hasPrev: page > 1,
            sortBy: sortBy,
            sortOrder: sortOrder === 1 ? 'asc' : 'desc'
        });
    }
    catch (err) {
        console.error('Error in GET /api/search:', err);
        res.status(500).json({ message: "Error searching books", error: err.message });
    } finally {
        await db.client.close();
    }
});

module.exports = router;