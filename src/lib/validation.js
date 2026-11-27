import { z } from 'zod'

const phone = z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number')
const pin = z.string().regex(/^\d{6}$/, 'Enter a valid 6-digit PIN code')

export const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
})

export const registerSchema = z.object({
  full_name: z.string().min(2, 'Enter your full name').max(80),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Use at least 8 characters').regex(/[A-Za-z]/, 'Include a letter').regex(/\d/, 'Include a number'),
  confirm: z.string(),
}).refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Passwords do not match' })

export const resetSchema = z.object({
  password: z.string().min(8, 'Use at least 8 characters').regex(/[A-Za-z]/, 'Include a letter').regex(/\d/, 'Include a number'),
  confirm: z.string(),
}).refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Passwords do not match' })

export const profileSchema = z.object({
  full_name: z.string().min(2, 'Enter your name').max(80),
  phone: z.union([phone, z.literal('')]).optional(),
  city: z.string().max(60).optional(),
  state: z.string().max(60).optional(),
})

export const addressSchema = z.object({
  label: z.string().min(1, 'Give this address a label').max(30),
  full_name: z.string().min(2, 'Enter the recipient name'),
  phone,
  line1: z.string().min(5, 'Enter the street address'),
  line2: z.string().max(120).optional(),
  city: z.string().min(2, 'Enter a city'),
  state: z.string().min(2, 'Select a state'),
  pincode: pin,
})

export const artisanProfileSchema = z.object({
  display_name: z.string().min(2, 'Enter your name or studio name').max(80),
  craft: z.string().min(2, 'Describe your craft').max(80),
  location_city: z.string().min(2, 'Enter your city or village'),
  state: z.string().min(2, 'Select a state'),
  years_experience: z.coerce.number().int().min(0, 'Cannot be negative').max(80),
  bio: z.string().min(20, 'Tell customers a little about yourself (20+ characters)').max(800),
  story: z.string().max(2000).optional(),
})

export const productSchema = z.object({
  name: z.string().min(3, 'Enter a product name').max(100),
  category_id: z.string().min(1, 'Choose a category'),
  description: z.string().min(20, 'Describe the product (20+ characters)').max(2000),
  price: z.coerce.number().positive('Enter a price above 0').max(1000000),
  original_price: z.union([z.coerce.number().positive(), z.literal('')]).optional(),
  stock: z.coerce.number().int().min(0, 'Stock cannot be negative').max(100000),
  craft_origin: z.string().max(100).optional(),
  state: z.string().max(60).optional(),
  material: z.string().max(100).optional(),
})

export const ngoProfileSchema = z.object({
  org_name: z.string().min(3, 'Enter your organisation name').max(100),
  mission: z.string().min(20, 'Describe your mission (20+ characters)').max(1200),
  registration_number: z.string().min(3, 'Enter your registration number').max(60),
  city: z.string().min(2, 'Enter a city'),
  state: z.string().min(2, 'Select a state'),
  website: z.union([z.string().url('Enter a full URL, like https://example.org'), z.literal('')]).optional(),
  contact_email: z.string().email('Enter a valid email address'),
})

export const eventSchema = z.object({
  type: z.enum(['workshop', 'exhibition']),
  title: z.string().min(4, 'Enter a title').max(120),
  description: z.string().min(20, 'Describe the event (20+ characters)').max(2000),
  location: z.string().min(2, 'Enter a venue or city'),
  starts_at: z.string().min(1, 'Choose a start date'),
  ends_on: z.string().optional(),
  craft: z.string().max(80).optional(),
  capacity: z.coerce.number().int().min(1).max(5000).optional(),
  fee: z.coerce.number().min(0).max(100000).optional(),
})

export const postSchema = z.object({
  title: z.string().max(120).optional(),
  body: z.string().min(3, 'Write something to share').max(2000),
})

export const complaintSchema = z.object({
  subject: z.string().min(4, 'Enter a subject').max(120),
  body: z.string().min(10, 'Describe the problem (10+ characters)').max(2000),
})

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1, 'Choose a rating').max(5),
  comment: z.string().min(5, 'Write at least a few words').max(1000),
})

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const DOC_TYPES = [...IMAGE_TYPES, 'application/pdf']
export function checkFile(file, { types = IMAGE_TYPES, maxMB = 5 } = {}) {
  if (!file) return 'Choose a file'
  if (!types.includes(file.type)) return `Unsupported file type. Use ${types.map((t) => t.split('/')[1].toUpperCase()).join(', ')}.`
  if (file.size > maxMB * 1024 * 1024) return `File is too large. Maximum size is ${maxMB} MB.`
  return null
}
