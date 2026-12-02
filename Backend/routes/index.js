var express = require('express');
var router = express.Router();
const { connectToDB, ObjectId } = require('../utils/db');
const { generateToken, extractToken, removeToken, verifyToken, authenticate, authorize } = require('../utils/auth');
const jwt = require('jsonwebtoken');

/* GET home page. */
router.get('/', async function (req, res, next) {
  const db = await connectToDB()
  try {
    const allBooks = await db.collection("books").find().toArray();

    const highlightedBooks = await db.collection("books")
      .find({ isHighlighted: true })
      .limit(3)
      .toArray();

    const latestBooks = allBooks
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 6);
    
    res.render('index', { 
      title: 'Borrow Books!',
      highlightedBooks: highlightedBooks,
      latestBooks: latestBooks 
    });
  } catch (error) {
    next(error);
  }
});

router.get('/book/add', authorize(['admin']), function (req, res, next) {
  res.render('add', { title: 'Add New Book' });
});

/* POST add new book */
router.post('/book/add', authorize(['admin']), async function (req, res) {
  const db = await connectToDB();
  try {
    const requiredFields = ['title', 'isbn', 'year', 'author', 'publisher', 'category', 'location', 'description', 'coverImage'];
    const missingFields = requiredFields.filter(field => !req.body[field] || req.body[field].toString().trim() === '');
    
    if (missingFields.length > 0) {
      return res.status(400).json({
        message: 'Missing required fields',
        error: 'MISSING_REQUIRED_FIELDS',
        missing: missingFields
      });
    }

    req.body.createdAt = new Date();
    req.body.updatedAt = new Date();
    let result = await db.collection("books").insertOne(req.body);

    if (result.insertedId) {
      res.redirect('/books');
    } else {
      res.status(400).json({ message: "Failed to add book" });
    }
  } catch (err) {
    res.status(400).json({ message: err.message });
  } finally {
    await db.client.close();
  }
});

/* Display all Books */
router.get('/books', async function (req, res) {
  const db = await connectToDB();
  try {
    let page = parseInt(req.query.page) || 1;
    let limit = parseInt(req.query.limit) || 6;
    let skip = (page - 1) * limit;

    let result = await db.collection("books").find().skip(skip).limit(limit).toArray();
    let total = await db.collection("books").countDocuments();

    res.render('books', { books: result, total: total, page: page, limit: limit });
  } catch (err) {
    res.status(400).json({ message: err.message });
  } finally {
    await db.client.close();
  }
});

// display the editing form
router.get('/book/edit/:id', authorize(['admin']), async function (req, res) {
  const db = await connectToDB();
  try {
    let result = await db.collection("books").findOne({ _id: new ObjectId(req.params.id) });
    if (result) {
      res.render('edit', { title: 'Edit Book', book: result });
    } else {
      res.status(404).json({ message: "Book not found" });
    }
  } catch (err) {
    res.status(400).json({ message: err.message });
  } finally {
    await db.client.close();
  }
});

// Editing a single Book
router.post('/book/edit/:id', authorize(['admin']), async function (req, res) {
  const db = await connectToDB();
  try {
    const requiredFields = ['title', 'isbn', 'year', 'author', 'publisher', 'category', 'location', 'description', 'coverImage'];
    const missingFields = requiredFields.filter(field => !req.body[field] || req.body[field].toString().trim() === '');
    
    if (missingFields.length > 0) {
      return res.status(400).json({
        message: 'Missing required fields',
        error: 'MISSING_REQUIRED_FIELDS',
        missing: missingFields
      });
    }

    req.body.title = req.body.title || "";
    req.body.description = req.body.description || "";
    req.body.coverImage = req.body.coverImage || "";
    req.body.isbn = req.body.isbn || "";
    req.body.year = parseInt(req.body.year);
    req.body.publisher = req.body.publisher || "";
    req.body.category = req.body.category || "";
    req.body.location = req.body.location || "";
    req.body.isHighlighted = req.body.isHighlighted ? true : false;
    req.body.updatedAt = new Date();

    let result = await db.collection("books").updateOne({ _id: new ObjectId(req.params.id) }, { $set: req.body });

    if (result.modifiedCount > 0) {
      res.status(200).json({ message: "Book edited" });
    } else {
      res.status(404).json({ message: "Book not found" });
    }
  } catch (err) {
    res.status(400).json({ message: err.message });
  } finally {
    await db.client.close();
  }
});

// Delete a single Book
router.get('/book/delete/:id', authorize(['admin']), async function (req, res) {
  const db = await connectToDB();
  try {
    let result = await db.collection("books").deleteOne({ _id: new ObjectId(req.params.id) });
    if (result.deletedCount > 0) {
      res.status(200).json({ message: "Book deleted" });
    } else {
      res.status(404).json({ message: "Book not found" });
    }
  } catch (err) {
    res.status(400).json({ message: err.message });
  } finally {
    await db.client.close();
  }
});

// Book details page
router.get('/book/detail/:id', authenticate, async function(req, res, next) {
  const db = await connectToDB();
  try {
    let book = await db.collection("books").findOne({ _id: new ObjectId(req.params.id) });
    
    if (book) {
      // Check if user is admin to show borrow history
      let borrowHistory = [];
      if (req.user.role === 'admin') {
        borrowHistory = await db.collection("borrows")
          .find({ bookId: new ObjectId(req.params.id) })
          .toArray();
      }
      
      res.render('detail', { 
        title: 'Book Details',
        book: book,
        borrowHistory: borrowHistory,
        user: req.user 
      });
    } else {
      res.status(404).json({ message: "Book not found" });
    }
  } catch (err) {
    res.status(400).json({ message: err.message });
  } finally {
    await db.client.close();
  }
});

// Search page 
router.get('/search', function(req, res, next) {
  res.render('search', { title: 'Search Books' });
});

// Login page 
router.get('/login', function(req, res, next) {
  res.render('login', { title: 'Login' });
});


// Authentication 
router.post('/api/auth/login', async function (req, res) {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Please provide email and password' });
  }

  const db = await connectToDB();
  try {
    const user = await db.collection("users").findOne({ email });
    if (!user || user.password !== password) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = await generateToken(user);
    
    res.json({ 
      token, 
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role
      }
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  } finally {
    await db.client.close();
  }
});

router.post('/api/auth/logout', authenticate, async function (req, res) {
  const token = extractToken(req);
  if (!token) {
    return res.status(400).json({ 
      message: "Bad Request: No token provided",
      error: 'MISSING_REQUIRED_FIELDS'
     });
  }
  try {
    await removeToken(token);
    res.status(200).json({ message: 'Logout successful' });
  } catch (err) {
    res.status(500).json({ message: "Internal Server Error" });
  }
});



router.get('/api/books', async function (req, res) {
  const db = await connectToDB();
  try {
    let page = parseInt(req.query.page) || 1;
    let limit = parseInt(req.query.limit) || 10;
    let skip = (page - 1) * limit;

    let filter = {};
    let sort = {};

    if (req.query.sortBy === 'createdAt' && req.query.sortOrder === 'desc') {
      sort = { createdAt: -1 };
    } 
    else if (req.query.sortBy === 'trending') {
      return getTrendingBooks(req, res);
    }
    else if (req.query.sortBy === 'hot') {
      return getHotBooks(req, res);
    }

    if (req.query.keyword) {
      filter.$or = [
        { title: { $regex: req.query.keyword, $options: 'i' } },
        { author: { $regex: req.query.keyword, $options: 'i' } },
      ];
    }
    if (req.query.category) filter.category = req.query.category;
    if (req.query.isHighlighted !== undefined) {
      filter.isHighlighted = req.query.isHighlighted === 'true';
    }

    const total = await db.collection("books").countDocuments(filter);
    const books = await db.collection("books")
      .find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .toArray();

    res.json({
      books, total, page, limit,
      totalPages: Math.ceil(total / limit)
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  } finally {
    await db.client.close();
  }
});

//Trend Books
async function getTrendingBooks(req, res) {
  const db = await connectToDB();
  try {
    let limit = parseInt(req.query.limit) || 6;

    const recentBorrows = await db.collection("borrows")
      .find({})
      .sort({ borrowDate: -1 })
      .limit(limit * 3)
      .toArray();

    const uniqueBookIds = [];
    const seen = new Set();
    
    for (const borrow of recentBorrows) {
      const bookIdStr = borrow.bookId.toString();
      if (!seen.has(bookIdStr) && uniqueBookIds.length < limit) {
        seen.add(bookIdStr);
        uniqueBookIds.push(borrow.bookId);
      }
    }

    const books = await db.collection("books")
      .find({ _id: { $in: uniqueBookIds } })
      .toArray();

    res.json({
      books,
      total: books.length
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  } finally {
    await db.client.close();
  }
}

//Hot Books
async function getHotBooks(req, res) {
  const db = await connectToDB();
  try {
    let limit = parseInt(req.query.limit) || 6;

    const borrowCounts = await db.collection("borrows").aggregate([
      {
        $group: {
          _id: "$bookId",
          borrowCount: { $sum: 1 }
        }
      },
      {
        $sort: { borrowCount: -1 }
      },
      {
        $limit: limit
      }
    ]).toArray();

    console.log(`Found ${borrowCounts.length} books with borrow counts`);

    const hotBooks = [];
    for (const item of borrowCounts) {
      try {
        const book = await db.collection("books").findOne({ _id: item._id });
        if (book) {
          hotBooks.push({
            ...book,
            borrowCount: item.borrowCount
          });
        }
      } catch (error) {
        console.error(`Error fetching book ${item._id}:`, error);
      }
    }
    
    res.json({
      books: hotBooks,
      total: hotBooks.length
    });
  } catch (err) {
    console.error('Error in hot books API:', err);
    res.status(500).json({ 
      message: 'Error fetching hot books',
      error: err.message 
    });
  } finally {
    await db.client.close();
  }
}

// GET /api/books/:id
router.get('/api/books/:id', async function (req, res) {
  const db = await connectToDB();
  try {
    const book = await db.collection("books").findOne({ _id: new ObjectId(req.params.id) });
    if (!book) {
      return res.status(404).json({ message: 'Book not found' });
    }
    res.json(book);
  } catch (err) {
    res.status(500).json({ message: err.message });
  } finally {
    await db.client.close();
  }
});

// POST /api/books - Create a new book (Admin)
router.post('/api/books', authenticate, authorize(['admin']), async function (req, res) {
  const db = await connectToDB();
  try {
    const { title, isbn, year, author, publisher, category, location, description, coverImage, isHighlighted } = req.body;

    const errors = [];

    if (!title || title.trim() === '') {
      errors.push('Title is required');
    }
    
    if (!isbn || isbn.trim() === '') {
      errors.push('ISBN is required');
    } else if (!/^\d+$/.test(isbn)) {
      errors.push('ISBN must contain only numbers');
    }

    if (!year) {
      errors.push('Year is required');
    } else if (isNaN(year) || parseInt(year) < 1000 || parseInt(year) > new Date().getFullYear() + 5) {
      errors.push('Year must be a valid number between 1000 and current year + 5');
    }

    if (!author || author.trim() === '') {
      errors.push('Author is required');
    }

    if (!publisher || publisher.trim() === '') {
      errors.push('Publisher is required');
    }

    if (!category || category.trim() === '') {
      errors.push('Category is required');
    }

    if (!location || location.trim() === '') {
      errors.push('Location is required');
    }

    if (!description || description.trim() === '') {
      errors.push('Description is required');
    }

    if (!coverImage || coverImage.trim() === '') {
      errors.push('Cover image URL is required');
    } else if (!isValidUrl(coverImage)) {
      errors.push('Cover image must be a valid URL');
    }

    if (errors.length > 0) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors
      });
    }

    const existingBook = await db.collection("books").findOne({ isbn: isbn.trim() });
    if (existingBook) {
      return res.status(409).json({
        message: 'Book with this ISBN already exists'
      });
    }

    const newBook = {
      title: title.trim(),
      isbn: isbn.trim(),
      year: parseInt(year),
      author: author.trim(),
      publisher: publisher.trim(),
      category: category.trim(),
      location: location.trim(),
      description: description.trim(),
      coverImage: coverImage.trim(),
      isHighlighted: Boolean(isHighlighted),
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const result = await db.collection("books").insertOne(newBook);
    const createdBook = await db.collection("books").findOne({ _id: result.insertedId });
    res.status(201).json(createdBook);
  } catch (err) {
    res.status(500).json({ message: err.message });
  } finally {
    await db.client.close();
  }
});

function isValidUrl(string) {
  try {
    new URL(string);
    return true;
  } catch (_) {
    return false;
  }
}

// PUT /api/books/:id - Update an existing book (Admin)
router.put('/api/books/:id', authenticate, authorize(['admin']), async function (req, res) {
  const db = await connectToDB();
  try {
    const requiredFields = ['title', 'isbn', 'year', 'author', 'publisher', 'category', 'location', 'description', 'coverImage'];
    const missingFields = requiredFields.filter(field => !req.body[field] || req.body[field].toString().trim() === '');
    
    if (missingFields.length > 0) {
      return res.status(400).json({
        message: 'Missing required fields',
        error: 'MISSING_REQUIRED_FIELDS',
        missing: missingFields
      });
    }

    const updates = { ...req.body, updatedAt: new Date() };
    const result = await db.collection("books").updateOne(
      { _id: new ObjectId(req.params.id) },
      { $set: updates }
    );
    if (result.modifiedCount === 0) {
      return res.status(404).json({ message: 'Book not found' });
    }
    const updatedBook = await db.collection("books").findOne({ _id: new ObjectId(req.params.id) });
    res.json(updatedBook);
  } catch (err) {
    res.status(500).json({ message: err.message });
  } finally {
    await db.client.close();
  }
});

// DELETE /api/books/:id - Delete a book (Admin)
router.delete('/api/books/:id', authenticate, authorize(['admin']), async function (req, res) {
  const db = await connectToDB();
  try {
    const result = await db.collection("books").deleteOne({ _id: new ObjectId(req.params.id) });
    if (result.deletedCount === 0) {
      return res.status(404).json({ message: 'Book not found' });
    }
    res.json({ message: 'Book deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  } finally {
    await db.client.close();
  }
});

// Borrowing endpoints
// POST /api/books/:id/borrow 
router.post('/api/books/:id/borrow', authenticate, async function (req, res) {
  const db = await connectToDB();
  try {
    if (!req.user || !req.user.id) {
      return res.status(400).json({
        message: 'User information is required',
        error: 'MISSING_REQUIRED_FIELDS'
      });
    }

    const bookId = new ObjectId(req.params.id);
    const userId = new ObjectId(req.user.id);

    const book = await db.collection("books").findOne({ _id: bookId });
    if (!book) {
      return res.status(404).json({ message: 'Book not found' });
    }

    const activeBorrow = await db.collection("borrows").findOne({ 
      bookId, 
      userId, 
      status: 'active' 
    });
    if (activeBorrow) {
      return res.status(400).json({ message: 'You already have this book borrowed' });
    }

    let dueDate;
    if (req.body.returnDate) {
      dueDate = new Date(req.body.returnDate);
    } else {
      dueDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000); 
    }

    const borrowRecord = {
      userId, 
      bookId,
      borrowDate: new Date(),
      dueDate: dueDate,
      status: 'active'
    };
    
    const result = await db.collection("borrows").insertOne(borrowRecord);
    const createdRecord = await db.collection("borrows").findOne({ _id: result.insertedId });
    
    res.status(201).json(createdRecord);
  } catch (err) {
    res.status(500).json({ message: err.message });
  } finally {
    await db.client.close();
  }
});

router.get('/api/books/:id/check-borrow', authenticate, async function (req, res) {
  const db = await connectToDB();
  try {
    const bookId = new ObjectId(req.params.id);
    const userId = new ObjectId(req.user.id);

    const borrowRecord = await db.collection("borrows").findOne({ 
      bookId, 
      userId, 
      status: 'active' 
    });

    res.json({
      isBorrowed: !!borrowRecord,
      borrowRecord: borrowRecord
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  } finally {
    await db.client.close();
  }
});

// POST /api/books/:id/return - Return a borrowed book
router.post('/api/books/:id/return', authenticate, async function (req, res) {
  const db = await connectToDB();
  try {
    const bookId = new ObjectId(req.params.id);
    const userId = new ObjectId(req.user.id);

    const result = await db.collection("borrows").updateOne(
      { bookId, userId, status: 'active' },
      { 
        $set: { 
          status: 'returned', 
          returnDate: new Date(),
          comments: req.body.comments || ''
        } 
      }
    );
    
    if (result.modifiedCount === 0) {
      return res.status(404).json({ message: 'No active borrow record found' });
    }
    
    res.json({ 
      message: 'Book returned successfully',
      returnDate: new Date()
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  } finally {
    await db.client.close();
  }
});

// GET /api/books/:id/borrow-history(Admin)
router.get('/api/books/:id/borrow-history', authenticate, authorize(['admin']), async function (req, res) {
  const db = await connectToDB();
  try {
    const bookId = new ObjectId(req.params.id);
    let page = parseInt(req.query.page) || 1;
    let limit = parseInt(req.query.limit) || 10;
    let skip = (page - 1) * limit;

    const total = await db.collection("borrows").countDocuments({ bookId });
    const history = await db.collection("borrows")
      .find({ bookId })
      .skip(skip)
      .limit(limit)
      .toArray();

    res.json({
      history,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  } finally {
    await db.client.close();
  }
});

// Test token verification
router.get('/test', verifyToken, function (req, res, next) {
  console.log(req.user)
  res.send('respond with a resource');
});


module.exports = router;