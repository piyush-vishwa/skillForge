import { body } from 'express-validator';

const emailRule = () =>
  body('email')
    .isString()
    .withMessage('Email is required')
    .bail()
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage('Please provide a valid email')
    .isLength({ max: 254 })
    .withMessage('Email is too long');

// bcrypt only uses the first 72 bytes, so longer passwords are rejected.
const passwordRule = (field) =>
  body(field)
    .isString()
    .withMessage('Password is required')
    .bail()
    .isLength({ min: 8, max: 72 })
    .withMessage('Password must be between 8 and 72 characters')
    .matches(/[A-Za-z]/)
    .withMessage('Password must contain at least one letter')
    .matches(/\d/)
    .withMessage('Password must contain at least one number');

export const registerRules = [
  body('name')
    .isString()
    .withMessage('Name is required')
    .bail()
    .trim()
    .isLength({ min: 2, max: 60 })
    .withMessage('Name must be between 2 and 60 characters'),
  emailRule(),
  passwordRule('password'),
];

export const loginRules = [
  emailRule(),
  body('password').isString().notEmpty().withMessage('Password is required'),
];

export const updateProfileRules = [
  body('name')
    .optional()
    .isString()
    .withMessage('Name must be text')
    .bail()
    .trim()
    .isLength({ min: 2, max: 60 })
    .withMessage('Name must be between 2 and 60 characters'),
  body('bio')
    .optional()
    .isString()
    .withMessage('Bio must be text')
    .bail()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Bio must be at most 200 characters'),
];

export const changePasswordRules = [
  body('currentPassword').isString().notEmpty().withMessage('Current password is required'),
  passwordRule('newPassword')
    .bail()
    .custom((value, { req }) => value !== req.body.currentPassword)
    .withMessage('New password must be different from the current password'),
];