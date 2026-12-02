var express = require('express');
var router = express.Router();
const { connectToDB, ObjectId } = require('../utils/db');

/* GET users listing. */
router.get('/', async function(req, res, next) {
  try {
    const db = await connectToDB();

    let page = parseInt(req.query.page) || 1;
    let limit = parseInt(req.query.limit) || 10;
    let skip = (page - 1) * limit;

    let filter = {};
    if (req.query.role) {
      filter.role = req.query.role;
    }
    if (req.query.keyword) {
      filter.$or = [
        { email: { $regex: req.query.keyword, $options: 'i' } },
        { firstName: { $regex: req.query.keyword, $options: 'i' } },
        { lastName: { $regex: req.query.keyword, $options: 'i' } }
      ];
    }

    const total = await db.collection("users").countDocuments(filter);

    const users = await db.collection("users")
      .find(filter)
      .project({ password: 0, tokens: 0 })
      .skip(skip)
      .limit(limit)
      .toArray();
    
    const sortedUsers = users.sort((a, b) => {
      const emailA = (a.email || '').toLowerCase();
      const emailB = (b.email || '').toLowerCase();
      return emailA.localeCompare(emailB);
    });

    res.json({
      users: sortedUsers,
      total: total,
      page: page,
      limit: limit,
      totalPages: Math.ceil(total / limit)
    });

  } catch (err) {
    console.error('查詢用戶時發生錯誤:', err);
    res.status(500).json({ 
      message: 'Internal server error',
      error: err.message
    });
  }
});

/* POST create add user */
router.post('/', async function(req, res, next) {
  try {
    const db = await connectToDB();
    
    const { email, firstName, lastName, password, role } = req.body;

    if (!email || !password || !role) {
      return res.status(400).json({
        message: 'Email, password and role are required'
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        message: 'Invalid email format'
      });
    }

    const existingUser = await db.collection("users").findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        message: 'Email already exists'
      });
    }

    const newUser = {
      email: email.toLowerCase(),
      firstName: firstName || '',
      lastName: lastName || '',
      password: password,
      role: role,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const result = await db.collection("users").insertOne(newUser);

    res.status(201).json({
      message: 'User created successfully',
      userId: result.insertedId
    });

  } catch (err) {
    res.status(500).json({ 
      message: 'Internal server error',
      error: err.message
    });
  }
});

/* GET single user */
router.get('/:id', async function(req, res, next) {
  try {
    const db = await connectToDB();
    const userId = req.params.id;

    if (!ObjectId.isValid(userId)) {
      return res.status(400).json({
        message: 'Invalid user ID format'
      });
    }

    const user = await db.collection("users")
      .findOne({ _id: new ObjectId(userId) }, { projection: { password: 0, tokens: 0 } });

    if (!user) {
      return res.status(404).json({
        message: 'User not found'
      });
    }

    res.json(user);

  } catch (err) {
    res.status(500).json({ 
      message: 'Internal server error',
      error: err.message
    });
  }
});

/* PUT Update info */
router.put('/:id', async function(req, res, next) {
  try {
    const db = await connectToDB();
    const userId = req.params.id;

    if (!ObjectId.isValid(userId)) {
      return res.status(400).json({
        message: 'Invalid user ID format'
      });
    }

    const { email, firstName, lastName, password, role } = req.body;

    const existingUser = await db.collection("users").findOne({ _id: new ObjectId(userId) });
    if (!existingUser) {
      return res.status(404).json({
        message: 'User not found'
      });
    }

    if (email && email !== existingUser.email) {
      const emailExists = await db.collection("users").findOne({ 
        email: email.toLowerCase(),
        _id: { $ne: new ObjectId(userId) }
      });
      if (emailExists) {
        return res.status(409).json({
          message: 'Email already exists'
        });
      }
    }

    const updateData = {
      email: email || existingUser.email,
      firstName: firstName || existingUser.firstName,
      lastName: lastName || existingUser.lastName,
      role: role || existingUser.role,
      updatedAt: new Date()
    };

    if (password) {
      updateData.password = password;
    }

    const result = await db.collection("users").updateOne(
      { _id: new ObjectId(userId) },
      { $set: updateData }
    );

    if (result.modifiedCount === 0) {
      return res.status(400).json({
        message: 'No changes made to user'
      });
    }

    res.json({
      message: 'User updated successfully'
    });

  } catch (err) {
    res.status(500).json({ 
      message: 'Internal server error',
      error: err.message
    });
  }
});

/* delete user */
router.delete('/:id', async function(req, res, next) {
  try {
    const db = await connectToDB();
    const userId = req.params.id;

    if (!ObjectId.isValid(userId)) {
      return res.status(400).json({
        message: 'Invalid user ID format'
      });
    }

    const existingUser = await db.collection("users").findOne({ _id: new ObjectId(userId) });
    if (!existingUser) {
      return res.status(404).json({
        message: 'User not found'
      });
    }

    const result = await db.collection("users").deleteOne({ _id: new ObjectId(userId) });

    if (result.deletedCount === 0) {
      return res.status(400).json({
        message: 'Failed to delete user'
      });
    }

    res.json({
      message: 'User deleted successfully'
    });

  } catch (err) {
    res.status(500).json({ 
      message: 'Internal server error',
      error: err.message
    });
  }
});

/* GET user borrow-history */
router.get('/:id/borrow-history', async function(req, res, next) {
  try {
    const db = await connectToDB();
    const userId = req.params.id;

    if (!ObjectId.isValid(userId)) {
      return res.status(400).json({
        message: 'Invalid user ID format'
      });
    }

    let page = parseInt(req.query.page) || 1;
    let limit = parseInt(req.query.limit) || 10;
    let skip = (page - 1) * limit;

    const existingUser = await db.collection("users").findOne({ _id: new ObjectId(userId) });
    if (!existingUser) {
      return res.status(404).json({
        message: 'User not found'
      });
    }

    const total = await db.collection("borrows").countDocuments({ 
      userId: new ObjectId(userId) 
    });

    const borrowHistory = await db.collection("borrows")
      .find({ userId: new ObjectId(userId) })
      .sort({ borrowDate: -1 })
      .skip(skip)
      .limit(limit)
      .toArray();

    console.log('Borrow history found:', borrowHistory.length);

    const borrowHistoryWithBooks = await Promise.all(
      borrowHistory.map(async (record) => {
        try {
          const book = await db.collection("books").findOne({ _id: new ObjectId(record.bookId) });
          return {
            _id: record._id,
            borrowDate: record.borrowDate,
            returnDate: record.returnDate,
            dueDate: record.dueDate,
            status: record.status,
            bookTitle: book ? book.title : 'Unknown Book',
            bookId: record.bookId
          };
        } catch (error) {
          console.error('Error fetching book details:', error);
          return {
            ...record,
            bookTitle: 'Unknown Book'
          };
        }
      })
    );

    res.json({
      history: borrowHistoryWithBooks,
      total: total,
      page: page,
      limit: limit,
      totalPages: Math.ceil(total / limit)
    });

  } catch (err) {
    res.status(500).json({ 
      message: 'Internal server error',
      error: err.message
    });
  }
});

module.exports = router;