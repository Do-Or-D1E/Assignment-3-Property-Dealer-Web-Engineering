import { verifyToken, getTokenFromRequest } from './auth';

// Authentication middleware
export async function authenticate(request) {
  const token = getTokenFromRequest(request);
  if (!token) {
    return { error: 'Authentication required', status: 401 };
  }
  const decoded = verifyToken(token);
  if (!decoded) {
    return { error: 'Invalid or expired token', status: 401 };
  }
  return { user: decoded };
}

// Role-based authorization
export function authorize(...roles) {
  return async (request) => {
    const auth = await authenticate(request);
    if (auth.error) return auth;
    if (!roles.includes(auth.user.role)) {
      return { error: 'Insufficient permissions', status: 403 };
    }
    return auth;
  };
}

// Validation middleware
export function validateBody(schema) {
  return async (body) => {
    const errors = [];
    for (const [field, rules] of Object.entries(schema)) {
      const value = body[field];
      if (rules.required && (value === undefined || value === null || value === '')) {
        errors.push(`${field} is required`);
        continue;
      }
      if (value !== undefined && value !== null) {
        if (rules.type === 'string' && typeof value !== 'string') {
          errors.push(`${field} must be a string`);
        }
        if (rules.type === 'number' && typeof value !== 'number') {
          errors.push(`${field} must be a number`);
        }
        if (rules.minLength && typeof value === 'string' && value.length < rules.minLength) {
          errors.push(`${field} must be at least ${rules.minLength} characters`);
        }
        if (rules.maxLength && typeof value === 'string' && value.length > rules.maxLength) {
          errors.push(`${field} must not exceed ${rules.maxLength} characters`);
        }
        if (rules.enum && !rules.enum.includes(value)) {
          errors.push(`${field} must be one of: ${rules.enum.join(', ')}`);
        }
        if (rules.min !== undefined && typeof value === 'number' && value < rules.min) {
          errors.push(`${field} must be at least ${rules.min}`);
        }
        if (rules.pattern && typeof value === 'string' && !rules.pattern.test(value)) {
          errors.push(`${field} format is invalid`);
        }
      }
    }
    return errors.length > 0 ? { errors } : null;
  };
}

// Rate limiter store (in-memory for simplicity)
const rateLimitStore = new Map();

export function rateLimit(options = {}) {
  const { windowMs = 60000, maxRequests = 50 } = options;

  return (identifier, role) => {
    // Admin has no limit or very high limit
    if (role === 'admin') return null;

    const now = Date.now();
    const key = identifier;
    const record = rateLimitStore.get(key) || { count: 0, resetTime: now + windowMs };

    if (now > record.resetTime) {
      record.count = 0;
      record.resetTime = now + windowMs;
    }

    record.count++;
    rateLimitStore.set(key, record);

    if (record.count > maxRequests) {
      return {
        error: 'Too many requests. Please try again later.',
        status: 429,
        retryAfter: Math.ceil((record.resetTime - now) / 1000),
      };
    }
    return null;
  };
}

// Lead validation schema
export const leadValidationSchema = {
  name: { required: true, type: 'string', minLength: 2, maxLength: 100 },
  email: { required: true, type: 'string', pattern: /^\S+@\S+\.\S+$/ },
  phone: { required: true, type: 'string' },
  propertyInterest: { required: true, type: 'string' },
  budget: { required: true, type: 'number', min: 0 },
};

export const userValidationSchema = {
  name: { required: true, type: 'string', minLength: 2, maxLength: 50 },
  email: { required: true, type: 'string', pattern: /^\S+@\S+\.\S+$/ },
  password: { required: true, type: 'string', minLength: 6 },
};
