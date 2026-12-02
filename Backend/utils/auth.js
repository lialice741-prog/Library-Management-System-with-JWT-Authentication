const { connectToDB, ObjectId } = require("./db");
const jwt = require('jsonwebtoken');

const generateToken = async (user) => {
    // Remove sensitive data from the user object
    delete user.password;
    delete user.tokens;

    const token = jwt.sign(user, process.env.TOKEN_SECRET, { expiresIn: 86400 });

    let db;
    try {
        db = await connectToDB();
        await db.collection("users").updateOne(
            { _id: new ObjectId(user._id) },
            { $addToSet: { tokens: token } }
        );
        return token;
    } catch (err) {
        console.error(err);
        throw err;
    } finally {
        if (db) {
            await db.client.close();
        }
    }
};

// extract bearer token from authHeader
const extractToken = (req) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
        return authHeader.split(' ')[1];
    }
    return null;
}

// authenticate
function authenticate(req, res, next) {
    const token = extractToken(req);
    
    if (!token) {
      return res.status(401).json({ 
        message: 'Access denied. No token provided.',
        error: 'MISSING_TOKEN'
      });
    }
  
    try {
      const decoded = jwt.verify(token, process.env.TOKEN_SECRET);
      req.user = decoded;
      next();
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({ 
          message: 'Token expired. Please login again.',
          error: 'TOKEN_EXPIRED'
        });
      } else if (error.name === 'JsonWebTokenError') {
        return res.status(401).json({ 
          message: 'Invalid token.',
          error: 'INVALID_TOKEN'
        });
      } else {
        return res.status(500).json({ 
          message: 'Token verification failed.',
          error: 'TOKEN_VERIFICATION_FAILED'
        });
      }
    }
}

const authorize = (roles = []) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ message: 'Unauthorized: User not authenticated' });
        }

        if (roles.length && !roles.includes(req.user.role)) {
            return res.status(403).json({ message: 'Forbidden: Insufficient permissions' });
        }

        next();
    };
};

const removeToken = async function (token) {
    let db;
    try {
        db = await connectToDB();
        await db.collection("users").updateOne({ tokens: token }, { $pull: { tokens: token } });
    } catch (err) {
        console.error("Error removing token from database:", err);
        throw err;
    } finally {
        if (db) {
            await db.client.close();
        }
    }
}

const verifyToken = async function (req, res, next) {
    const token = extractToken(req);

    if (!token) {
        return res.status(401).json({ 
            message: 'Access denied. No token provided.',
            error: 'MISSING_TOKEN'
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.TOKEN_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        await removeToken(token);
        
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ 
                message: 'Token expired. Please login again.',
                error: 'TOKEN_EXPIRED'
            });
        } else if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ 
                message: 'Invalid token.',
                error: 'INVALID_TOKEN'
            });
        } else {
            return res.status(500).json({ 
                message: 'Token verification failed.',
                error: 'TOKEN_VERIFICATION_FAILED'
            });
        }
    }
}

module.exports = { generateToken, authenticate, extractToken, verifyToken, removeToken, authorize };